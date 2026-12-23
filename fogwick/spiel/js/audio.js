// Fogwick – Ton: Musik Tag/Nacht mit Überblenden, leises Hintergrund-Geräusch, Töne. Erster Ton erst nach der ersten Berührung.
(() => {
'use strict';
const BASE = window.FOGWICK_AUDIO_BASE || (/\/spiel\//.test(location.pathname) ? '../audio/' : 'audio/');
const KEY = 'fogwick_audio';
const vol = { music: 0.5, sfx: 0.7, amb: 0.6 };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { if (s.music >= 0 && s.music <= 1) vol.music = +s.music; if (s.sfx >= 0 && s.sfx <= 1) vol.sfx = +s.sfx; if (s.amb >= 0 && s.amb <= 1) vol.amb = +s.amb; } } catch (e) { /* kein Speicher */ }
// POPTON: Hinweis-Töne (Einblendungen ohne eigene Aktion) – 'an' | 'leise' (Standard, auch für alte Stände) | 'aus'
let hintM = 'leise'; try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && (s.hint === 'an' || s.hint === 'leise' || s.hint === 'aus')) hintM = s.hint; } catch (e) { /* egal */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ music: vol.music, sfx: vol.sfx, amb: vol.amb, hint: hintM })); } catch (e) { /* egal */ } };
// POPTON: letzte echte Spieler-Eingabe; Töne kurz danach gelten als Antwort auf den Tipp und bleiben unverändert
let userT = -1e9; for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, e => { if (!e || e.isTrusted !== false) userT = performance.now(); }, { passive: true, capture: true });
const HINT = { blase: 1, brief: 1, aufwerten: 1, geld: 1 };   // POPTON: Arten, die auch von selbst kommen (star/combo → aufwerten, coin → geld)
const hintLast = {}, hintMin = [], hintCnt = { an: 0, leise: 0, still: 0 };   // POPTON: je Art letzte Zeit, Zeiten der letzten Minute, Zähler für Tests
let AC = null, master = null, musicG = null, sfxG = null, ambG = null, sceneG = null, muted = false, started = false;
// Welche Dateien gibt es? audio/index.json listet sie auf – was fehlt, bleibt einfach still (keine Anfrage, kein Fehler).
const OLD = ['amb_morgen', 'amb_nacht', 'musik_abend', 'musik_fest', 'musik_morgen', 'musik_nacht', 'musik_regen', 'musik_spuk', 'musik_tag_a', 'musik_tag_b', 'musik_winter', 'sfx_abriss', 'sfx_aufgabe', 'sfx_aufwerten', 'sfx_bauen', 'sfx_blase', 'sfx_brief', 'sfx_bus', 'sfx_geist', 'sfx_geld', 'sfx_klick'];
let HAVE = new Set(OLD), haveP = null;
const have = n => HAVE.has(n);
function manifest() { return haveP || (haveP = fetch(BASE + 'index.json').then(r => r.ok ? r.json() : null).then(l => { if (Array.isArray(l) && l.length) HAVE = new Set(l.map(x => String(x).replace(/\.mp3$/, ''))); }).catch(() => { })); }
const loops = {};      // name -> { el, gain, want }
const bufs = {};       // name -> AudioBuffer | Promise | false
const last = {};       // name -> letzte Abspielzeit (ms)
const GAP = { klick: 70, geld: 3000, blase: 2000, bus: 6000, bauen: 120, abriss: 150, brief: 800, aufgabe: 800, aufwerten: 500, geist: 4000 };
const GAIN = { klick: 0.35, geld: 0.7, blase: 0.4, bus: 0.8, bauen: 0.9, abriss: 0.9, brief: 0.8, aufgabe: 1, aufwerten: 0.9, geist: 0.8 };
function init() {
  if (AC) return true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; return false; }
  master = AC.createGain(); master.connect(AC.destination);
  musicG = AC.createGain(); musicG.connect(master); sfxG = AC.createGain(); sfxG.connect(master); ambG = AC.createGain(); ambG.connect(master); sceneG = AC.createGain(); sceneG.connect(master);
  apply(); return true;
}
function apply() { if (!AC) return; const t = AC.currentTime; musicG.gain.setTargetAtTime(vol.music * 0.55 * duckM * (sceneOn ? 0 : 1), t, sceneOn ? 0.25 : 0.6); sceneG.gain.setTargetAtTime(vol.music * 0.6, t, 0.08); sfxG.gain.setTargetAtTime(vol.sfx, t, 0.05); ambG.gain.setTargetAtTime(vol.amb * 0.5, t, 0.2); master.gain.setTargetAtTime(muted || document.hidden ? 0 : 1, t, 0.06); }
function loop(name, bus) {
  if (loops[name]) return loops[name];
  if (!have(name)) return (loops[name] = { bad: 1, on: false });
  const el = new Audio(); el.src = BASE + name + '.mp3' + (name === 'musik_nacht' ? '?v=2' : ''); el.loop = name !== 'musik_tag_b'; el.preload = 'auto'; el.crossOrigin = 'anonymous';
  const g = AC.createGain(); g.gain.value = 0; g.connect(bus);
  try { AC.createMediaElementSource(el).connect(g); } catch (e) { /* schon verbunden */ }
  el.addEventListener('error', () => { loops[name].bad = 1; });
  return (loops[name] = { el, gain: g, on: false });
}
function fade(name, bus, on, sec) {
  if (!AC) return; const L = loop(name, bus); if (L.bad || L.on === on) return; L.on = on;
  const t = AC.currentTime; L.gain.gain.cancelScheduledValues(t); L.gain.gain.setValueAtTime(L.gain.gain.value, t); L.gain.gain.linearRampToValueAtTime(on ? 1 : 0, t + sec);
  if (on) { if (asleep) return; /* 27B-TON: wake() startet es beim Zurückkommen */ const p = L.el.play(); if (p && p.catch) p.catch(() => { L.on = false; }); } else { clearTimeout(L.stopT); L.stopT = setTimeout(() => { if (!L.on) L.el.pause(); }, sec * 1000 + 200); }
}
function load(name) {
  if (name in bufs) return bufs[name];
  if (!have('sfx_' + name)) return (bufs[name] = false);
  return (bufs[name] = fetch(BASE + 'sfx_' + name + '.mp3').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no))).then(b => (bufs[name] = b)).catch(() => (bufs[name] = false)));
}
// Szenen-Musik und Jingles: eigene Spur; die normale Musik blendet dafür aus und danach wieder ein
let sceneOn = null, sceneEl = null, sceneT = 0;
function sceneEnd() { if (!sceneOn) return; const el = sceneEl; sceneOn = null; sceneEl = null; clearTimeout(sceneT); if (el) { const g = el._g; try { g.gain.setTargetAtTime(0, AC.currentTime, 0.3); } catch (e) { /* egal */ } setTimeout(() => { try { el.pause(); el.removeAttribute('src'); el.load(); g.disconnect(); } catch (e) { /* egal */ } }, 1500); } apply(); }
function scene(name, o) {
  o = o || {}; if (!started || !AC || !have(name) || AC.state !== 'running') return false; if (sceneOn === name) return true; if (sceneOn) sceneEnd();
  const el = new Audio(); el.src = BASE + name + '.mp3' + (name === 'musik_nacht' ? '?v=2' : ''); el.loop = !!o.loop; el.crossOrigin = 'anonymous'; const g = AC.createGain(); g.gain.value = o.gain || 1; g.connect(sceneG); try { AC.createMediaElementSource(el).connect(g); } catch (e) { return false; } el._g = g;
  sceneOn = name; sceneEl = el; apply(); el.addEventListener('ended', () => { if (sceneEl === el) sceneEnd(); }); el.addEventListener('error', () => { if (sceneEl === el) sceneEnd(); });
  const p = el.play(); if (p && p.catch) p.catch(() => { if (sceneEl === el) sceneEnd(); });
  if (o.max) sceneT = setTimeout(() => { if (sceneEl === el) sceneEnd(); }, o.max * 1000); return true;
}
const jingle = (name, fallback) => scene('jingle_' + name) || (fallback ? play(fallback) : false);
// Bus kommt an: Motor nähert sich (leise und dumpf → laut und klar), Bremse, Tür, Schritte
function busSeq(withJingle) {
  if (!started || !AC || muted || AC.state !== 'running') return false; if (!have('sfx_bus_motor')) return play('bus');
  const now = performance.now(); if (now - (last.busSeq || -1e9) < 9000) return false; last.busSeq = now;
  const at = (name, sec, vol2, shape) => { const b = load(name), go = buf => { if (!buf) return; try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf; const t0 = AC.currentTime + sec; if (shape) shape(s, g, t0, buf.duration); else { g.gain.value = vol2; s.connect(g); } g.connect(sfxG); s.start(t0); } catch (e) { /* egal */ } }; if (b && b.then) b.then(go); else go(b); };
  at('bus_motor', 0, 1, (s, g, t0, dur) => { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(350, t0); f.frequency.exponentialRampToValueAtTime(5000, t0 + 2.2); g.gain.setValueAtTime(0.03, t0); g.gain.exponentialRampToValueAtTime(0.9, t0 + 2.2); g.gain.setTargetAtTime(0, t0 + 2.5, 0.35); s.connect(f); f.connect(g); });
  at('bus_bremse', 2.3, 0.8); at('bus_tuer', 3.5, 0.8); at('schritte', 4.4, 0.7);
  if (withJingle) setTimeout(() => scene('jingle_bus'), 600); return true;
}
function play(name, gain) {
  if (name === 'bus' || name === 'bus_regie') { if (have('sfx_bus_motor')) return busSeq(name === 'bus_regie'); name = 'bus'; }
  if (!started || !AC || muted || document.hidden || vol.sfx <= 0 || AC.state !== 'running') return false;
  const now = performance.now(); if (now - (last[name] || -1e9) < (GAP[name] || 100)) return false;
  // POPTON: von selbst kommender Hinweis-Ton → leiser (−6 dB) + Tiefpass, je Art höchstens 1 alle 20 s, insgesamt höchstens 3 pro Minute
  let soft = false; if (HINT[name] && now - userT > 1500) {
    if (hintM === 'aus') { hintCnt.still++; return false; }
    if (hintM === 'leise') { while (hintMin.length && now - hintMin[0] > 60000) hintMin.shift(); if (now - (hintLast[name] || -1e9) < 20000 || hintMin.length >= 3) { hintCnt.still++; return false; } hintLast[name] = now; hintMin.push(now); soft = true; hintCnt.leise++; } else hintCnt.an++; }
  last[name] = now;
  const go = b => { if (!b) return; try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; g.gain.value = (gain || 1) * (GAIN[name] || 0.8) * (soft ? 0.5 : 1); if (soft) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800; f.Q.value = 0.5; s.connect(f); f.connect(g); } else s.connect(g); g.connect(sfxG); s.start(); } catch (e) { /* egal */ } };
  const b = load(name); if (b && b.then) b.then(go); else go(b); return true;
}
// Musik nach Spieluhr, Wetter, Jahreszeit und Ereignis – jede Sekunde aus der Lage abgeleitet, immer sanft überblenden.
// TON 0.25-Fix: Mindest-Haltezeiten zählen in SPIELZEIT (nicht nur echte Sekunden) – sonst hielt bei 3× die Spuk-/Nachtmusik bis mitten in den Tag.
let curM = '', curA = '', dayN = 0, swT = -1e9, fakeEnd = false, spukT = -1e9, mT = -1e9;
let gH = 0, lastT = null, spukH = -1e9, mH = -1e9, curPh = '', jump = false, forcedT = 0;
const DAYSEQ = ['musik_tag_a', 'musik_tag_a', 'musik_tag_b'];   // Hauptthema a: Spielstart und 2 von 3 Durchläufen, b nur dazwischen
const isDay = n => /^musik_tag/.test(n);
const phase = h => h >= 22 || h < 5 ? 'n' : h < 9 ? 'm' : h >= 18 ? 'e' : 'd';   // Tagesabschnitt: Wechsel dazwischen sofort (sanft), keine Haltezeit
let forced = null;
function gameClock(S) {   // fortlaufende Spielstunden; großer Sprung (Laden, Vorspulen, Zeit gesetzt) → sofort neu entscheiden
  const t = +S.time || 0; if (lastT == null) { lastT = t; return; }
  let d = t - lastT; if (d < 0) d += 1; lastT = t; if (d > 0.08) { jump = true; spukH = -1e9; } gH += d * 24;
}
function want(G, S) {
  const now = performance.now(), h = S.time * 24, rain = S.rainT > 0;
  if (forced) { if (forced === 'musik_spuk') { spukT = now; spukH = gH; } return forced; }
  if (G.wilma && !G.wilma.gone) { spukT = now; spukH = gH; }
  // Wilma: Spukmusik solange sie da ist, danach kurz nachklingen – höchstens 25 s echt UND höchstens 1 Spielstunde, bei Tag (05–20 Uhr) gar nicht
  if (G.wilma && !G.wilma.gone) return 'musik_spuk';
  if (curM === 'musik_spuk' && now - spukT < 25000 && gH - spukH < 1 && !(h >= 5 && h < 20)) return 'musik_spuk';
  if (G.fest) return 'musik_fest';
  if (h >= 22 || h < 5) return 'musik_nacht';
  if (h < 9) return 'musik_morgen';
  if (h >= 18) return rain ? 'musik_regen' : 'musik_abend';
  if (rain) return 'musik_regen';
  let winter = false; try { winter = G.calendar().season === 3; } catch (e) { /* egal */ }
  if (winter) return 'musik_winter';
  return isDay(curM) ? curM : DAYSEQ[dayN % 3];
}
function drop(name) { const L = loops[name]; if (!L || L.on) return; try { L.el.pause(); L.el.removeAttribute('src'); L.el.load(); L.gain.disconnect(); } catch (e) { /* egal */ } delete loops[name]; }   // höchstens 2 Stücke gleichzeitig im Speicher
function swap(m, sec) { const old = curM; if (old) { fade(old, musicG, false, sec); setTimeout(() => { if (curM !== old) drop(old); }, sec * 1000 + 400); } const N = loop(m, musicG); if (isDay(m) || m === 'musik_spuk' || m === 'musik_fest') { try { N.el.currentTime = 0; } catch (e) { /* egal */ } } if (m === 'musik_spuk') melodie(0); /* 27B-TON */ fade(m, musicG, true, sec); curM = m; mT = performance.now(); mH = gH; try { curPh = phase(window.G.S.time * 24); } catch (e) { /* egal */ } }
function clock() {
  if (!started || !AC || asleep) return; /* 27B-TON: im Hintergrund nichts neu starten */ const G = window.G, S = G && G.S; if (!S) return;
  const h = S.time * 24, now = performance.now();
  if (isDay(curM)) {                                             // Durchlauf fast zu Ende → sanft ins nächste Tag-Stück
    const L = loops[curM], el = L && L.el;
    if (el && ((el.duration && (el.duration - el.currentTime < 5 || el.ended)) || fakeEnd) && (now - swT > 9000 || fakeEnd)) { fakeEnd = false; swT = now; dayN++; const nx = DAYSEQ[dayN % 3]; if (nx !== curM) swap(nx, 5); else if (el.ended) { el.currentTime = 0; const p = el.play(); if (p && p.catch) p.catch(() => { }); } }
  }
  gameClock(S);
  if (forced && !(window.REGIE && REGIE.busy) && now - forcedT > 4000) forced = null;   // Sicherheitsnetz: Szene vorbei, aber nicht zurückgestellt
  const m = want(G, S), leftSpuk = curM === 'musik_spuk' && m !== 'musik_spuk', urgent = m === 'musik_spuk' || m === 'musik_fest' || curM === 'musik_fest' && !G.fest || leftSpuk || (curM === 'musik_nacht' && !(h >= 22 || h < 5));
  const held = now - mT < 60000 && gH - mH < 2;                    // gleiche Tageszeit (nur Regen/Winter anders): mind. 60 s bzw. 2 Spielstunden
  if (m !== curM && !(isDay(m) && isDay(curM)) && (!curM || urgent || jump || phase(h) !== curPh || !held)) swap(m, urgent || jump ? 3 : 5);
  jump = false;
  const quiet = (G.paused || G.held) ? 0.45 : 1; musicG.gain.setTargetAtTime(vol.music * 0.55 * quiet * duckM * (sceneOn ? 0 : 1), AC.currentTime, sceneOn ? 0.25 : 0.6);   // bei Pause leiser
}
// ---------- Raum-Ton: Murmeln nach Leuten im Bild × Zoom, Orte mit eigenem Klang (nur im Bild, links/rechts), Wetter und Tageszeit immer gleich laut ----------
const AMB = {};   // name -> { L (Schleife), pan, cur }
function ambSet(name, v, pan) {
  const syn = name.slice(0, 4) === 'syn_';   // ORTSTON: synthetische Schleife
  let a = AMB[name]; if (!a) { if (v <= 0.005 || (!syn && !have(name))) return; const L = syn ? synLoop(name.slice(4), ambG) : loop(name, ambG); if (L.bad) return; a = AMB[name] = { L, cur: 0, pan: null, off: 0 };
    if (AC.createStereoPanner) { try { a.pan = AC.createStereoPanner(); L.gain.disconnect(); L.gain.connect(a.pan); a.pan.connect(ambG); } catch (e) { a.pan = null; } } }
  const L = a.L, t = AC.currentTime; if (a.pan && pan != null) a.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.3);
  L.gain.gain.setTargetAtTime(v, t, 0.5); a.cur = v;
  if (L.syn) { if (v > 0.005) { a.off = 0; L.start(); L.on = true; } else if (L.running && ++a.off > 12) { L.stop(); L.on = false; } return; }
  if (v > 0.005) { a.off = 0; if (L.el.paused) { const p = L.el.play(); if (p && p.catch) p.catch(() => { }); } L.on = true; } else if (!L.el.paused && ++a.off > 12) { L.el.pause(); L.on = false; }
}
// ---------- ORTSTON: Klänge der Gebäude – alles per Synthese im Code (kurze Schleifen), keine Fremddateien ----------
// Außen: je Klangart die nächste offene Quelle im Bild; lauter beim Heranzoomen (ganz nah ≈ 2× Grundlautstärke), links/rechts nach Lage; höchstens 3 gleichzeitig.
// Innen (Haus-Ansicht „Ansehen“): Ton-Tabelle je Gebäudeart in voller Nah-Lautstärke; Tür/Glocke/Kasse an echte Ereignisse gekoppelt. Schnittstelle: AUDIO.innen(b, ereignis).
const SR = 22050, SYNB = {};   // Name -> AudioBuffer | false
const rnd = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;
function norm(a, pk) { let m = 0; for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > m) m = v; } if (m > 0) { const k = pk / m; for (let i = 0; i < a.length; i++) a[i] *= k; } return a; }
function lp(a, k) { let y = 0; for (let i = 0; i < a.length; i++) { y += (a[i] - y) * k; a[i] = y; } return a; }
function hp(a, k) { let y = 0, x0 = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; y = k * (y + x - x0); x0 = x; a[i] = y; } return a; }
function seam(a, xf) { const n = a.length - xf, o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = a[i]; for (let i = 0; i < xf; i++) { const k = i / xf; o[i] = a[i] * k + a[n + i] * (1 - k); } return o; }   // nahtlose Schleife
function hit(a, t0, dur, fn) { const i0 = (t0 * SR) | 0, n = Math.min(a.length - i0, (dur * SR) | 0); for (let i = 0; i < n; i++) a[i0 + i] += fn(i / SR); }
function babble(a, voices, fLo, fHi, f0Lo, f0Hi, rate, r, amp) {   // Stimmengewirr: Silben aus Sägezahn+Rauschen durch wandernde Formanten
  const n = a.length;
  for (let v = 0; v < voices; v++) { let i = (r() * SR * 0.5) | 0, y1 = 0, y2 = 0, ph = 0; const f0 = f0Lo + (f0Hi - f0Lo) * r(), vv = amp * (0.5 + 0.5 * r());
    while (i < n) { const len = (SR / (rate * (0.7 + 0.6 * r()))) | 0; if (r() < 0.28) { i += (len * (0.6 + r())) | 0; continue; }
      const f = fLo + (fHi - fLo) * r(), w = TAU * f / SR, rr = 0.982, a1 = 2 * rr * Math.cos(w), a2 = rr * rr, p0 = f0 * (0.9 + 0.2 * r());
      for (let k = 0; k < len && i < n; k++, i++) { const e = Math.sin(Math.PI * k / len); ph += p0 * (1 + 0.04 * Math.sin(k / len * 3)) / SR; ph -= ph | 0; const x = ((ph * 2 - 1) * 0.7 + (r() * 2 - 1) * 0.3) * e * e * vv; const y = a1 * y1 - a2 * y2 + x * 0.05; y2 = y1; y1 = y; a[i] += y; } } }
  return a;
}
const bell = (f, d, parts) => t => { let s = 0; for (const [m, g, k] of parts) s += Math.sin(TAU * f * m * t) * g * Math.exp(-t * d * k); return s; };
const SYN = {
  beat() { const L = 4, n = L * SR, a = new Float32Array(n), r = rnd(7), BASS = [55, 55, 73.4, 65.4];
    for (let i = 0; i < n; i++) { const t = i / SR, bt = t % 0.5, beat = (t / 0.5) | 0;
      let s = Math.sin(TAU * (50 * bt + 4 * (1 - Math.exp(-25 * bt)))) * Math.exp(-bt * 9) * 0.9;
      const ht = (t + 0.25) % 0.5; s += (r() * 2 - 1) * Math.exp(-ht * 70) * 0.18;
      if (beat % 2 === 1) s += ((r() * 2 - 1) * 0.3 + Math.sin(TAU * 185 * bt) * 0.2) * Math.exp(-bt * 16);
      const et = t % 0.25, bf = BASS[(t / 1) | 0 % 4] || 55; s += (Math.sin(TAU * bf * t) > 0 ? 0.16 : -0.16) * Math.exp(-et * 6);
      const ct = t % 1; if (ct > 0.75) { const c = ct - 0.75; for (const f of [220, 277, 330]) s += ((f * c) % 1 - 0.5) * 0.09 * Math.exp(-c * 10); }
      a[i] = s; }
    return norm(lp(a, 0.35), 0.8); },
  stimmen() { const r = rnd(11), a = babble(new Float32Array(6.3 * SR), 6, 400, 1100, 95, 210, 4.5, r, 1); norm(a, 0.6);
    for (const t0 of [0.9, 2.7, 4.6]) hit(a, t0, 0.5, bell(3200 + r() * 900, 9, [[1, 0.25, 1], [1.37, 0.12, 1.4]])); return norm(seam(a, 0.3 * SR), 0.7); },
  markt() { const r = rnd(13), a = babble(new Float32Array(6.3 * SR), 10, 350, 1000, 90, 230, 4, r, 1); norm(a, 0.6);
    hit(a, 2.2, 0.4, bell(2400, 10, [[1, 0.2, 1], [1.5, 0.1, 1.3]])); return norm(seam(lp(a, 0.6), 0.3 * SR), 0.7); },
  kinder() { const r = rnd(17), a = babble(new Float32Array(6.3 * SR), 7, 800, 2000, 230, 380, 6, r, 1); norm(a, 0.55);
    for (const t0 of [1.5, 4.2]) hit(a, t0, 0.6, t => Math.sin(TAU * (700 * t + 600 * t * t + 6 * Math.sin(TAU * 7 * t))) * Math.sin(Math.PI * t / 0.6) * 0.25); return norm(seam(a, 0.3 * SR), 0.7); },
  hammer() { const a = new Float32Array(4 * SR), r = rnd(19);
    for (const t0 of [0.2, 0.55, 0.9, 2.1, 2.42, 3.25]) { const g = 0.7 + 0.3 * r(); hit(a, t0, 0.4, t => g * (Math.sin(TAU * 140 * t) * Math.exp(-t * 30) * 0.8 + (r() * 2 - 1) * Math.exp(-t * 200) * 0.6 + Math.sin(TAU * 1250 * t) * Math.exp(-t * 22) * 0.25 + Math.sin(TAU * 2710 * t) * Math.exp(-t * 30) * 0.12)); }
    return norm(a, 0.8); },
  glocke() { const a = new Float32Array(8 * SR); hit(a, 0.05, 7.9, bell(392, 1, [[0.5, 0.5, 0.5], [1, 1, 0.7], [1.2, 0.6, 0.9], [1.5, 0.4, 1.1], [2, 0.35, 1.3], [2.7, 0.2, 1.8], [3, 0.15, 2.2]])); return norm(a, 0.75); },
  stadion() { const r = rnd(23), n = 8.4 * SR, a = babble(new Float32Array(n), 14, 300, 900, 90, 240, 3, r, 1); norm(a, 0.5); const b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = r() * 2 - 1; lp(b, 0.08);
    for (let i = 0; i < n; i++) { const t = i / SR, sw = 0.6 + 0.3 * Math.sin(TAU * t / 8.4), ch = t > 5 && t < 7.4 ? Math.sin(Math.PI * (t - 5) / 2.4) : 0; a[i] = a[i] * sw + b[i] * (2.2 * sw + 5 * ch); }
    return norm(seam(a, 0.4 * SR), 0.7); },
  bus() { const r = rnd(29), n = 6.3 * SR, a = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; a[i] = Math.sin(TAU * 48 * t) * 0.3 + Math.sin(TAU * 96 * t) * 0.12 + (r() * 2 - 1) * 0.25; } lp(a, 0.06);
    hit(a, 2, 1.6, bell(659, 2, [[1, 0.5, 1], [2, 0.15, 1.5]])); hit(a, 2.6, 1.6, bell(523, 2, [[1, 0.5, 1], [2, 0.15, 1.5]])); return norm(seam(a, 0.3 * SR), 0.7); },
  radio() { const n = 8.3 * SR, a = new Float32Array(n), CH = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], MEL = [523, 494, 440, 392, 440, 494, 523, 587];
    for (let i = 0; i < n; i++) { const t = i / SR, c = CH[((t / 2) | 0) % 4]; let s = 0; for (const f of c) s += Math.sin(TAU * f * t) * 0.12; const mt = t % 0.5, mf = MEL[((t / 0.5) | 0) % 8]; s += ((mf * t) % 1 - 0.5) * 0.18 * Math.exp(-mt * 4); s += Math.sin(TAU * 98 * t) * 0.15 * Math.exp(-(t % 0.5) * 8); a[i] = s; }
    return norm(seam(hp(lp(a, 0.4), 0.97), 0.3 * SR), 0.6); },   // klingt nach kleinem Lautsprecher
  schnarch() { const r = rnd(31), n = 5 * SR, a = new Float32Array(n); let y1 = 0, y2 = 0; const w = TAU * 110 / SR, rr = 0.99, a1 = 2 * rr * Math.cos(w), a2 = rr * rr;
    for (let i = 0; i < n; i++) { const t = i / SR, e = t > 0.4 && t < 2.0 ? Math.sin(Math.PI * (t - 0.4) / 1.6) : 0, ex = t > 2.6 && t < 3.6 ? Math.sin(Math.PI * (t - 2.6)) * 0.25 : 0; const x = (r() * 2 - 1) * (e * (0.6 + 0.4 * Math.sin(TAU * 32 * t)) + ex); const y = a1 * y1 - a2 * y2 + x * 0.03; y2 = y1; y1 = y; a[i] = y + x * ex * 0.3; }
    return norm(a, 0.6); },
  maschine() { const r = rnd(37), n = 4 * SR, a = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR, th = t % 0.5; a[i] = Math.sin(TAU * 60 * t) * 0.3 + Math.sin(TAU * 120 * t) * 0.15 + Math.sin(TAU * 180 * t) * 0.06 + (r() * 2 - 1) * 0.2 + Math.sin(TAU * 70 * th) * Math.exp(-th * 25) * 0.6; } return norm(lp(a, 0.2), 0.7); },
  ofen() { const r = rnd(41), n = 6.3 * SR, a = new Float32Array(n), h = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; a[i] = Math.sin(TAU * 90 * t) * 0.2 + (r() * 2 - 1) * 0.15; h[i] = r() * 2 - 1; } lp(a, 0.05); hp(h, 0.9);
    for (let i = 0; i < n; i++) { const t = i / SR, e = t > 3 && t < 4.4 ? Math.sin(Math.PI * (t - 3) / 1.4) : 0; a[i] += h[i] * e * 0.25; } return norm(seam(a, 0.3 * SR), 0.6); },
  arcade() { const r = rnd(43), n = 4 * SR, a = new Float32Array(n); for (let k = 0; k < 22; k++) { const t0 = r() * 3.8, f = 400 + ((r() * 8) | 0) * 150, d = 0.05 + r() * 0.08; hit(a, t0, d, t => (Math.sin(TAU * f * t) > 0 ? 0.25 : -0.25)); }
    for (let i = 0; i < n; i++) { const bt = (i / SR) % 0.5; a[i] += Math.sin(TAU * 80 * bt) * Math.exp(-bt * 14) * 0.3; } return norm(a, 0.6); },
  kino() { const r = rnd(47), n = 6.3 * SR, a = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; a[i] = (r() * 2 - 1) * (0.3 + (t > 3.5 && t < 5 ? 2.2 * Math.exp(-(t - 3.5) * 2) : 0)) + (Math.sin(TAU * 110 * t) + Math.sin(TAU * 165 * t)) * 0.15 * (0.5 + 0.5 * Math.sin(TAU * t / 6.3)); } return norm(seam(lp(a, 0.04), 0.3 * SR), 0.7); },
  tick() { const a = new Float32Array(2 * SR), r = rnd(53); hit(a, 0.01, 0.05, t => (r() * 2 - 1) * Math.exp(-t * 300) + Math.sin(TAU * 3000 * t) * Math.exp(-t * 200)); hit(a, 1.01, 0.05, t => (r() * 2 - 1) * Math.exp(-t * 300) * 0.8 + Math.sin(TAU * 2200 * t) * Math.exp(-t * 200)); return norm(a, 0.5); },
  schreib() { const a = new Float32Array(4 * SR), r = rnd(59); let t = 0.1; while (t < 3.3) { hit(a, t, 0.04, x => (r() * 2 - 1) * Math.exp(-x * 250) + Math.sin(TAU * 1800 * x) * Math.exp(-x * 300) * 0.4); t += 0.07 + r() * 0.12 + (r() < 0.12 ? 0.4 : 0); }
    hit(a, 3.6, 0.35, bell(2200, 8, [[1, 0.6, 1]])); return norm(a, 0.6); },
  orgel() { const n = 8.4 * SR, a = new Float32Array(n), CH = [[131, 165, 196], [110, 131, 165]]; for (let i = 0; i < n; i++) { const t = i / SR, c = CH[t < 4.2 ? 0 : 1]; let s = 0; for (const f of c) for (const [m, g] of [[1, 1], [2, 0.5], [3, 0.3], [4, 0.2]]) s += Math.sin(TAU * f * m * t) * g * 0.08; a[i] = s; } return norm(seam(a, 0.4 * SR), 0.6); },
  wasser() { const r = rnd(61), n = 6.3 * SR, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = r() * 2 - 1; lp(a, 0.25); for (let i = 0; i < n; i++) { const t = i / SR; a[i] *= 0.5 + 0.35 * Math.sin(TAU * 0.7 * t) + 0.15 * Math.sin(TAU * 2.3 * t); }
    for (let k = 0; k < 6; k++) { const t0 = r() * 5.6, f = 500 + r() * 700; hit(a, t0, 0.08, t => Math.sin(TAU * (f + 4000 * t) * t) * Math.exp(-t * 40) * 0.5); } return norm(seam(a, 0.3 * SR), 0.6); },
  bowling() { const r = rnd(67), n = 6 * SR, a = babble(new Float32Array(n), 4, 400, 1100, 100, 200, 4, r, 1); norm(a, 0.25);
    for (let i = 0; i < n; i++) { const t = i / SR; if (t > 1.2 && t < 3) a[i] += (r() * 2 - 1) * 0.25 * (t - 1.2) / 1.8 * (0.7 + 0.3 * Math.sin(TAU * 30 * t)); } lp(a, 0.3);
    for (let k = 0; k < 10; k++) hit(a, 3 + r() * 0.25, 0.3, t => ((r() * 2 - 1) * 0.6 + Math.sin(TAU * (900 + k * 140) * t) * 0.5) * Math.exp(-t * 25)); return norm(a, 0.7); },
  // kurze Einzel-Töne
  tuer() { const a = new Float32Array(0.5 * SR), r = rnd(71); hit(a, 0.02, 0.06, t => (r() * 2 - 1) * Math.exp(-t * 150) * 0.5 + Math.sin(TAU * 1400 * t) * Math.exp(-t * 120) * 0.3); hit(a, 0.25, 0.25, t => Math.sin(TAU * 85 * t) * Math.exp(-t * 22) + (r() * 2 - 1) * Math.exp(-t * 90) * 0.3); return norm(a, 0.7); },
  laden() { const a = new Float32Array(1 * SR); hit(a, 0, 0.95, bell(2637, 4, [[1, 0.6, 1], [1.26, 0.4, 1.2], [2.1, 0.15, 1.6]])); hit(a, 0.09, 0.9, bell(3136, 4, [[1, 0.5, 1], [1.26, 0.3, 1.2]])); return norm(a, 0.6); },
  kasse() { const a = new Float32Array(0.8 * SR), r = rnd(73); hit(a, 0, 0.25, t => (r() * 2 - 1) * Math.exp(-t * 30) * 0.4); hit(a, 0.12, 0.65, bell(2093, 5, [[1, 0.7, 1], [1.5, 0.4, 1.3], [2.76, 0.2, 1.8]])); return norm(a, 0.7); },
};
// Klänge werden in einem Hintergrund-Arbeiter (Web Worker) erzeugt → kein Ruckeln; ohne Worker: höchstens ein Klang je 400 ms direkt
let WK = null, wkFail = false, syncT = 0;
function worker() {
  if (WK || wkFail) return WK;
  try { const parts = ['const SR = ' + SR + ', TAU = Math.PI * 2;', 'const rnd = ' + rnd + ';', 'const bell = ' + bell + ';', 'const MIDI = ' + MIDI + ';', ];
    for (const f of [norm, lp, hp, seam, hit, babble]) parts.push(String(f));
    parts.push('const SYN = {' + Object.keys(SYN).map(k => String(SYN[k])).join(',\n') + '};');
    parts.push("onmessage = e => { const n = e.data; let d = null; try { d = SYN[n](); } catch (x) { d = null; } if (d) postMessage({ n, d }, [d.buffer]); else postMessage({ n, d: null }); };");
    WK = new Worker(URL.createObjectURL(new Blob([parts.join('\n')], { type: 'text/javascript' })));
    WK.onmessage = e => { const { n, d } = e.data; if (!d) { SYNB[n] = false; return; } try { const bf = AC.createBuffer(1, d.length, SR); bf.getChannelData(0).set(d); SYNB[n] = bf; } catch (x) { SYNB[n] = false; } };
    WK.onerror = () => { wkFail = true; WK = null; for (const k in SYNB) if (SYNB[k] === 'p') delete SYNB[k]; };
  } catch (e) { wkFail = true; WK = null; }
  return WK;
}
// ORTSTON 0.26: Gitarre und Moment-Musik sind echte Aufnahmen (audio/gitarre_*.mp3, audio/moment_*.mp3), erst bei Bedarf geladen; fehlt eine Datei → still
const FILEB = {};   // Dateiname -> AudioBuffer | 'p' (lädt) | false
function fileBuf(f) {
  if (f in FILEB) return FILEB[f] === 'p' ? null : FILEB[f]; if (!AC || !have(f)) return (FILEB[f] = false); FILEB[f] = 'p';
  fetch(BASE + f + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no))).then(b => { FILEB[f] = b; }).catch(() => { FILEB[f] = false; }); return null;
}
const GFILE = { rock: ['rock_1', 'rock_2'], newwave: ['newwave_1', 'newwave_2'], blues: ['blues_1', 'blues_2'], folk: ['folk_1', 'folk_2'], pop: ['pop_1', 'pop_2'], country: ['country_1'], klassik: ['klassik_1'] };   // E-Gitarre: rock, newwave (clean/Funk), blues_2
const gtrFile = id => { const [g, k] = id.split(':'), L = GFILE[g] || GFILE.folk; return 'gitarre_' + L[(+k || 0) % L.length]; };
function synBuf(name) {   // erzeugt den Klang beim ersten Bedarf (im Hintergrund), danach aus dem Speicher; null = noch nicht fertig
  if (name.slice(0, 4) === 'gtr:') return fileBuf(gtrFile(name.slice(4)));   // ORTSTON 0.26: echte Gitarre
  if (name in SYNB) return SYNB[name] === 'p' ? null : SYNB[name]; if (!SYN[name] || !AC) return null;
  const w = worker(); if (w) { SYNB[name] = 'p'; w.postMessage(name); return null; }
  const now = performance.now(); if (now - syncT < 400 || name.slice(0, 4) === 'mom_') return null; syncT = now;   // Moment-Musik nur im Hintergrund (zu groß fürs Bild-Budget)
  try { const d = SYN[name](); if (!d) throw 0; const b = AC.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); SYNB[name] = b; } catch (e) { SYNB[name] = false; } return SYNB[name];
}
function synLoop(kind, bus) {   // Schleifen-Quelle wie loop(), aber aus dem Puffer; Tiefpass für „durch die Wand“
  const g = AC.createGain(); g.gain.value = 0; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2000; f.connect(g); g.connect(bus);
  let src = null; return { syn: kind, gain: g, filt: f, on: false, el: null,
    start() { if (src) return; const b = synBuf(kind); if (!b) return; src = AC.createBufferSource(); src.buffer = b; src.loop = true; src.connect(f); try { src.start(0, kind.slice(0, 4) === 'gtr:' ? 0 : Math.random() * b.duration); } catch (e) { /* egal */ } },
    stop() { if (!src) return; try { src.stop(); } catch (e) { /* egal */ } src.disconnect(); src = null; }, get running() { return !!src; } };
}
function oneShot(kind, v, pan) {   // Tür, Ladenglocke, Kasse
  if (!started || !AC || muted || document.hidden || AC.state !== 'running' || vol.amb <= 0) return false; const b = synBuf(kind); if (!b) return false;
  const now = performance.now(); if (now - (last['o_' + kind] || -1e9) < 650) return false; last['o_' + kind] = now;
  try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = v; s.connect(g); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan || 0; g.connect(p); p.connect(ambG); } else g.connect(ambG); s.start(); } catch (e) { return false; } return true;
}
// Außen: Gebäudeart → [Klang, Grundlautstärke]; ein vorhandener eigener Mitschnitt (ort_*.mp3) hat Vorrang
const ORTK = { disco: ['beat', 0.55], rollschuh: ['beat', 0.4], hangout: ['beat', 0.3], spielhalle: ['arcade', 0.35], bowling: ['bowling', 0.4], kino: ['kino', 0.3],
  wirtshaus: ['stimmen', 0.45], diner: ['stimmen', 0.35], pizzeria: ['stimmen', 0.3], cafe: ['stimmen', 0.3], imbiss: ['stimmen', 0.3], eisdiele: ['kinder', 0.3],
  baeckerei: ['markt', 0.35], werkstatt: ['hammer', 0.45], schreinerei: ['hammer', 0.4], baufirma: ['hammer', 0.35], steinbruch: ['hammer', 0.45], saegewerk: ['maschine', 0.4], carwash: ['wasser', 0.35],
  schule: ['kinder', 0.45], kindergarten: ['kinder', 0.4], spielplatz: ['kinder', 0.4], skatepark: ['kinder', 0.3], bmx: ['kinder', 0.3], lido: ['wasser', 0.4],
  chapel: ['glocke', 0.4], square: ['markt', 0.4], grange: ['markt', 0.35], farmstand: ['markt', 0.3], supermarkt: ['markt', 0.3], grossmarkt: ['markt', 0.3],
  sportsground: ['stadion', 0.45], bushalt: ['bus', 0.3], hof: ['maschine', 0.2] };
const ORTMP3 = { disco: 'ort_disco', baeckerei: 'ort_baeckerei', hof: 'ort_hof', spielplatz: 'ort_spielplatz' };
const zoomOf = V => Math.max(0, Math.min(1, Math.log(Math.max(1, V.SCALE)) / Math.log(8)));   // 0 = weit weg (SCALE ≤ 1), 1 = ganz nah (SCALE 8+)
const nahK = zk => 0.05 + 1.95 * Math.pow(zk, 1.13);   // Grundzoom (SCALE 3) ≈ 1×, ganz nah ≈ 2×, weit weg fast still
let duckM = 1, inK = 1, ORTDBG = {};
// Innen: Ton-Tabelle je Gebäudeart. Schleifen [Klang, Lautstärke, Bedingung]; Bedingung: n = nach Leuten drinnen, w = jemand wach, s = jemand schläft, o = nur offen, a = immer
const WOHN = { loops: [['stimmen', 0.35, 'w'], ['radio', 0.45, 'w'], ['schnarch', 0.5, 's']], door: 'tuer' };
const LADEN = { loops: [['markt', 0.6, 'n']], door: 'laden', kasse: 1 };
const ESSEN = x => ({ loops: [['stimmen', 0.75, 'n']].concat(x || []), door: 'laden', kasse: 1 });
const INNEN = {
  wohnwagen: WOHN, huette: WOHN, siedlung: WOHN, bungalow: WOHN, reihenhaus: WOHN, studentenheim: WOHN, seniorenheim: { loops: [['stimmen', 0.3, 'w'], ['radio', 0.35, 'w'], ['tick', 0.4, 'a'], ['schnarch', 0.5, 's']], door: 'tuer' }, apartments: WOHN, villa: WOHN, motel: WOHN,
  baeckerei: ESSEN([['ofen', 0.6, 'o']]), cafe: ESSEN([['ofen', 0.5, 'o'], ['radio', 0.3, 'o']]), wirtshaus: ESSEN([['radio', 0.55, 'o']]), diner: ESSEN([['radio', 0.55, 'o']]), pizzeria: ESSEN([['ofen', 0.5, 'o']]), imbiss: ESSEN([['ofen', 0.45, 'o']]), eisdiele: ESSEN([['kinder', 0.35, 'n']]),
  disco: { loops: [['beat', 1, 'o'], ['stimmen', 0.4, 'n']], door: 'tuer', kasse: 1 }, rollschuh: { loops: [['beat', 0.8, 'o'], ['kinder', 0.4, 'n']], door: 'tuer', kasse: 1 }, spielhalle: { loops: [['arcade', 0.9, 'o'], ['kinder', 0.3, 'n']], door: 'tuer', kasse: 1 },
  bowling: { loops: [['bowling', 0.9, 'o'], ['stimmen', 0.4, 'n']], door: 'tuer', kasse: 1 }, kino: { loops: [['kino', 0.9, 'o']], door: 'tuer', kasse: 1 }, minigolf: { loops: [['kinder', 0.5, 'n']], door: 'tuer', kasse: 1 }, hangout: { loops: [['beat', 0.35, 'o'], ['kinder', 0.5, 'n']], door: 'tuer' },
  bmx: { loops: [['kinder', 0.6, 'n']], door: 'tuer' }, skatepark: { loops: [['kinder', 0.6, 'n']], door: 'tuer' },
  werkstatt: { loops: [['hammer', 0.8, 'o'], ['maschine', 0.4, 'o']], door: 'tuer', kasse: 1 }, schreinerei: { loops: [['hammer', 0.7, 'o'], ['maschine', 0.5, 'o']], door: 'tuer', kasse: 1 }, saegewerk: { loops: [['maschine', 1, 'o']], door: 'tuer' },
  baufirma: { loops: [['hammer', 0.6, 'o'], ['schreib', 0.35, 'o']], door: 'tuer' }, steinbruch: { loops: [['hammer', 0.8, 'o'], ['maschine', 0.6, 'o']], door: 'tuer' }, spedition: { loops: [['maschine', 0.5, 'o'], ['schreib', 0.35, 'o']], door: 'tuer' },
  landmaschinen: { loops: [['maschine', 0.7, 'o']], door: 'tuer', kasse: 1 }, autohaendler: { loops: [['stimmen', 0.5, 'n'], ['schreib', 0.3, 'o']], door: 'laden', kasse: 1 }, muehle: { loops: [['maschine', 0.7, 'o']], door: 'tuer' }, molkerei: { loops: [['maschine', 0.6, 'o']], door: 'tuer' },
  hof: { loops: [['maschine', 0.3, 'o'], ['stimmen', 0.3, 'n']], door: 'tuer' }, dairyfarm: { loops: [['maschine', 0.4, 'o'], ['stimmen', 0.3, 'n']], door: 'tuer' }, huehner: { loops: [['stimmen', 0.3, 'n']], door: 'tuer' }, feld: { loops: [['maschine', 0.25, 'o']], door: 'tuer' }, orchard: { loops: [['stimmen', 0.3, 'n']], door: 'tuer' },
  grange: { loops: [['markt', 0.6, 'n']], door: 'laden', kasse: 1 }, farmstand: LADEN, carwash: { loops: [['wasser', 0.8, 'o'], ['maschine', 0.4, 'o']], door: 'tuer', kasse: 1 }, tankstelle: { loops: [['maschine', 0.3, 'o'], ['markt', 0.4, 'n']], door: 'laden', kasse: 1 },
  waschsalon: { loops: [['maschine', 0.6, 'o'], ['markt', 0.35, 'n']], door: 'laden', kasse: 1 }, salon: { loops: [['ofen', 0.4, 'o'], ['stimmen', 0.5, 'n']], door: 'laden', kasse: 1 }, metzgerei: { loops: [['hammer', 0.3, 'o'], ['markt', 0.5, 'n']], door: 'laden', kasse: 1 },
  videothek: { loops: [['radio', 0.45, 'o'], ['markt', 0.4, 'n']], door: 'laden', kasse: 1 }, records: { loops: [['radio', 0.6, 'o'], ['markt', 0.35, 'n']], door: 'laden', kasse: 1 }, computers: { loops: [['arcade', 0.3, 'o'], ['markt', 0.4, 'n']], door: 'laden', kasse: 1 },
  postoffice: { loops: [['schreib', 0.5, 'o'], ['markt', 0.4, 'n']], door: 'laden', kasse: 1 }, kiosk: LADEN, gemischt: LADEN, supermarkt: LADEN, baumarkt: LADEN, grossmarkt: LADEN, moebelhaus: LADEN, flowers: LADEN, florist: LADEN, pharmacy: LADEN, comics: LADEN, photo: LADEN,
  rathaus: { loops: [['stimmen', 0.5, 'n'], ['schreib', 0.6, 'o']], door: 'tuer' }, polizei: { loops: [['schreib', 0.7, 'o'], ['stimmen', 0.35, 'n']], door: 'tuer' }, arzt: { loops: [['tick', 0.6, 'a'], ['stimmen', 0.3, 'n']], door: 'tuer' }, vet: { loops: [['tick', 0.6, 'a'], ['stimmen', 0.3, 'n']], door: 'tuer' },
  schule: { loops: [['kinder', 0.9, 'n']], door: 'tuer' }, kindergarten: { loops: [['kinder', 0.9, 'n']], door: 'tuer' }, feuerwehr: { loops: [['maschine', 0.3, 'o'], ['stimmen', 0.35, 'n']], door: 'tuer' },
  sparkasse: { loops: [['stimmen', 0.4, 'n'], ['schreib', 0.4, 'o']], door: 'tuer', kasse: 1 }, bank: { loops: [['stimmen', 0.4, 'n'], ['schreib', 0.4, 'o']], door: 'tuer', kasse: 1 }, library: { loops: [['tick', 0.5, 'a'], ['stimmen', 0.15, 'n']], door: 'tuer' },
  chapel: { loops: [['orgel', 0.8, 'a']], door: 'tuer' }, sportsground: { loops: [['stadion', 0.9, 'o']], door: 'tuer', kasse: 1 }, lido: { loops: [['wasser', 0.7, 'o'], ['kinder', 0.6, 'n']], door: 'tuer', kasse: 1 },
  bushalt: { loops: [['bus', 0.7, 'a']] }, spielplatz: { loops: [['kinder', 0.7, 'n']] }, park: { loops: [['kinder', 0.3, 'n']] }, square: { loops: [['markt', 0.7, 'a']] },
};
const INNEN_STD = { loops: [['stimmen', 0.5, 'n']], door: 'tuer' };   // jede andere Gebäudeart: Murmeln nach Leuten drinnen
let inB = null, inSet = null, inUses = 0, inDbg = {}, synOnly = false; const evN = {};
const ISYN = {};   // Innen-Schleifen (eigene Quellen, nicht durch den Wand-Tiefpass gedämpft)
function innenTick(G, S, SIM) {
  const H = window.HAUS; let b = null; try { b = H && H.isOpen && H.state && H.state.pl && H.state.pl.b; } catch (e) { b = null; } if (b && !S.b.includes(b)) b = S.b.find(x => x.id === b.id) || null;
  if (b !== inB) { inB = b; inSet = null; inUses = b ? b.uses || 0 : 0; if (b) for (const k of ['tuer', 'laden', 'kasse']) synBuf(k); }
  const want = {};
  if (b) { const T = INNEN[b.t] || INNEN_STD, ppl = S.people.filter(p => p.loc === b.id && p.st === 'in'), sl = ppl.filter(p => p.act && p.act.type === 'schlaf').length, aw = ppl.length - sl;
    let open = true; try { open = !b.closed && b.betrieb !== 'leer' && (SIM.DB(b).open ? SIM.isOpen(b) : true); } catch (e) { /* egal */ }
    for (const [k, g, c] of T.loops) { let v = 0; if (c === 'a') v = g; else if (c === 'o') v = open ? g : 0; else if (c === 'n') v = g * Math.min(1, ppl.length / 5) * (ppl.length ? 1 : 0); else if (c === 'w') v = aw ? g * Math.min(1, 0.5 + aw / 4) : 0; else if (c === 's') v = sl ? g * Math.min(1, 0.6 + sl / 4) : 0; if (v > (want[k] || 0)) want[k] = v; }
    // Ereignisse: wer kommt/geht → Tür bzw. Ladenglocke; verkauft → Kasse
    const ids = new Set(ppl.map(p => p.id));
    if (inSet) { let inn = 0, out = 0; for (const id of ids) if (!inSet.has(id)) inn++; for (const id of inSet) if (!ids.has(id)) out++; if (inn) innen(b, T.door === 'laden' && open ? 'glocke' : 'tuer'); else if (out && T.door) innen(b, 'tuer'); }
    inSet = ids; const u = b.uses || 0; if (u > inUses && T.kasse) innen(b, 'kasse'); inUses = u;
    inDbg = { b: b.t, n: ppl.length, wach: aw, schlaf: sl, open };
  }
  // höchstens 3 Innen-Schleifen, lauteste zuerst; volle Nah-Lautstärke (2×)
  const top = Object.keys(want).filter(k => want[k] > 0.01).sort((x, y) => want[y] - want[x]).slice(0, 3), t = AC.currentTime;
  for (const k of new Set(Object.keys(ISYN).concat(top))) { let L = ISYN[k]; const v = top.includes(k) ? want[k] * 2 : 0; if (!L) { if (v <= 0) continue; L = ISYN[k] = synLoop(k, ambG); L.filt.frequency.value = 12000; }
    L.gain.gain.setTargetAtTime(v, t, v > 0 ? 0.35 : 0.6); if (v > 0) { L.start(); L.off = 0; } else if (L.running && ++L.off > 10) L.stop(); }
  inDbg.loops = {}; for (const k of top) inDbg.loops[k] = +(want[k] * 2).toFixed(2);
  return !!b;
}
// Schnittstelle für die Haus-Ansicht: AUDIO.innen(b, 'auf'|'zu'|'tuer'|'glocke'|'kasse') – Öffnen/Schließen erkennt audio.js auch selbst (HAUS.isOpen)
function innen(b, ev) {
  if (ev) evN[ev] = (evN[ev] || 0) + 1;
  if (ev === 'auf' || ev === 'zu') { setTimeout(() => { try { ambience(); } catch (e) { /* egal */ } }, 0); return true; }
  if (ev === 'tuer') return oneShot('tuer', 0.9, (Math.random() - 0.5) * 0.6); if (ev === 'glocke') return oneShot('laden', 0.8, 0.2); if (ev === 'kasse') return oneShot('kasse', 0.8, -0.2); return false;
}
// ---------- ORTSTON Personen: Tätigkeiten der Figuren klingen (gleiche Zoom-/Abstandsregel, gemeinsame Stimmen-Grenze mit den Gebäuden) ----------
// Gitarre (0.26): echte Aufnahmen je Musikrichtung (audio/gitarre_*.mp3, nur Gitarre, Schleife) – siehe GFILE/gtrFile oben.
const MIDI = m => 440 * Math.pow(2, (m - 69) / 12);
function genreOf(p) {   // Lieblings-Musikrichtung aus Vorlieben und Wesen (feste Zuordnung je Person)
  if (p.musik && GFILE[p.musik]) return p.musik; const i = p.interests || [], tr = p.traits || [], has = x => i.includes(x);
  if (has('duester')) return 'newwave'; if (has('tanz') || has('shopping')) return 'pop'; if (has('tiere') || p.arch === 'bauer' || has('angeln')) return 'country';
  if (has('trinken') || has('kegeln')) return 'blues'; if (has('autos') || has('sport') || tr.includes('draufgaenger')) return 'rock'; if (has('lesen') || has('kunst')) return 'klassik'; if (has('natur') || has('ruhe')) return 'folk';
  return ['rock', 'pop', 'folk', 'country', 'newwave', 'blues'][(p.id | 0) % 6];
}
Object.assign(SYN, {
  schach() { const a = babble(new Float32Array(6.3 * SR), 2, 400, 900, 90, 160, 3, rnd(83), 1); norm(a, 0.18); const r = rnd(89);
    for (const t0 of [0.6, 2.3, 2.6, 4.4]) hit(a, t0, 0.12, t => ((r() * 2 - 1) * 0.5 * Math.exp(-t * 120) + Math.sin(TAU * 950 * t) * Math.exp(-t * 60) + Math.sin(TAU * 1730 * t) * Math.exp(-t * 90) * 0.5)); return norm(seam(a, 0.3 * SR), 0.6); },
  schritte() { const a = new Float32Array(2.88 * SR), r = rnd(97); for (let k = 0; k < 8; k++) hit(a, k * 0.36, 0.12, t => Math.sin(TAU * 70 * t) * Math.exp(-t * 40) + (r() * 2 - 1) * Math.exp(-t * 90) * 0.4);
    for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] += (r() * 2 - 1) * 0.08 * Math.max(0, Math.sin(TAU * t / 1.44)); } return norm(a, 0.6); },
  rasen() { const a = new Float32Array(4 * SR), r = rnd(103); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / SR, f = 55 * (1 + 0.03 * Math.sin(TAU * 0.5 * t)); ph += f / SR; ph -= ph | 0; a[i] = (ph < 0.2 ? 0.6 : -0.15) + (r() * 2 - 1) * 0.25; } return norm(lp(a, 0.25), 0.6); },
  brutzeln() { const a = new Float32Array(4 * SR), r = rnd(107); for (let i = 0; i < a.length; i++) a[i] = (r() * 2 - 1) * 0.15; hp(a, 0.95); for (let k = 0; k < 40; k++) hit(a, r() * 3.9, 0.01, t => (r() * 2 - 1) * Math.exp(-t * 600)); return norm(a, 0.5); },
  hund() { const a = new Float32Array(5 * SR); for (const t0 of [0.5, 0.82, 3.0]) { let y1 = 0, y2 = 0, z1 = 0, z2 = 0; const R1 = rr => [2 * rr * Math.cos(TAU * 700 / SR), rr * rr], R2 = [2 * 0.97 * Math.cos(TAU * 1500 / SR), 0.97 * 0.97], [c1, c2] = R1(0.98);
      hit(a, t0, 0.18, t => { const x = ((t * 420 * (1 - t)) % 1 < 0.1 ? 1 : 0) * Math.sin(Math.PI * t / 0.18); const y = c1 * y1 - c2 * y2 + x * 0.1; y2 = y1; y1 = y; const z = R2[0] * z1 - R2[1] * z2 + x * 0.06; z2 = z1; z1 = z; return y + z * 0.6; }); } return norm(a, 0.7); },
  rollen() { const a = new Float32Array(4 * SR), r = rnd(109); for (let i = 0; i < a.length; i++) a[i] = (r() * 2 - 1) * 0.4; lp(a, 0.05); for (const t0 of [0.3, 1.5, 2.7]) hit(a, t0, 0.05, t => (r() * 2 - 1) * Math.exp(-t * 200) * 0.6); return norm(a, 0.5); },
  besen() { const a = new Float32Array(3.2 * SR), r = rnd(113); for (let i = 0; i < a.length; i++) { const t = i / SR, ph = (t % 0.8) / 0.8; a[i] = (r() * 2 - 1) * Math.pow(Math.sin(Math.PI * ph), 3) * 0.5; } return norm(hp(a, 0.9), 0.5); },
  jingle() { const a = new Float32Array(4 * SR), M = [72, 76, 79, 84, 79, 76, 72, 74]; M.forEach((m, k) => hit(a, k * 0.45, 0.6, bell(MIDI(m), 6, [[1, 0.6, 1], [3, 0.15, 2]]))); return norm(a, 0.6); },
});
// Tätigkeit (aktivitaet.js: act.akt) → [Klang, Grundlautstärke]; Stadtleben-Szenen (act.sl → Szenen-id) eigene Zeile
const PERSK = { gitarre: ['gtr', 0.5], schach: ['schach', 0.35], picknick: ['stimmen', 0.22], grill: ['brutzeln', 0.3], garten: ['rasen', 0.3], schrauben: ['hammer', 0.22], joggen: ['schritte', 0.3],
  skate: ['rollen', 0.25], rollschuh: ['rollen', 0.22], bmx: ['kinder', 0.22], ball: ['kinder', 0.3], frisbee: ['kinder', 0.22], huepfen: ['kinder', 0.28], seil: ['kinder', 0.28], schlitten: ['kinder', 0.3], schneemann: ['kinder', 0.25], drachen: ['kinder', 0.22], eislauf: ['kinder', 0.22],
  walkman: ['radio', 0.07], angeln: ['wasser', 0.15], enten: ['wasser', 0.15], ruder: ['wasser', 0.2], tret: ['wasser', 0.2], schwimmen: ['wasser', 0.25] };
const SLK = { musiker: ['gtr', 0.6], rasen: ['rasen', 0.4], handwerker: ['hammer', 0.35], lehrling: ['hammer', 0.3], autowaschen: ['wasser', 0.35], waschstrasse: ['wasser', 0.35], feger: ['besen', 0.3], laub: ['besen', 0.3],
  eiswagen: ['jingle', 0.4], haustier: ['hund', 0.35], entlaufen: ['hund', 0.4], tratsch: ['stimmen', 0.3], date: ['stimmen', 0.22], antrag: ['stimmen', 0.3], streit: ['stimmen', 0.4], versoehnung: ['stimmen', 0.25], geburtstag: ['stimmen', 0.35],
  hochzeit: ['stimmen', 0.4], eroeffnung: ['stimmen', 0.35], wochenmarkt: ['markt', 0.4], flohmarkt: ['markt', 0.35], blaskapelle: ['radio', 0.45], video: ['radio', 0.2], mixtape: ['radio', 0.2], schulbus: ['kinder', 0.3], einschulung: ['kinder', 0.3] };
function persCand(S, scr, VW, VH, nk, cand) {   // trägt Personen-Klänge in dieselbe Kandidaten-Liste ein wie die Gebäude
  const SLR = {}, LEAD = new Set(); try { for (const I of (window.STADTLEBEN && STADTLEBEN._run) || []) if (!I.done) { SLR[I.nr] = I.def.id; if (I.def.id === 'musiker' && I.roles && I.roles.a) LEAD.add(I.roles.a.id || I.roles.a); } } catch (e) { /* egal */ }
  for (const p of S.people) { if (p.st === 'in' || p.st === 'away' || p.hid || !p.act) continue; const ak = p.act.akt; let K = null;
    if (ak === 'sl') { const id = SLR[p.act.sl]; K = SLK[id] || null; if (K && K[0] === 'gtr' && !LEAD.has(p.id)) K = null; } else if (ak) K = PERSK[ak] || null;
    if (!K && p.talkT > 0) K = ['stimmen', 0.18];   // Gespräch auf der Straße
    if (!K) continue; const s = scr(p.x, p.y); if (s[0] < -10 || s[1] < -10 || s[0] > VW + 10 || s[1] > VH + 10) continue;
    const d = Math.hypot((s[0] - VW / 2) / (VW / 2), (s[1] - VH / 2) / (VH / 2)), v = K[1] * Math.max(0, 1 - d * 0.75) * nk; if (v < 0.005) continue;
    const name = 'syn_' + (K[0] === 'gtr' ? 'gtr:' + genreOf(p) + ':' + (((p.id | 0) + (S.day | 0)) % 2) : K[0]);
    if (!cand[name] || v > cand[name].v) cand[name] = { v, pan: Math.max(-1, Math.min(1, (s[0] - VW / 2) / (VW / 2) * 0.85)), t: 'p:' + (ak === 'sl' ? SLR[p.act.sl] : ak || 'gespraech'), d, pers: 1 }; }
}
// ---------- ORTSTON Moment-Musik: Lebensmomente, denen man zuschaut, bekommen eine eigene kurze Musik (0.26: echte Aufnahmen audio/moment_*.mp3) ----------
// romantisch (Antrag, Date, Versöhnung) · feierlich (Hochzeit, Eröffnung, Beförderung, Einschulung) · zart (Geburt, Strampler, Geburtsbaum, Abschied, Regenbogen)
// fröhlich (Geburtstag, Wunsch erfüllt, Bau-Moment). Läuft über den Szenen-Kanal (Musik blendet aus und danach wieder ein); am Moment-Ort lauter.
const MOMK = { antrag: 'romantisch', date: 'romantisch', versoehnung: 'romantisch', hochzeit: 'hochzeit', eroeffnung: 'feierlich', befoerderung: 'feierlich', einschulung: 'feierlich',
  geburt: 'zart', strampler: 'zart', geburtsbaum: 'zart', abschied: 'zart', geburtstag: 'froehlich' };
const MOMCD = { bau: 120000, wish: 45000 };   // Abklingzeiten (ms) für häufige Auslöser
let mom = null, momLast = {}, momWish = null;
const momBuf = kind => fileBuf('moment_' + kind);   // ORTSTON 0.26: hochzeit (Orchester), kapelle (Orgel), romantisch, zart, feierlich, konzert (80er-Rock), froehlich
function nahKapelle(pos) { try { if (!pos) return false; for (const b of G.S.b) if (b.t === 'chapel' && Math.hypot((b.x + 1) * 16 - pos[0], (b.y + 1) * 16 - pos[1]) < 5 * 16) return true; } catch (e) { /* egal */ } return false; }
function slAlive(sid) { try { const I = STADTLEBEN._run.find(I => I.sid === sid); return !!I && !I.done; } catch (e) { return false; } }
const MOMV = 0.55, MOMN = 0.62;   // KLEIN: Moment-Musik war 3–4 dB zu laut (Dateien −16,4 LUFS, Musik −20 LUFS): Startwert 0.8 → 0.55, Nähe-Regelung × 0.62 → am Moment-Ort gleich laut wie die normale Musik
function sceneBuf(name, buf, gain) {   // Szenen-Kanal mit einem erzeugten Klang (statt einer Datei); Musik blendet wie bei scene() aus und wieder ein
  if (!started || !AC || AC.state !== 'running' || sceneOn || forced) return false;
  const g = AC.createGain(); g.gain.value = 0; g.connect(sceneG); const src = AC.createBufferSource(); src.buffer = buf; src.connect(g); g.gain.setTargetAtTime(gain, AC.currentTime, 0.5);
  const el = { _g: g, paused: false, pause() { }, play() { return Promise.resolve(); }, removeAttribute() { try { src.stop(); } catch (e) { /* egal */ } }, load() { } };
  sceneOn = name; sceneEl = el; apply(); src.onended = () => { if (sceneEl === el) sceneEnd(); }; try { src.start(); } catch (e) { sceneEnd(); return false; } return true;
}
function momTick(G, S, V, scr, VW, VH, zk) {
  // laufender Moment: Lautstärke nach Nähe nachführen, Ende erkennen
  if (mom) { if (sceneOn !== mom.name) { const m0 = mom; mom = null;   // ORTSTON 0.26: Hochzeit an der Kapelle → nach der Orgel das Orchester, solange der Zug noch läuft
      if (m0.next && !sceneOn && !forced && m0.sid && slAlive(m0.sid)) { const b = momBuf(m0.next); if (b && sceneBuf('mom_' + m0.next, b, m0.v || MOMV)) mom = Object.assign({}, m0, { name: 'mom_' + m0.next, kind: m0.next, next: null }); } } else { let pos = null, alive = true; try { if (mom.sid) { const I = STADTLEBEN._run.find(I => I.sid === mom.sid); alive = !!I && !I.done; if (I) pos = I.anchor; } else pos = mom.pos; } catch (e) { /* egal */ }
      if (!alive) { sceneEnd(); mom = null; return; }
      let v = 0.9; if (pos) { const s = scr(pos[0], pos[1]), d = Math.hypot((s[0] - VW / 2) / (VW / 2), (s[1] - VH / 2) / (VH / 2)); v = (0.45 + 0.55 * Math.max(0, 1 - d * 0.6)) * (0.8 + 0.4 * zk); }
      v *= MOMN; /* KLEIN */ try { sceneEl._g.gain.setTargetAtTime(v, AC.currentTime, 0.4); } catch (e) { /* egal */ } mom.v = v; return; } }
  if (sceneOn || forced || G.wilma) return;
  const now = performance.now(), go = (kind, why, o) => { const key = o.cd ? why : kind; if (now - (momLast[key] || -1e9) < (o.cd || 60000)) return false; const b = momBuf(kind); if (!b) return false;
    if (!sceneBuf('mom_' + kind, b, MOMV)) return false; momLast[key] = now; mom = { name: 'mom_' + kind, kind, why, sid: o.sid || 0, pos: o.pos || null, v: MOMV, next: o.next || null }; return true; };   // KLEIN
  // 1) Stadtleben-Szenen, die man sieht oder denen man zuschaut
  try { const SLr = window.STADTLEBEN, w = SLr.watching; for (const I of SLr._run) { let k = MOMK[I.def.id]; if (!k || I.done) continue; const kap = (I.def.id === 'antrag' || I.def.id === 'hochzeit') && nahKapelle(I.anchor); if (kap) k = 'kapelle'; const seen = (w && w.sid === I.sid) || (() => { const s = scr(I.anchor[0], I.anchor[1]); return s[0] > 0 && s[1] > 0 && s[0] < VW && s[1] < VH; })();
    momBuf(k); if (seen && go(k, I.def.id, { sid: I.sid, next: kap && I.def.id === 'hochzeit' ? 'hochzeit' : null })) return; } } catch (e) { /* egal */ }
  // 1b) Konzert (Talente: großer Tag „Konzert“ läuft gerade) – wenn der Musiker im Bild ist
  try { for (const e of (S.tal && S.tal.plan) || []) { if (e.art !== 'tag' || e.hoehe !== 'konzert' || !e.lauf || e.fertig) continue; const p = S.people.find(q => q.id === e.pid); if (!p) continue; momBuf('konzert'); const s = scr(p.x, p.y);
    if (s[0] > 0 && s[1] > 0 && s[0] < VW && s[1] < VH && go('konzert', 'konzert', { cd: 180000, pos: [p.x, p.y] })) return; } } catch (e) { /* egal */ }
  // 2) Wunsch erfüllt (Ereignis), wenn die Person im Bild ist
  if (momWish) { const p = momWish; momWish = null; const s = scr(p.x, p.y); if (s[0] > 0 && s[1] > 0 && s[0] < VW && s[1] < VH && go('froehlich', 'wish', { cd: MOMCD.wish, pos: [p.x, p.y] })) return; }
  // 3) Bau-Moment (Gerüst fällt), 4) Regenbogen
  try { if (window.BAUMOMENT && BAUMOMENT.n > 0) { momBuf('froehlich'); if (go('froehlich', 'bau', { cd: MOMCD.bau })) return; } } catch (e) { /* egal */ }
  try { if (window.MOMENTE && MOMENTE.state.rb) { momBuf('zart'); if (go('zart', 'regenbogen', { cd: 300000 })) return; } } catch (e) { /* egal */ }
}
function momHook() { try { if (window.G && G.on && !momHook.done) { momHook.done = 1; G.on('event', e => { if (e && e.type === 'wishDone' && e.p && !e.small) momWish = e.p; }); } } catch (e) { /* egal */ } }
let ambDbg = {};
const nahS = V => { const base = Math.max(2, Math.floor(Math.min(innerWidth / 300, innerHeight / 170))), r = V.SCALE / base, rf = Math.max(2.5, Math.min(4, (V.ZMAX || base * 4) / base)), x = Math.max(0, Math.min(1, (r - 1.1) / (rf - 1.1))); return 2 * Math.pow(x, 1.5); };   // ORTSTON: Grundzoom (je Gerät wie render.js) und weiter draußen still, ab ~2× leise, ganz nah 2×
function ambience() {
  if (!started || !AC || asleep || AC.state !== 'running') return; /* 27B-TON */ const G = window.G, S = G && G.S, V = G && G.view, SIM = window.SIM; if (!S || !V || !SIM) return;
  const h = S.time * 24, day = h >= 5 && h < 19.5, rain = S.rainT > 0, cam = V.cam, VW = V.VW, VH = V.VH, zoomK = Math.max(0, Math.min(1, (V.SCALE - 1.5) / 3.5));
  const drin = innenTick(G, S, SIM); inK = drin ? 0.3 : 1;   // ORTSTON: Haus-Ansicht offen → draußen leiser, Innen-Ton voll
  // immer gleich laut
  ambSet('amb_wind', 0.3 * inK); ambSet('amb_regen', rain ? 0.9 * inK : 0);
  const nv = have('amb_voegel'), ng = have('amb_grillen');
  ambSet(nv ? 'amb_voegel' : 'amb_morgen', day && !rain ? (nv ? 0.6 : 0.32) * inK : 0); ambSet(ng ? 'amb_grillen' : 'amb_nacht', !day ? (ng ? 0.55 : 0.32) * inK : 0);
  // Murmeln: Leute draußen im Bild × Zoom, leise, mit Obergrenze
  const scr = (x, y) => { const s = V.toScreen(x, y, 0); return [s[0] - cam.x, s[1] - cam.y]; };
  let n = 0; const ppl = S.people.concat(...S.queue.map(q => q.members));
  for (const p of ppl) { if (p.st === 'in' || p.st === 'away' || p.hid || (p.act && p.act.type === 'schlaf')) continue; const s = scr(p.x, p.y); if (s[0] > 0 && s[1] > 0 && s[0] < VW && s[1] < VH) n++; }
  const mur = Math.min(0.5, Math.max(0, n - 1) / 12) * nahS(V) * 0.5; /* ORTSTON */ ambSet('amb_murmeln', mur * inK);
  const dbg = { n, mur: +mur.toFixed(2), zoomK: +zoomK.toFixed(2) };
  // ORTSTON außen: je Klang die nächste offene Quelle im Bild; Zoom 0..1 → fast still .. ≈2× Grundlautstärke; höchstens 3 gleichzeitig (lauteste = nächste zuerst)
  const zk = zoomOf(V), nk = nahS(V), cand = {}; /* ORTSTON: nur beim Hineinzoomen hörbar */ let near = 9;
  for (const b of S.b) { const K = ORTK[b.t]; if (!K || b.closed) continue; let op = false; try { op = SIM.isOpen(b); } catch (e) { /* egal */ } if (!op || (b.t === 'spielplatz' && !day)) continue;
    const d0 = SIM.DB(b), s = scr((b.x + d0.w / 2) * 16, (b.y + d0.h / 2) * 16); if (s[0] < -20 || s[1] < -20 || s[0] > VW + 20 || s[1] > VH + 20) continue;
    const d = Math.hypot((s[0] - VW / 2) / (VW / 2), (s[1] - VH / 2) / (VH / 2)), v = K[1] * Math.max(0, 1 - d * 0.75) * nk; if (v < 0.005) continue;
    const mp = ORTMP3[b.t], name = mp && have(mp) && !synOnly ? mp : 'syn_' + K[0]; if (d < near) near = d;
    if (!cand[name] || v > cand[name].v) cand[name] = { v, pan: Math.max(-1, Math.min(1, (s[0] - VW / 2) / (VW / 2) * 0.85)), t: b.t, d }; }
  if (!drin) persCand(S, scr, VW, VH, nk, cand);   // Personen-Tätigkeiten
  const top = [], ortN = []; let nb = 0; for (const k of Object.keys(cand).sort((x, y) => cand[y].v - cand[x].v)) { if (top.length >= 4) break; if (!cand[k].pers) { if (nb >= 3) continue; nb++; } else if (cand[k].d < near) near = cand[k].d; top.push(k); }   // höchstens 4 zusammen (Gebäude höchstens 3), die nächsten/lautesten zuerst
  for (const k in AMB) if ((k.slice(0, 4) === 'syn_' || k.slice(0, 4) === 'ort_') && k !== 'ort_strasse' && !top.includes(k)) ambSet(k, 0);
  for (const k of top) { const c = cand[k]; ambSet(k, drin ? 0 : c.v, c.pan); const A = AMB[k]; if (A && A.L.filt) A.L.filt.frequency.setTargetAtTime(700 + 6300 * zk * zk, AC.currentTime, 0.3); dbg[k] = [+c.v.toFixed(2), +c.pan.toFixed(2), c.t]; ortN.push(k); }
  if (have('ort_strasse')) { const T = SIM.TER, ter = SIM.terrain, MW = SIM.MW, pts = []; let moving = 0, best = null, bd = 1e9; for (const p of S.people) if (p.st === 'walk') moving++; if (moving > 1) for (let i = 0; i < ter.length; i++) if (ter[i] === T.CROSS) pts.push([(i % MW) * 16 + 8, ((i / MW) | 0) * 16 + 8]);
    for (const q of pts) { const s = scr(q[0], q[1]); if (s[0] < 0 || s[1] < 0 || s[0] > VW || s[1] > VH) continue; const d = Math.hypot((s[0] - VW / 2) / (VW / 2), (s[1] - VH / 2) / (VH / 2)); if (d < bd) { bd = d; best = s; } }
    const v = best ? (day ? 0.4 : 0.15) * Math.max(0, 1 - bd * 0.75) * nahS(V) * 0.5 * inK : 0; ambSet('ort_strasse', v, best ? (best[0] - VW / 2) / (VW / 2) * 0.85 : null); if (v > 0.005) dbg.ort_strasse = +v.toFixed(2); }
  // Musik leiser, wenn nah auf ein klingendes Gebäude gezoomt (bis −35 %) bzw. in der Haus-Ansicht (−55 %)
  const dk = drin ? 0.45 : 1 - 0.35 * Math.max(0, Math.min(1, (nk - 0.4) / 1.2)) * Math.max(0, Math.min(1, (0.6 - near) / 0.4));
  if (Math.abs(dk - duckM) > 0.01) { duckM = dk; try { const G2 = window.G, q = (G2.paused || G2.held) ? 0.45 : 1; musicG.gain.setTargetAtTime(vol.music * 0.55 * q * duckM * (sceneOn ? 0 : 1), AC.currentTime, 0.8); } catch (e) { /* egal */ } }
  momHook(); if (!drin) momTick(G, S, V, scr, VW, VH, zk); dbg.moment = mom ? { kind: mom.kind, why: mom.why, v: +(mom.v || 0).toFixed(2) } : null;
  dbg.orte = ortN.length; dbg.duck = +duckM.toFixed(2); dbg.zk = +zk.toFixed(2); dbg.innen = drin ? inDbg : null; dbg.ev = evN;
  ambDbg = dbg;
}
// Ladenglocke: jemand betritt ein Geschäft – nur wenn es im Bild ist, lauter zur Bildmitte und beim Heranzoomen, links/rechts verteilt, höchstens alle 4 s
function shopBell(b) {
  if (!started || !AC || muted || document.hidden || AC.state !== 'running' || vol.amb <= 0 || !have('sfx_ladenglocke')) return false; const now = performance.now(); if (now - (last.glocke || -1e9) < 4000) return false;
  const G = window.G, V = G && G.view, SIM = window.SIM; if (!V || !b) return false; const d = SIM.DB(b), s = V.toScreen((b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16, 0), x = s[0] - V.cam.x, y = s[1] - V.cam.y; if (x < 0 || y < 0 || x > V.VW || y > V.VH) return false;
  const dist = Math.hypot((x - V.VW / 2) / (V.VW / 2), (y - V.VH / 2) / (V.VH / 2)), zoomK = Math.max(0, Math.min(1, (V.SCALE - 1.5) / 3.5)), v = 0.9 * Math.max(0, 1 - dist * 0.75) * nahS(V) * 0.5; /* ORTSTON */ if (v < 0.03) return false; last.glocke = now;
  const go = buf => { if (!buf) return; try { const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = buf; g.gain.value = v; src.connect(g); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, (x - V.VW / 2) / (V.VW / 2) * 0.85)); g.connect(p); p.connect(ambG); } else g.connect(ambG); src.start(); } catch (e) { /* egal */ } };
  const bf = load('ladenglocke'); if (bf && bf.then) bf.then(go); else go(bf); ambDbg.glocke = [+v.toFixed(2), +((x - V.VW / 2) / (V.VW / 2) * 0.85).toFixed(2)]; return true;
}
// ---------- „Tippen für Ton“: kleines Symbol, solange der Ton (noch) nicht läuft ----------
let chip = null;
function chipShow(on) {
  if (on && !chip) { chip = document.createElement('button'); chip.id = 'ktone'; const en = /^en/.test((window.I18N && I18N.lang) || document.documentElement.lang || navigator.language || 'de');
    chip.innerHTML = '<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M2 6h3l4-3v10l-4-3H2z"/><path stroke="currentColor" stroke-width="1.5" fill="none" d="M11 5l4 6M15 5l-4 6"/></svg><span>' + (en ? 'Tap for sound' : 'Tippen für Ton') + '</span>';
    chip.style.cssText = 'position:fixed;left:calc(env(safe-area-inset-left) + 10px);bottom:calc(env(safe-area-inset-bottom) + 62px);z-index:40;display:flex;align-items:center;gap:6px;min-height:34px;padding:2px 12px;font:inherit;font-size:16px;color:#ffe7a8;background:#0b1414e6;border:2px solid #8a6a2c;border-radius:18px';
    chip.onclick = first; (document.body || document.documentElement).appendChild(chip); }
  if (chip) chip.hidden = !on;
}
function chipCheck() { chipShow(!muted && (!AC || AC.state !== 'running')); }
function first() {
  if (!init()) return; if (AC.state !== 'running') { const p = AC.resume(); if (p && p.then) p.then(chipCheck, chipCheck); }
  for (const k in loops) if (loops[k].on && loops[k].el && loops[k].el.paused) { const p = loops[k].el.play(); if (p && p.catch) p.catch(() => { }); }
  if (!started) { started = true; manifest().then(() => { for (const n of ['klick', 'bauen', 'blase']) load(n); clock(); setInterval(clock, 1000); /* ORTSTON 0.26: Moment-Musik wird erst bei Bedarf geladen (momBuf) */ setInterval(ambience, 250); introMusic(); }); }
  setTimeout(chipCheck, 400);
}
for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, first, { passive: true, capture: true });
manifest();
// Aus dem Menü (Rahmen) kommend ist der Ton schon freigeschaltet → sofort starten, ohne extra Tippen
function autoStart() { let act = false; try { act = (navigator.userActivation && navigator.userActivation.hasBeenActive) || (window.parent !== window && window.parent.navigator.userActivation && window.parent.navigator.userActivation.hasBeenActive); } catch (e) { /* egal */ } if (act) first(); }
addEventListener('load', () => { autoStart(); setTimeout(chipCheck, 1200); });
// Neues Spiel: einmal die Intro-Musik, danach die normale Musik
function introMusic() { try { const S = window.G && G.S; if (S && S.day === 0 && S.story && S.story.i === 0 && !S.flags.introMus) { S.flags.introMus = 1; scene('musik_intro', { max: 75 }); } } catch (e) { /* egal */ } }
// Tab-/App-Wechsel: beim Zurückkommen Ton neu starten; klappt das nicht von selbst (iPhone), erscheint wieder „Tippen für Ton“
// 27B-TON: App im Hintergrund / Tab versteckt / Seite verlassen (auch zurück ins Menü) → ALLES still: Elemente pausieren + Ton-Kontext anhalten (auch erzeugte Klänge)
let asleep = false;
function sleep() { asleep = true; try { for (const k in loops) loops[k].el && loops[k].el.pause(); if (sceneEl) sceneEl.pause(); if (mel) mel.el.pause(); if (AC && AC.state === 'running') AC.suspend().catch(() => { }); } catch (e) { /* egal */ } }
function wake(e) { if (document.hidden || (e && e.type === 'pagehide')) { sleep(); apply(); return; } asleep = false; apply(); if (!AC) return;
  const go = () => { if (asleep) return; for (const k in loops) if (loops[k].on && loops[k].el) { const p = loops[k].el.play(); if (p && p.catch) p.catch(() => { }); } if (sceneEl) { const p = sceneEl.play(); if (p && p.catch) p.catch(() => { }); } if (mel && mel.on) { const p = mel.el.play(); if (p && p.catch) p.catch(() => { }); } chipCheck(); };
  if (AC.state !== 'running') { const p = AC.resume(); if (p && p.then) p.then(go, chipCheck); setTimeout(chipCheck, 700); } else go(); }
// 27B-TON: Wilmas ferne Melodie (fund.js) über denselben Kontext – nie zusätzlich zur Spukmusik (nie 2× dasselbe Stück)
let mel = null;
function melodie(v, pan) {
  v = +v || 0; if (!started || !AC || muted || asleep || curM === 'musik_spuk' || sceneOn === 'musik_spuk') v = 0;
  if (!mel) { if (v <= 0 || !have('musik_spuk')) return false; const el = new Audio(); el.src = BASE + 'musik_spuk.mp3'; el.loop = true; el.crossOrigin = 'anonymous'; const g = AC.createGain(); g.gain.value = 0; let pn = null;
    try { AC.createMediaElementSource(el).connect(g); } catch (e) { return false; } if (AC.createStereoPanner) { pn = AC.createStereoPanner(); g.connect(pn); pn.connect(master); } else g.connect(master); mel = { el, g, p: pn, on: false, stopT: 0 }; }
  const t = AC.currentTime; mel.g.gain.setTargetAtTime(v, t, v > 0 ? 0.4 : 0.3); if (mel.p && pan != null) mel.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.3);
  if (v > 0) { clearTimeout(mel.stopT); mel.stopT = 0; mel.on = true; if (mel.el.paused && AC.state === 'running') { const p = mel.el.play(); if (p && p.catch) p.catch(() => { }); } } else { mel.on = false; if (!mel.stopT && !mel.el.paused) mel.stopT = setTimeout(() => { mel.stopT = 0; if (mel && !mel.on) mel.el.pause(); }, 1500); }
  return true;
}
document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake); addEventListener('focus', wake); addEventListener('pagehide', wake); addEventListener('freeze', sleep); /* 27B-TON */
// leiser Klick bei jedem Knopf
addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('button')) play('klick'); }, { passive: true, capture: true });
window.AUDIO = { innen: (b, ev) => innen(b, ev), moment(kind, nurLaden) { try { const b = momBuf(kind); if (nurLaden || !b) return false; return sceneBuf('mom_' + kind, b, MOMV); } catch (e) { return false; } } /* K3-P7: Moment-Stück für eine Story-Szene (feierlich, zart …); nurLaden = Datei vorab holen */ };   // ORTSTON: Schnittstelle für die Haus-Ansicht
window.SND = {
  _rec() { return AC && master ? { AC, master } : null; },   // AUFNAHME: Ton fürs Video (js/aufnahme.js) abgreifen
  play, scene, sceneEnd, jingle, bus: busSeq, shopBell, get vol() { return { music: vol.music, sfx: vol.sfx, amb: vol.amb }; }, setAmb(v) { vol.amb = Math.max(0, Math.min(1, +v || 0)); apply(); save(); }, get amb() { return Object.assign({ scene: sceneOn }, ambDbg); }, get have() { return [...HAVE]; }, get audible() { const o = {}; for (const k in loops) { const L = loops[k]; if (L.el && !L.el.paused && L.gain.gain.value > 0.02) o[k] = +L.gain.gain.value.toFixed(2); } if (sceneEl && !sceneEl.paused) o['szene:' + sceneOn] = 1; if (mel && !mel.el.paused && mel.g.gain.value > 0.02) o['melodie:musik_spuk'] = +mel.g.gain.value.toFixed(2); return o; }, melodie /* 27B-TON */, get asleep() { return asleep; },   // für Tests: was gerade hörbar ist
  setMusic(v) { vol.music = Math.max(0, Math.min(1, +v || 0)); apply(); save(); }, setSfx(v) { vol.sfx = Math.max(0, Math.min(1, +v || 0)); apply(); save(); }, get hint() { return hintM; }, setHint(m) { if (m === 'an' || m === 'leise' || m === 'aus') { hintM = m; save(); } }, get hintCnt() { return Object.assign({}, hintCnt); },   // POPTON
  mute(v) { muted = !!v; apply(); chipCheck(); }, _test() { fakeEnd = true; }, force(n) { forced = n || null; forcedT = performance.now(); if (started) clock(); }, _synOnly(v) { synOnly = !!v; }, _mom(k, x, y) { const b = momBuf(k); if (b && sceneBuf('mom_' + k, b, MOMV)) { mom = { name: 'mom_' + k, kind: k, why: 'test', pos: x != null ? [x, y] : null }; return true; } return false; }, _hold0() { mT = -1e9; mH = -1e9; }, get muted() { return muted; }, get started() { return started; }, get base() { return BASE; },
  get state() { return { files: Object.keys(FILEB).map(k => k + ':' + (FILEB[k] === 'p' ? 'p' : FILEB[k] ? 1 : 0)).join(' '), dayN, mem: Object.keys(loops), pos: loops[curM] && loops[curM].el ? Math.round(loops[curM].el.currentTime) : 0, scene: sceneOn, ac: AC ? AC.state : 'none', syn: Object.keys(SYNB).map(k => k + ':' + (SYNB[k] === 'p' ? 'p' : SYNB[k] ? 1 : 0)).join(' '), wk: WK ? 1 : wkFail ? 'fail' : 0, music: curM, forced, gH: +gH.toFixed(2), gain: loops[curM] && loops[curM].gain ? +loops[curM].gain.gain.value.toFixed(2) : 0, amb: Object.keys(AMB).filter(k => AMB[k].cur > 0.005).join('+'), loaded: Object.keys(bufs).filter(k => bufs[k] && !bufs[k].then), failed: Object.keys(bufs).filter(k => bufs[k] === false).concat(Object.keys(loops).filter(k => loops[k].bad)) }; },
};
})();
