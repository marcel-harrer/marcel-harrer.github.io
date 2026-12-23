// Fogwick – Ton: Musik Tag/Nacht mit Überblenden, leises Hintergrund-Geräusch, Töne. Erster Ton erst nach der ersten Berührung.
(() => {
'use strict';
const BASE = window.FOGWICK_AUDIO_BASE || (/\/spiel\//.test(location.pathname) ? '../audio/' : 'audio/');
const KEY = 'fogwick_audio';
const vol = { music: 0.5, sfx: 0.7, amb: 0.6 };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { if (s.music >= 0 && s.music <= 1) vol.music = +s.music; if (s.sfx >= 0 && s.sfx <= 1) vol.sfx = +s.sfx; if (s.amb >= 0 && s.amb <= 1) vol.amb = +s.amb; } } catch (e) { /* kein Speicher */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ music: vol.music, sfx: vol.sfx, amb: vol.amb })); } catch (e) { /* egal */ } };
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
function apply() { if (!AC) return; const t = AC.currentTime; musicG.gain.setTargetAtTime(vol.music * 0.55 * (sceneOn ? 0 : 1), t, sceneOn ? 0.25 : 0.6); sceneG.gain.setTargetAtTime(vol.music * 0.6, t, 0.08); sfxG.gain.setTargetAtTime(vol.sfx, t, 0.05); ambG.gain.setTargetAtTime(vol.amb * 0.5, t, 0.2); master.gain.setTargetAtTime(muted || document.hidden ? 0 : 1, t, 0.06); }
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
  if (on) { const p = L.el.play(); if (p && p.catch) p.catch(() => { L.on = false; }); } else { clearTimeout(L.stopT); L.stopT = setTimeout(() => { if (!L.on) L.el.pause(); }, sec * 1000 + 200); }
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
  const now = performance.now(); if (now - (last[name] || -1e9) < (GAP[name] || 100)) return false; last[name] = now;
  const go = b => { if (!b) return; try { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; g.gain.value = (gain || 1) * (GAIN[name] || 0.8); s.connect(g); g.connect(sfxG); s.start(); } catch (e) { /* egal */ } };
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
function swap(m, sec) { const old = curM; if (old) { fade(old, musicG, false, sec); setTimeout(() => { if (curM !== old) drop(old); }, sec * 1000 + 400); } const N = loop(m, musicG); if (isDay(m) || m === 'musik_spuk' || m === 'musik_fest') { try { N.el.currentTime = 0; } catch (e) { /* egal */ } } fade(m, musicG, true, sec); curM = m; mT = performance.now(); mH = gH; try { curPh = phase(window.G.S.time * 24); } catch (e) { /* egal */ } }
function clock() {
  if (!started || !AC) return; const G = window.G, S = G && G.S; if (!S) return;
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
  const quiet = (G.paused || G.held) ? 0.45 : 1; musicG.gain.setTargetAtTime(vol.music * 0.55 * quiet * (sceneOn ? 0 : 1), AC.currentTime, sceneOn ? 0.25 : 0.6);   // bei Pause leiser
}
// ---------- Raum-Ton: Murmeln nach Leuten im Bild × Zoom, Orte mit eigenem Klang (nur im Bild, links/rechts), Wetter und Tageszeit immer gleich laut ----------
const AMB = {};   // name -> { L (Schleife), pan, cur }
function ambSet(name, v, pan) {
  let a = AMB[name]; if (!a) { if (v <= 0.005 || !have(name)) return; const L = loop(name, ambG); if (L.bad) return; a = AMB[name] = { L, cur: 0, pan: null, off: 0 };
    if (AC.createStereoPanner) { try { a.pan = AC.createStereoPanner(); L.gain.disconnect(); L.gain.connect(a.pan); a.pan.connect(ambG); } catch (e) { a.pan = null; } } }
  const L = a.L, t = AC.currentTime; if (a.pan && pan != null) a.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.3);
  L.gain.gain.setTargetAtTime(v, t, 0.5); a.cur = v;
  if (v > 0.005) { a.off = 0; if (L.el.paused) { const p = L.el.play(); if (p && p.catch) p.catch(() => { }); } L.on = true; } else if (!L.el.paused && ++a.off > 12) { L.el.pause(); L.on = false; }
}
const ORT = { ort_baeckerei: ['baeckerei', 1, 0.5], ort_hof: ['hof', 0, 0.5], ort_spielplatz: ['spielplatz', 0, 0.45], ort_disco: ['disco', 1, 0.55] };   // Klang: [Gebäude, nur wenn offen, Lautstärke]
let ambDbg = {};
const nahS = V => { const base = Math.max(2, Math.floor(Math.min(innerWidth / 300, innerHeight / 170))), r = V.SCALE / base, rf = Math.max(2.5, Math.min(4, (V.ZMAX || base * 4) / base)), x = Math.max(0, Math.min(1, (r - 1.1) / (rf - 1.1))); return 2 * Math.pow(x, 1.5); };   // ORTSTON25: Grundzoom (je Gerät wie render.js) und weiter draußen still, ab ~2× leise, ganz nah 2×
function ambience() {
  if (!started || !AC || AC.state !== 'running') return; const G = window.G, S = G && G.S, V = G && G.view, SIM = window.SIM; if (!S || !V || !SIM) return;
  const h = S.time * 24, day = h >= 5 && h < 19.5, rain = S.rainT > 0, cam = V.cam, VW = V.VW, VH = V.VH, zoomK = Math.max(0, Math.min(1, (V.SCALE - 1.5) / 3.5));
  // immer gleich laut
  ambSet('amb_wind', 0.3); ambSet('amb_regen', rain ? 0.9 : 0);
  const nv = have('amb_voegel'), ng = have('amb_grillen');
  ambSet(nv ? 'amb_voegel' : 'amb_morgen', day && !rain ? (nv ? 0.6 : 0.32) : 0); ambSet(ng ? 'amb_grillen' : 'amb_nacht', !day ? (ng ? 0.55 : 0.32) : 0);
  // Murmeln: Leute draußen im Bild × Zoom, leise, mit Obergrenze
  const scr = (x, y) => { const s = V.toScreen(x, y, 0); return [s[0] - cam.x, s[1] - cam.y]; };
  let n = 0; const ppl = S.people.concat(...S.queue.map(q => q.members));
  for (const p of ppl) { if (p.st === 'in' || p.st === 'away' || p.hid || (p.act && p.act.type === 'schlaf')) continue; const s = scr(p.x, p.y); if (s[0] > 0 && s[1] > 0 && s[0] < VW && s[1] < VH) n++; }
  const mur = Math.min(0.5, Math.max(0, n - 1) / 12) * nahS(V) * 0.5; /* ORTSTON25 */ ambSet('amb_murmeln', mur);
  // Orts-Klänge: nächstes passendes Gebäude zur Bildmitte, nur wenn im Bild; näher an der Mitte und näher herangezoomt = lauter; links/rechts nach Lage im Bild
  const dbg = { n, mur: +mur.toFixed(2), zoomK: +zoomK.toFixed(2) };
  const place = (name, pts, base) => { let best = null, bd = 1e9; for (const q of pts) { const s = scr(q[0], q[1]); if (s[0] < 0 || s[1] < 0 || s[0] > VW || s[1] > VH) continue; const d = Math.hypot((s[0] - VW / 2) / (VW / 2), (s[1] - VH / 2) / (VH / 2)); if (d < bd) { bd = d; best = s; } }
    const v = best ? base * Math.max(0, 1 - bd * 0.75) * nahS(V) : 0; /* ORTSTON25 */ ambSet(name, v, best ? (best[0] - VW / 2) / (VW / 2) * 0.85 : null); if (v > 0.005) dbg[name] = [+v.toFixed(2), best ? +((best[0] - VW / 2) / (VW / 2) * 0.85).toFixed(2) : 0]; };
  for (const k in ORT) { const [tp, open, base] = ORT[k]; if (!have(k)) continue; const pts = []; for (const b of S.b) { if (b.t !== tp || b.closed || (open && !SIM.isOpen(b))) continue; const d = SIM.DB(b); pts.push([(b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16]); } place(k, pts, k === 'ort_spielplatz' && !day ? 0 : base); }
  if (have('ort_strasse')) { const T = SIM.TER, ter = SIM.terrain, MW = SIM.MW, pts = []; let moving = 0; for (const p of S.people) if (p.st === 'walk') moving++; if (moving > 1) for (let i = 0; i < ter.length; i++) if (ter[i] === T.CROSS) pts.push([(i % MW) * 16 + 8, ((i / MW) | 0) * 16 + 8]); place('ort_strasse', pts, day ? 0.4 : 0.15); }
  ambDbg = dbg;
}
// Ladenglocke: jemand betritt ein Geschäft – nur wenn es im Bild ist, lauter zur Bildmitte und beim Heranzoomen, links/rechts verteilt, höchstens alle 4 s
function shopBell(b) {
  if (!started || !AC || muted || document.hidden || AC.state !== 'running' || vol.amb <= 0 || !have('sfx_ladenglocke')) return false; const now = performance.now(); if (now - (last.glocke || -1e9) < 4000) return false;
  const G = window.G, V = G && G.view, SIM = window.SIM; if (!V || !b) return false; const d = SIM.DB(b), s = V.toScreen((b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16, 0), x = s[0] - V.cam.x, y = s[1] - V.cam.y; if (x < 0 || y < 0 || x > V.VW || y > V.VH) return false;
  const dist = Math.hypot((x - V.VW / 2) / (V.VW / 2), (y - V.VH / 2) / (V.VH / 2)), zoomK = Math.max(0, Math.min(1, (V.SCALE - 1.5) / 3.5)), v = 0.9 * Math.max(0, 1 - dist * 0.75) * nahS(V) * 0.5; /* ORTSTON25 */ if (v < 0.03) return false; last.glocke = now;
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
  if (!started) { started = true; manifest().then(() => { for (const n of ['klick', 'bauen', 'blase']) load(n); clock(); setInterval(clock, 1000); setInterval(ambience, 300); introMusic(); }); }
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
function wake() { apply(); if (!AC) return; if (document.hidden) { for (const k in loops) loops[k].el && loops[k].el.pause(); if (sceneEl) sceneEl.pause(); return; }
  const go = () => { for (const k in loops) if (loops[k].on && loops[k].el) { const p = loops[k].el.play(); if (p && p.catch) p.catch(() => { }); } if (sceneEl) { const p = sceneEl.play(); if (p && p.catch) p.catch(() => { }); } chipCheck(); };
  if (AC.state !== 'running') { const p = AC.resume(); if (p && p.then) p.then(go, chipCheck); setTimeout(chipCheck, 700); } else go(); }
document.addEventListener('visibilitychange', wake); addEventListener('pageshow', wake); addEventListener('focus', wake);
// leiser Klick bei jedem Knopf
addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('button')) play('klick'); }, { passive: true, capture: true });
window.SND = {
  _rec() { return AC && master ? { AC, master } : null; },   // AUFNAHME: Ton fürs Video (js/aufnahme.js) abgreifen
  play, scene, sceneEnd, jingle, bus: busSeq, shopBell, get vol() { return { music: vol.music, sfx: vol.sfx, amb: vol.amb }; }, setAmb(v) { vol.amb = Math.max(0, Math.min(1, +v || 0)); apply(); save(); }, get amb() { return Object.assign({ scene: sceneOn }, ambDbg); }, get have() { return [...HAVE]; }, get audible() { const o = {}; for (const k in loops) { const L = loops[k]; if (L.el && !L.el.paused && L.gain.gain.value > 0.02) o[k] = +L.gain.gain.value.toFixed(2); } if (sceneEl && !sceneEl.paused) o['szene:' + sceneOn] = 1; return o; },   // für Tests: was gerade hörbar ist
  setMusic(v) { vol.music = Math.max(0, Math.min(1, +v || 0)); apply(); save(); }, setSfx(v) { vol.sfx = Math.max(0, Math.min(1, +v || 0)); apply(); save(); },
  mute(v) { muted = !!v; apply(); chipCheck(); }, _test() { fakeEnd = true; }, force(n) { forced = n || null; forcedT = performance.now(); if (started) clock(); }, _hold0() { mT = -1e9; mH = -1e9; }, get muted() { return muted; }, get started() { return started; }, get base() { return BASE; },
  get state() { return { dayN, mem: Object.keys(loops), pos: loops[curM] && loops[curM].el ? Math.round(loops[curM].el.currentTime) : 0, scene: sceneOn, ac: AC ? AC.state : 'none', music: curM, forced, gH: +gH.toFixed(2), gain: loops[curM] && loops[curM].gain ? +loops[curM].gain.gain.value.toFixed(2) : 0, amb: Object.keys(AMB).filter(k => AMB[k].cur > 0.005).join('+'), loaded: Object.keys(bufs).filter(k => bufs[k] && !bufs[k].then), failed: Object.keys(bufs).filter(k => bufs[k] === false).concat(Object.keys(loops).filter(k => loops[k].bad)) }; },
};
})();
