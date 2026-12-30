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
function apply() { if (!AC) return; const t = AC.currentTime; musicG.gain.setTargetAtTime(vol.music * 0.55 * duckM * (sceneOn ? (/^film_/.test(sceneOn) ? 0.35 : 0) : 1), t, sceneOn ? 0.25 : 0.6);   /* 31-FILMTON: Musik läuft leise unter dem Film weiter */ sceneG.gain.setTargetAtTime(Math.max(vol.music, vol.sfx) * 0.6, t, 0.08);   /* 31-FILMTON: Filme auch bei leiser Musik hörbar */ sfxG.gain.setTargetAtTime(vol.sfx, t, 0.05); ambG.gain.setTargetAtTime(vol.amb * 0.5 * (sceneOn && /^film_/.test(sceneOn) ? 0.35 : 1), t, 0.2); master.gain.setTargetAtTime(muted || document.hidden ? 0 : 1, t, 0.06); }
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
  const el = new Audio(); el.src = BASE + name + '.mp3' + (name === 'musik_nacht' ? '?v=2' : ''); el.loop = !!o.loop; el.crossOrigin = 'anonymous'; const g = AC.createGain(); g.gain.value = o.gain || (/^film_/.test(name) ? 1.4 : 1); g.connect(sceneG);   /* 31-FILMTON: Film-Dateien sind leiser abgemischt (≈ −27 dB) */ try { AC.createMediaElementSource(el).connect(g); } catch (e) { return false; } el._g = g;
  sceneOn = name; sceneEl = el; apply(); el.addEventListener('ended', () => { if (sceneEl === el) sceneEnd(); }); el.addEventListener('error', () => { if (sceneEl === el) sceneEnd(); });
  const p = el.play(); if (p && p.catch) p.catch(() => { if (sceneEl === el) sceneEnd(); });
  if (o.max) sceneT = setTimeout(() => { if (sceneEl === el) sceneEnd(); }, o.max * 1000); return true;
}
// 47: Festbeginn = nur ein kurzer, weicher Ton (früher 15 s Erfolgsmusik, die die Festmusik verdrängte); danach gleich „musik_fest“
function festTon() { if (!started || !AC || muted || AC.state !== 'running') return false; if (sceneOn) sceneEnd(); jump = true;
  const go = b => { if (!b) return; try { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime; s.buffer = b; s.playbackRate.value = 0.84; f.type = 'lowpass'; f.frequency.value = 1300; f.Q.value = 0.3; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.04); g.gain.setValueAtTime(0.5, t + 0.7); g.gain.linearRampToValueAtTime(0, t + 1.5); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); s.stop(t + 1.6); } catch (e) { /* egal */ } };
  const b = load('aufgabe'); if (b && b.then) b.then(go); else go(b); return true; }
const jingle = (name, fallback) => name === 'fest' ? festTon() : scene('jingle_' + name) || (fallback ? play(fallback) : false);
// Bus kommt an: Motor nähert sich (leise und dumpf → laut und klar), Bremse, Tür, Schritte
function busSeq(withJingle) {
  if (!started || !AC || muted || AC.state !== 'running') return false; if (!have('sfx_bus_motor')) return play('bus');
  const now = performance.now(); if (now - (last.busSeq || -1e9) < 9000) return false; last.busSeq = now;
  const at = (name, sec, vol2, shape) => { const b = load(name), go = buf => { if (!buf) return; try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf; const t0 = AC.currentTime + sec; if (shape) shape(s, g, t0, buf.duration); else { g.gain.value = vol2; s.connect(g); } g.connect(sfxG); s.start(t0); } catch (e) { /* egal */ } }; if (b && b.then) b.then(go); else go(b); };
  at('bus_motor', 0, 1, (s, g, t0, dur) => { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(350, t0); f.frequency.exponentialRampToValueAtTime(5000, t0 + 2.2); g.gain.setValueAtTime(0.03, t0); g.gain.exponentialRampToValueAtTime(0.9, t0 + 2.2); g.gain.setTargetAtTime(0, t0 + 2.5, 0.35); s.connect(f); f.connect(g); });
  /* 31-BUG: Bremse und Tür erst, wenn der Bus wirklich am Halt steht (SIM.bus.ph 'halt'); Schritte kommen von busUnload in sim.js */
  const t0 = performance.now(), wb = () => { const b = window.SIM && SIM.bus; if (!b || performance.now() - t0 > 90000) return; if (b.ph === 'halt' && !b.hid) { at('bus_bremse', 0, 0.8); at('bus_tuer', 1.1, 0.8); return; } if (b.ph === 'out') return; setTimeout(wb, 120); }; setTimeout(wb, 120);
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
  const gtr = name.slice(0, 4) === 'gtr:';   // 28-TON2: Gitarre = Aufnahme als Puffer-Schleife, alles andere = Datei-Schleife
  let a = AMB[name]; if (!a) { if (v <= 0.005 || (!gtr && !have(name))) return; const L = gtr ? gtrLoop(name.slice(4), ambG) : loop(name, ambG); if (L.bad) return; a = AMB[name] = { L, cur: 0, pan: null, off: 0 };
    if (AC.createStereoPanner) { try { a.pan = AC.createStereoPanner(); L.gain.disconnect(); L.gain.connect(a.pan); a.pan.connect(ambG); } catch (e) { a.pan = null; } } }
  const L = a.L, t = AC.currentTime; if (a.pan && pan != null) a.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.3);
  L.gain.gain.setTargetAtTime(v, t, 0.5); a.cur = v;
  if (L.syn) { if (v > 0.005) { a.off = 0; L.start(); L.on = true; } else if (L.running && ++a.off > 12) { L.stop(); L.on = false; } return; }
  if (v > 0.005) { a.off = 0; if (L.el.paused) { const p = L.el.play(); if (p && p.catch) p.catch(() => { }); } L.on = true; } else if (!L.el.paused && ++a.off > 12) { L.el.pause(); L.on = false; }
}
// ---------- 28-TON2: Orts-Klänge nur noch aus echten Aufnahmen (audio/ort_*.mp3, amb_*.mp3, sfx_*.mp3, gitarre_*.mp3) – alle im Code erzeugten Klänge sind entfernt; ohne passende Datei bleibt es still ----------
// Außen: je Datei die nächste offene Quelle im Bild; lauter beim Heranzoomen (ganz nah ≈ 2× Grundlautstärke), links/rechts nach Lage; höchstens 3 Gebäude gleichzeitig.
// Innen (Haus-Ansicht „Ansehen“): dieselbe Aufnahme wie beim Hineinzoomen, etwas lauter (28-DISCO); Ladenglocke/Kasse an echte Ereignisse gekoppelt. Schnittstelle: AUDIO.innen(b, ereignis).
// ORTSTON 0.26: Gitarre und Moment-Musik sind echte Aufnahmen (audio/gitarre_*.mp3, audio/moment_*.mp3), erst bei Bedarf geladen; fehlt eine Datei → still
const FILEB = {};   // Dateiname -> AudioBuffer | 'p' (lädt) | false
function fileBuf(f) {
  if (f in FILEB) return FILEB[f] === 'p' ? null : FILEB[f]; if (!AC || !have(f)) return (FILEB[f] = false); FILEB[f] = 'p';
  fetch(BASE + f + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no))).then(b => { FILEB[f] = b; }).catch(() => { FILEB[f] = false; }); return null;
}
const GFILE = { rock: ['rock_1', 'rock_2'], newwave: ['newwave_1', 'newwave_2'], blues: ['blues_1', 'blues_2'], folk: ['folk_1', 'folk_2'], pop: ['pop_1', 'pop_2'], country: ['country_1'], klassik: ['klassik_1'] };   // E-Gitarre: rock, newwave (clean/Funk), blues_2
const gtrFile = id => { const [g, k] = id.split(':'), L = GFILE[g] || GFILE.folk; return 'gitarre_' + L[(+k || 0) % L.length]; };
function gtrLoop(id, bus) {   // 28-TON2: Gitarren-Schleife aus der Aufnahme (Puffer), Tiefpass für „durch die Wand“
  const g = AC.createGain(); g.gain.value = 0; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2000; f.connect(g); g.connect(bus);
  let src = null; return { syn: id, gain: g, filt: f, on: false, el: null,
    start() { if (src) return; const b = fileBuf(gtrFile(id)); if (!b) return; src = AC.createBufferSource(); src.buffer = b; src.loop = true; src.connect(f); try { src.start(0); } catch (e) { /* egal */ } },
    stop() { if (!src) return; try { src.stop(); } catch (e) { /* egal */ } src.disconnect(); src = null; }, get running() { return !!src; } };
}
function fileShot(name, v, pan) {   // 28-TON2: kurzer Ereignis-Ton aus audio/sfx_<name>.mp3 auf der Raum-Spur (Ladenglocke, Kasse); ohne Datei still
  if (!started || !AC || muted || document.hidden || AC.state !== 'running' || vol.amb <= 0 || !have('sfx_' + name)) return false;
  const now = performance.now(); if (now - (last['o_' + name] || -1e9) < 650) return false; last['o_' + name] = now;
  const go = b => { if (!b) return; try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan || 0; g.connect(p); p.connect(ambG); } else g.connect(ambG); s.start(); } catch (e) { /* egal */ } };
  const b = load(name); if (b && b.then) b.then(go); else go(b); return true;
}
// Außen: Gebäudeart → [Aufnahme, Grundlautstärke] – nur wo es eine passende Datei gibt
const ORTK = { disco: ['ort_disco', 0.65] /* 28-DISCO2: lauter */, rollschuh: ['ort_disco', 0.4], hangout: ['ort_disco', 0.3],
  baeckerei: ['ort_baeckerei', 0.35], hof: ['ort_hof', 0.3], dairyfarm: ['ort_hof', 0.3], huehner: ['ort_hof', 0.25],
  spielplatz: ['ort_spielplatz', 0.4], schule: ['ort_spielplatz', 0.35], kindergarten: ['ort_spielplatz', 0.35], skatepark: ['ort_spielplatz', 0.25], bmx: ['ort_spielplatz', 0.25] };
const zoomOf = V => Math.max(0, Math.min(1, Math.log(Math.max(1, V.SCALE)) / Math.log(8)));   // 0 = weit weg (SCALE ≤ 1), 1 = ganz nah (SCALE 8+)
let duckM = 1, inK = 1, inMur = 0; let inMp = null, inMpV = 0;   // 28-DISCO, 28-TON2
// Innen: Ladenglocke beim Hereinkommen (Läden), Kasse beim Verkauf; Gebäude mit eigener Orts-Aufnahme spielen sie (28-DISCO)
const LADEN_T = new Set(['baeckerei', 'cafe', 'wirtshaus', 'diner', 'pizzeria', 'imbiss', 'eisdiele', 'grange', 'farmstand', 'tankstelle', 'waschsalon', 'salon', 'metzgerei', 'videothek', 'records', 'computers', 'postoffice', 'kiosk', 'gemischt', 'supermarkt', 'baumarkt', 'grossmarkt', 'moebelhaus', 'flowers', 'florist', 'pharmacy', 'comics', 'photo', 'autohaendler']);
let inB = null, inSet = null, inUses = 0, inDbg = {}; const evN = {};
let inSchn = 0;   /* 31-SCHNARCH */
function innenTick(G, S, SIM) {
  const H = window.HAUS; let b = null; try { b = H && H.isOpen && H.state && H.state.pl && H.state.pl.b; } catch (e) { b = null; } if (b && !S.b.includes(b)) b = S.b.find(x => x.id === b.id) || null;
  if (!b) { inMp = null; inMpV = 0; inMur = 0; inSchn = 0; }   // 28-DISCO
  if (b !== inB) { inB = b; inSet = null; inUses = b ? b.uses || 0 : 0; if (b) { load('ladenglocke'); load('geld'); } }
  if (b) { const ppl = S.people.filter(p => p.loc === b.id && p.st === 'in');
    let open = true; try { open = !b.closed && b.betrieb !== 'leer' && (SIM.DB(b).open ? SIM.isOpen(b) : true); } catch (e) { /* egal */ }
    const kI = ORTK[b.t]; inMp = kI && have(kI[0]) && open ? kI[0] : null; inMpV = inMp ? Math.min(1.45, kI[1] * 2.4) : 0;   // 28-DISCO: echte Orts-Aufnahme, etwas lauter als ganz nah gezoomt
    const ids = new Set(ppl.map(p => p.id)), laden = LADEN_T.has(b.t);
    if (inSet && open && laden) { let inn = 0; for (const id of ids) if (!inSet.has(id)) inn++; if (inn) innen(b, 'glocke'); }
    inSet = ids; const u = b.uses || 0; if (u > inUses && laden) innen(b, 'kasse'); inUses = u;
    const wach = ppl.filter(p => !(p.act && p.act.type === 'schlaf')), schlaf = ppl.length - wach.length;   /* 31-SCHNARCH: Schlafende murmeln nicht, sie schnarchen leise */
    inMur = inMp || !wach.length ? 0 : 0.5 * Math.min(1, 0.4 + wach.length / 6); inSchn = !inMp && schlaf ? Math.min(0.75, 0.35 + schlaf * 0.08) * (wach.length ? 0.5 : 1) : 0;   // 28-TON2
    inDbg = { b: b.t, n: ppl.length, open, mp: inMp, mur: +inMur.toFixed(2) };
  }
  return !!b;
}
// Schnittstelle für die Haus-Ansicht: AUDIO.innen(b, 'auf'|'zu'|'tuer'|'glocke'|'kasse') – Öffnen/Schließen erkennt audio.js auch selbst (HAUS.isOpen)
function innen(b, ev) {
  if (ev) evN[ev] = (evN[ev] || 0) + 1;
  if (ev === 'auf' || ev === 'zu') { setTimeout(() => { try { ambience(); } catch (e) { /* egal */ } }, 0); return true; }
  if (ev === 'glocke') return fileShot('ladenglocke', 0.7, 0.2); if (ev === 'kasse') return fileShot('geld', 0.45, -0.2); return false;   // 28-TON2: Tür hat keine Aufnahme → still
}
// ---------- ORTSTON Personen: Tätigkeiten der Figuren klingen – 28-TON2: nur noch mit Aufnahme (Gitarre, Kinderspiel) ----------
function genreOf(p) {   // Lieblings-Musikrichtung aus Vorlieben und Wesen (feste Zuordnung je Person)
  if (p.musik && GFILE[p.musik]) return p.musik; const i = p.interests || [], tr = p.traits || [], has = x => i.includes(x);
  if (has('duester')) return 'newwave'; if (has('tanz') || has('shopping')) return 'pop'; if (has('tiere') || p.arch === 'bauer' || has('angeln')) return 'country';
  if (has('trinken') || has('kegeln')) return 'blues'; if (has('autos') || has('sport') || tr.includes('draufgaenger')) return 'rock'; if (has('lesen') || has('kunst')) return 'klassik'; if (has('natur') || has('ruhe')) return 'folk';
  return ['rock', 'pop', 'folk', 'country', 'newwave', 'blues'][(p.id | 0) % 6];
}
// Tätigkeit (aktivitaet.js: act.akt) → [Klang, Grundlautstärke]; Stadtleben-Szenen (act.sl → Szenen-id) eigene Zeile
const KIND = 'ort_spielplatz';
const PERSK = { gitarre: ['gtr', 0.5], bmx: [KIND, 0.18], ball: [KIND, 0.22], frisbee: [KIND, 0.18], huepfen: [KIND, 0.2], seil: [KIND, 0.2], schlitten: [KIND, 0.22], schneemann: [KIND, 0.18], drachen: [KIND, 0.18], eislauf: [KIND, 0.18] };
const SLK = { musiker: ['gtr', 0.6], schulbus: [KIND, 0.22], einschulung: [KIND, 0.22] };
function persCand(S, scr, VW, VH, nk, cand) {   // trägt Personen-Klänge in dieselbe Kandidaten-Liste ein wie die Gebäude
  const SLR = {}, LEAD = new Set(); try { for (const I of (window.STADTLEBEN && STADTLEBEN._run) || []) if (!I.done) { SLR[I.nr] = I.def.id; if (I.def.id === 'musiker' && I.roles && I.roles.a) LEAD.add(I.roles.a.id || I.roles.a); } } catch (e) { /* egal */ }
  for (const p of S.people) { if (p.st === 'in' || p.st === 'away' || p.hid || !p.act) continue; const ak = p.act.akt; let K = null;
    if (ak === 'sl') { const id = SLR[p.act.sl]; K = SLK[id] || null; if (K && K[0] === 'gtr' && !LEAD.has(p.id)) K = null; } else if (ak) K = PERSK[ak] || null;
    if (!K || (K[0] !== 'gtr' && !have(K[0]))) continue; const s = scr(p.x, p.y); if (s[0] < -10 || s[1] < -10 || s[0] > VW + 10 || s[1] > VH + 10) continue;
    const d = Math.hypot((s[0] - VW / 2) / (VW / 2), (s[1] - VH / 2) / (VH / 2)), v = K[1] * Math.max(0, 1 - d * 0.75) * nk; if (v < 0.005) continue;
    const name = K[0] === 'gtr' ? 'gtr:' + genreOf(p) + ':' + (((p.id | 0) + (S.day | 0)) % 2) : K[0];
    if (!cand[name] || v > cand[name].v) cand[name] = { v, pan: Math.max(-1, Math.min(1, (s[0] - VW / 2) / (VW / 2) * 0.85)), t: 'p:' + (ak === 'sl' ? SLR[p.act.sl] : ak), d, pers: 1 }; }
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
  /* 33-BALL: Feier im Ballsaal – vorhandene Aufnahme, wenn das Grand im Bild ist */ try { const q = window.BALLSAAL33 && BALLSAAL33.on && BALLSAAL33.musik(); if (q) { momBuf(q.kind); const s = scr(q.pos[0], q.pos[1]); if (s[0] > 0 && s[1] > 0 && s[0] < VW && s[1] < VH && go(q.kind, 'ballsaal', { cd: 90000, pos: q.pos })) return; } } catch (e) { /* egal */ }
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
  const mur = Math.min(0.5, Math.max(0, n - 1) / 12) * nahS(V) * 0.5; /* ORTSTON */ ambSet('amb_murmeln', Math.max(mur * inK, inMur)); if (have('amb_schnarchen')) ambSet('amb_schnarchen', drin ? inSchn : 0);   // 28-TON2: drinnen Stimmengewirr aus der Aufnahme nach Leuten im Haus
  const dbg = { n, mur: +mur.toFixed(2), zoomK: +zoomK.toFixed(2) };
  // ORTSTON außen: je Klang die nächste offene Quelle im Bild; Zoom 0..1 → fast still .. ≈2× Grundlautstärke; höchstens 3 gleichzeitig (lauteste = nächste zuerst)
  const zk = zoomOf(V), nk = nahS(V), cand = {}; /* ORTSTON: nur beim Hineinzoomen hörbar */ let near = 9;
  for (const b of S.b) { const K = ORTK[b.t]; if (!K || b.closed) continue; let op = false; try { op = SIM.isOpen(b); } catch (e) { /* egal */ } if (!op || (b.t === 'spielplatz' && !day)) continue;
    const d0 = SIM.DB(b), s = scr((b.x + d0.w / 2) * 16, (b.y + d0.h / 2) * 16); if (s[0] < -20 || s[1] < -20 || s[0] > VW + 20 || s[1] > VH + 20) continue;
    const d = Math.hypot((s[0] - VW / 2) / (VW / 2), (s[1] - VH / 2) / (VH / 2)), v = K[1] * Math.max(0, 1 - d * 0.75) * nk; if (v < 0.005) continue;
    const name = K[0]; if (!have(name)) continue; if (d < near) near = d;   // 28-TON2: nur Aufnahmen
    if (!cand[name] || v > cand[name].v) cand[name] = { v, pan: Math.max(-1, Math.min(1, (s[0] - VW / 2) / (VW / 2) * 0.85)), t: b.t, d }; }
  if (!drin) persCand(S, scr, VW, VH, nk, cand);   // Personen-Tätigkeiten
  const top = [], ortN = []; let nb = 0; for (const k of Object.keys(cand).sort((x, y) => cand[y].v - cand[x].v)) { if (top.length >= 4) break; if (!cand[k].pers) { if (nb >= 3) continue; nb++; } else if (cand[k].d < near) near = cand[k].d; top.push(k); }   // höchstens 4 zusammen (Gebäude höchstens 3), die nächsten/lautesten zuerst
  for (const k in AMB) if ((k.slice(0, 4) === 'gtr:' || k.slice(0, 4) === 'ort_') && k !== 'ort_strasse' && !top.includes(k) && !(drin && k === inMp)) ambSet(k, 0);   // 28-TON2
  for (const k of top) { if (drin && k === inMp) continue; /* 28-TON2 */ const c = cand[k]; ambSet(k, drin ? 0 : c.v, c.pan); const A = AMB[k]; if (A && A.L.filt) A.L.filt.frequency.setTargetAtTime(700 + 6300 * zk * zk, AC.currentTime, 0.3); dbg[k] = [+c.v.toFixed(2), +c.pan.toFixed(2), c.t]; ortN.push(k); }
  if (drin && inMp) { ambSet(inMp, inMpV, 0); dbg.innenMp = [inMp, +inMpV.toFixed(2)]; }   // 28-DISCO: in der Haus-Ansicht dieselbe Aufnahme wie beim Hineinzoomen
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
  mute(v) { muted = !!v; apply(); chipCheck(); }, _test() { fakeEnd = true; }, force(n) { forced = n || null; forcedT = performance.now(); if (started) clock(); }, _mom(k, x, y) { const b = momBuf(k); if (b && sceneBuf('mom_' + k, b, MOMV)) { mom = { name: 'mom_' + k, kind: k, why: 'test', pos: x != null ? [x, y] : null }; return true; } return false; }, _hold0() { mT = -1e9; mH = -1e9; }, get muted() { return muted; }, get started() { return started; }, get base() { return BASE; },
  get state() { return { files: Object.keys(FILEB).map(k => k + ':' + (FILEB[k] === 'p' ? 'p' : FILEB[k] ? 1 : 0)).join(' '), dayN, mem: Object.keys(loops), pos: loops[curM] && loops[curM].el ? Math.round(loops[curM].el.currentTime) : 0, scene: sceneOn, ac: AC ? AC.state : 'none', syn: '', /* 28-TON2: keine erzeugten Klänge mehr */ music: curM, forced, gH: +gH.toFixed(2), gain: loops[curM] && loops[curM].gain ? +loops[curM].gain.gain.value.toFixed(2) : 0, amb: Object.keys(AMB).filter(k => AMB[k].cur > 0.005).join('+'), loaded: Object.keys(bufs).filter(k => bufs[k] && !bufs[k].then), failed: Object.keys(bufs).filter(k => bufs[k] === false).concat(Object.keys(loops).filter(k => loops[k].bad)) }; },
};
})();
