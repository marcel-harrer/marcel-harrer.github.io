// Fogwick – Titelmenü: Sprache, Knöpfe, Einstellungen, Vollbild, Intro, Start ins Spiel
(function () {
'use strict';
const MH = window.MH, S = MH.stage, $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
const SAVES = ['fogwick_v1', 'misthollow85_v1'], K_SET = 'fogwick_settings', K_FS = 'fogwick_fullscreen', K_LANG = 'nebeltal_lang', GAME = 'spiel/index.html';
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* kein Speicher */ } } };

// ---------- Texte (Original Englisch, Deutsch übersetzt) ----------
const TX = {
  en: {
    loading: 'The fog is lifting …', sub: 'Small Town Secrets', newGame: 'New Game', continue: 'Continue', settings: 'Settings', credits: 'Credits', version: 'Demo · Chapter 1',
    chooseMode: 'How would you like to play?', story: 'With Rosie', storyDesc: 'Mayor Rosie Crane needs your help. Wake the sleepy town – and find out what the fog is hiding.', start: 'Start',
    endless: 'Free play', endlessDesc: 'No tasks – just the learning helper. Your valley, your pace.', soon: 'Coming soon', lockedMsg: 'Endless Mode is still wrapped in fog. Coming soon!',
    saveWarn: 'Note: a new game replaces your saved town.',
    language: 'Language', fullscreen: 'Fullscreen', on: 'On', off: 'Off', music: 'Music', sound: 'Sound', bigText: 'Larger text', speed: 'Game speed',
    speedHint: 'You set the pace in the game, at the top right: pause, 1×, 2× or 3×. Take your time – Fogwick isn\'t going anywhere.',
    fsHint: 'Fullscreen isn\'t available in this browser. Tip: use “Add to Home Screen” – then the game opens in fullscreen.', fsBack: 'Tap anywhere to return to fullscreen.', fsEnter: 'Fullscreen', fsExit: 'Exit fullscreen',
    credGame: 'Fogwick: Small Town Secrets – a cozy town-building mystery', credBy: 'Idea, design and direction: the Fogwick team. Pixel art, code and words: made by hand, with a lot of help from Claude.',
    credFonts: 'Fonts', credPix: '© The Pixelify Sans Project Authors', credThanks: 'Thank you', credThanksText: 'To everyone who tests, breaks and loves this little town. And to Rosie, for the cake.',
    skip: 'Skip', next: 'Next', go: 'Let\'s go!', mayor: 'Mayor of Fogwick',
    letter: 'Fogwick, March 1985\n\n{greet},\n\nour little town has been asleep far too long, and the fog simply won\'t lift. I need someone with a kind heart at the town hall – I think that someone is you.\n\nTake the night bus. I\'ll be waiting with cake.', sealHint: 'Tap the seal to open',
    i2: 'The last bus of the night rattles deeper into the hills. Outside the window: pines, more pines – and fog as thick as cotton wool.',
    i3: 'Then, all at once, the fog opens up. Down in the valley a handful of windows are glowing. So that\'s it: Fogwick.',
    i4: 'There you are at last, {name}! Welcome to Fogwick. I\'m Rosie. Come along – there\'s so much to do, and the cake is still warm.',
    langName: 'EN', nameT: 'What\'s your name?', nameHint: 'Rosie would like to know how to greet you.', nameOk: 'That\'s me!', anLieber: 'Dear …', anLiebe: 'Dear …', anHallo: 'Hi …', appT: 'Make Fogwick an app', app1: 'Tap “Share” in the browser bar', app2: 'Choose “Add to Home Screen”', app3: 'Start Fogwick from the new icon – fullscreen, no bars', appNote: 'iPhone browsers can\'t switch websites to fullscreen. As a Home Screen app it works.',
  },
  de: {
    loading: 'Der Nebel lichtet sich …', sub: 'Geheimnisse einer Kleinstadt', newGame: 'Neues Spiel', continue: 'Weiterspielen', settings: 'Einstellungen', credits: 'Mitwirkende', version: 'Demo · Kapitel 1',
    chooseMode: 'Wie möchtest du spielen?', story: 'Mit Rosie', storyDesc: 'Bürgermeisterin Rosie Crane braucht deine Hilfe. Weck das verschlafene Städtchen auf – und finde heraus, was der Nebel verbirgt.', start: 'Starten',
    endless: 'Freies Spiel', endlessDesc: 'Keine Aufträge – nur der Lern-Helfer. Dein Tal, dein Tempo.', soon: 'Bald', lockedMsg: 'Der Endlos-Modus liegt noch im Nebel. Kommt bald!',
    saveWarn: 'Hinweis: Ein neues Spiel ersetzt deine gespeicherte Stadt.',
    language: 'Sprache', fullscreen: 'Vollbild', on: 'An', off: 'Aus', music: 'Musik', sound: 'Ton', bigText: 'Größere Schrift', speed: 'Spieltempo',
    speedHint: 'Das Tempo stellst du im Spiel oben rechts ein: Pause, 1×, 2× oder 3×. Lass dir Zeit – Fogwick läuft dir nicht davon.',
    fsHint: 'Vollbild geht in diesem Browser nicht. Tipp: „Zum Home-Bildschirm hinzufügen“ – dann öffnet sich das Spiel im Vollbild.', fsBack: 'Tippe irgendwohin, um wieder ins Vollbild zu wechseln.', fsEnter: 'Vollbild', fsExit: 'Vollbild verlassen',
    credGame: 'Fogwick: Geheimnisse einer Kleinstadt – ein gemütliches Aufbauspiel mit Geheimnis', credBy: 'Idee, Gestaltung und Leitung: das Fogwick-Team. Pixelgrafik, Code und Texte: von Hand gemacht, mit viel Hilfe von Claude.',
    credFonts: 'Schriften', credPix: '© The Pixelify Sans Project Authors', credThanks: 'Danke', credThanksText: 'An alle, die dieses Städtchen testen, kaputt machen und lieb gewinnen. Und an Rosie, für den Kuchen.',
    skip: 'Überspringen', next: 'Weiter', go: 'Los geht\'s!', mayor: 'Bürgermeisterin von Fogwick',
    letter: 'Fogwick, im März 1985\n\n{greet},\n\nunser Städtchen schläft schon viel zu lange, und der Nebel will einfach nicht weichen. Ich brauche im Rathaus jemanden mit gutem Herzen – ich glaube, das bist du.\n\nNimm den Nachtbus. Ich warte mit Kuchen.', sealHint: 'Siegel antippen zum Öffnen',
    i2: 'Der letzte Bus der Nacht rumpelt immer tiefer in die Hügel. Vor dem Fenster: Tannen, noch mehr Tannen – und Nebel, dick wie Watte.',
    i3: 'Dann reißt der Nebel plötzlich auf. Unten im Tal leuchten ein paar Fenster. Das ist es also: Fogwick.',
    i4: 'Da bist du ja endlich, {name}! Willkommen in Fogwick. Ich bin Rosie. Komm mit – es gibt so viel zu tun, und der Kuchen ist noch warm.',
    langName: 'DE', nameT: 'Wie heißt du?', nameHint: 'Rosie möchte wissen, wie sie dich begrüßen soll.', nameOk: 'Das bin ich!', anLieber: 'Lieber …', anLiebe: 'Liebe …', anHallo: 'Hallo …', appT: 'Fogwick als App', app1: 'Tippe unten auf „Teilen“', app2: 'Wähle „Zum Home-Bildschirm“', app3: 'Starte Fogwick über das neue Symbol – im Vollbild, ohne Leisten', appNote: 'Browser auf dem iPhone können Webseiten nicht ins Vollbild schalten. Als Home-Bildschirm-App klappt es.',
  },
};
let LANG = 'en';
{ const l = q.get('lang') || ls.get(K_LANG) || ls.get('monsterspa_lang'); LANG = l === 'de' || l === 'en' ? l : ((navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'); }
const K_PL = 'fogwick_player';
const PL = () => { try { return JSON.parse(ls.get(K_PL) || 'null'); } catch (e) { return null; } };
const T0 = k => (TX[LANG] && TX[LANG][k]) || TX.en[k] || k;
const T = k => { const s = T0(k); if (s.indexOf('{') < 0) return s; const P = PL(), n = P && P.name || '', en = LANG === 'en';
  const greet = !n ? (en ? 'Dear newcomer' : 'Liebe Neue, lieber Neuer') : (en ? (P.anrede === 'hallo' ? 'Hi ' : 'Dear ') : (P.anrede === 'lieber' ? 'Lieber ' : P.anrede === 'liebe' ? 'Liebe ' : 'Hallo ')) + n;
  return s.split('{greet}').join(greet).split(', {name}').join(n ? ', ' + n : ''); };

// ---------- Einstellungen ----------
const SET = Object.assign({ music: 70, sfx: 70, big: false }, (() => { try { return JSON.parse(ls.get(K_SET) || '{}'); } catch (e) { return {}; } })());
const saveSet = () => ls.set(K_SET, JSON.stringify({ big: SET.big }));
const K_AUD = 'fogwick_audio';
const AUD = Object.assign({ music: 0.5, sfx: 0.7 }, (() => { try { return JSON.parse(ls.get(K_AUD) || '{}'); } catch (e) { return {}; } })());
for (const k of ['music', 'sfx']) AUD[k] = Math.max(0, Math.min(1, +AUD[k])); if (isNaN(AUD.music)) AUD.music = 0.5; if (isNaN(AUD.sfx)) AUD.sfx = 0.7;
const saveAud = () => ls.set(K_AUD, JSON.stringify({ music: AUD.music, sfx: AUD.sfx }));
SET.music = Math.round(AUD.music * 100); SET.sfx = Math.round(AUD.sfx * 100);

// ---------- Pixel-Symbole ----------
const ICO = {
  new: ['...........', '..gg...gg..', '.gggg.gggg.', '.ggggggggg.', '..ggggggg..', '....ggg....', '.....c.....', '.....c.....', '....ccc....', '..ccccccc..', '...........'],
  cont: ['...........', '..cc.......', '..cccc.....', '..cccccc...', '..cccccccc.', '..ccccccccc', '..cccccccc.', '..cccccc...', '..cccc.....', '..cc.......', '...........'],
  gear: ['....ccc....', '.c..ccc..c.', '.ccccccccc.', '..ccc.ccc..', 'ccc.....ccc', 'ccc.....ccc', 'ccc.....ccc', '..ccc.ccc..', '.ccccccccc.', '.c..ccc..c.', '....ccc....'],
  heart: ['...........', '.ppp...ppp.', 'ppppp.ppppp', 'ppppppppppp', 'ppppppppppp', '.ppppppppp.', '..ppppppp..', '...ppppp...', '....ppp....', '.....p.....', '...........'],
  note: ['.....cccc..', '.....c..cc.', '.....c...c.', '.....c.....', '.....c.....', '.....c.....', '..cccc.....', '.ccccc.....', '.cccc......', '..cc.......', '...........'],
  spk: ['.....c.....', '....cc..c..', '...ccc...c.', 'ccccc..c.c.', 'ccccc...c.c', 'ccccc...c.c', 'ccccc..c.c.', '...ccc...c.', '....cc..c..', '.....c.....', '...........'],
  fs: ['cccc...cccc', 'cccc...cccc', 'cc.......cc', 'cc.......cc', '...........', '...........', '...........', 'cc.......cc', 'cc.......cc', 'cccc...cccc', 'cccc...cccc'],
  fsx: ['..cc...cc..', '..cc...cc..', 'cccc...cccc', 'cccc...cccc', '...........', '...........', '...........', 'cccc...cccc', 'cccc...cccc', '..cc...cc..', '..cc...cc..'],
  lock: ['...ccccc...', '..cc...cc..', '..c.....c..', '..c.....c..', '.ccccccccc.', '.ccccccccc.', '.cccc.cccc.', '.cccc.cccc.', '.ccccccccc.', '.ccccccccc.', '...........'],
  x: ['...........', '.cc.....cc.', '.ccc...ccc.', '..ccc.ccc..', '...ccccc...', '....ccc....', '...ccccc...', '..ccc.ccc..', '.ccc...ccc.', '.cc.....cc.', '...........'],
};
const icoURL = {};
function ico(name, dark) { const k = name + (dark ? 'd' : ''); if (!icoURL[k]) icoURL[k] = MH.u.bitmap(ICO[name], dark ? { c: '#2a1708', g: '#2f6a2a', p: '#a02a4a' } : { c: '#f6e7c4', g: '#9ad06a', p: '#ff7aa8' }).toDataURL(); return icoURL[k]; }
function paintIcons(root) { (root || document).querySelectorAll('i[data-ico]').forEach(i => { i.style.backgroundImage = 'url(' + ico(i.dataset.ico, !!i.closest('.pri,.lockbox')) + ')'; }); }

// ---------- Ton: alles über Web Audio (iOS: HTMLMediaElement.volume ist dort schreibgeschützt, Fades gehen nur über GainNode) ----------
const WA = { ctx: null, buf: {}, loading: {}, master: null, mus: null, sfx: null, tracks: {},
  init() { if (this.ctx) return this.ctx; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} try { this.ctx = new C(); } catch (e) { return null; }
    const c = this.ctx; this.master = c.createGain(); this.master.connect(c.destination); this.mus = c.createGain(); this.mus.connect(this.master); this.sfx = c.createGain(); this.sfx.connect(this.master); this.mus.gain.value = AUD.music; this.sfx.gain.value = AUD.sfx; return c; },
  unlock() { const c = this.init(); if (!c) return; try { c.resume(); const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) { /* egal */ } },
  load(n) { if (this.buf[n]) return Promise.resolve(this.buf[n]); if (this.loading[n]) return this.loading[n]; const c = this.init(); if (!c) return Promise.resolve(null);
    return this.loading[n] = fetch('audio/' + n + '.mp3').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => c.decodeAudioData(a, ok, no))).then(b => (this.buf[n] = b)).catch(() => null); },
  // Spur (Musik oder Schleife): eine Quelle + eigener GainNode, Fades per linearRampToValueAtTime
  track(id, name, bus, loop) { let T = this.tracks[id]; if (T && T.name === name) return T; if (T) this.kill(id); const c = this.init(); if (!c) return null; const g = c.createGain(); g.gain.value = 0; g.connect(bus === 'sfx' ? this.sfx : this.mus);
    T = this.tracks[id] = { name, g, src: null, want: 0, ready: false }; this.load(name).then(b => { if (this.tracks[id] !== T || !b) return; const s = c.createBufferSource(); s.buffer = b; s.loop = loop !== false; s.connect(g); s.start(0); T.src = s; T.ready = true; if (loop === false) s.onended = () => { if (this.tracks[id] === T) this.kill(id); }; }); return T; },
  fade(id, to, sec) { const T = this.tracks[id], c = this.ctx; if (!T || !c) return; const g = T.g.gain, now = c.currentTime; T.want = to; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(Math.max(0, to), now + Math.max(0.02, sec || 0)); },
  stop(id, sec) { const T = this.tracks[id]; if (!T) return; this.fade(id, 0, sec == null ? 1 : sec); const c = this.ctx; setTimeout(() => { if (this.tracks[id] === T && T.want === 0) this.kill(id); }, ((sec == null ? 1 : sec) + 0.1) * 1000); },
  kill(id) { const T = this.tracks[id]; if (!T) return; try { T.src && T.src.stop(); } catch (e) { /* egal */ } try { T.g.disconnect(); } catch (e) { /* egal */ } delete this.tracks[id]; },
  shot(name, vol, delay, filt) { const c = this.ctx; if (!c || c.state !== 'running') return; this.load(name).then(b => { if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = vol == null ? 1 : vol; let n = s; if (filt) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; s.connect(f); n = f; } n.connect(g); g.connect(this.sfx); s.start(c.currentTime + (delay || 0)); }); },
  levels() { if (!this.ctx) return; const t = this.ctx.currentTime; this.mus.gain.setTargetAtTime(AUD.music, t, 0.05); this.sfx.gain.setTargetAtTime(AUD.sfx, t, 0.05); },
  // Messung für Tests: welche Spuren sind gerade hörbar (Ziel-Lautstärke > 0.02)
  get audible() { const o = {}; for (const k in this.tracks) { const T = this.tracks[k]; if (T.ready && T.g.gain.value > 0.02) o[k] = T.name + ':' + T.g.gain.value.toFixed(2); } return o; },
};
MH.wa = WA;
function blip(kind) { if (!AUD.sfx || document.hidden || !AUDIO.unlocked) return; WA.shot('sfx_klick', kind === 'tick' ? 0.35 : 0.6); }
const AUDIO = {
  unlocked: false, factor: 1, want: true, // want: Titelmusik soll laufen (Menü)
  start(sec) { if (!this.unlocked || !this.want || document.hidden) return; WA.track('titel', 'musik_titel', 'mus'); WA.fade('titel', this.factor, sec == null ? 3 : sec); },
  level(factor, sec) { this.factor = factor; if (this.unlocked && this.want) { if (factor <= 0.01) WA.stop('titel', sec || 1); else this.start(sec || 1); } },
  stop(sec) { this.want = false; WA.stop('titel', sec == null ? 2 : sec); },
  resume(sec) { this.want = true; this.factor = 1; this.start(sec == null ? 3 : sec); },
  setMusic() { WA.levels(); },
};
MH.audio = AUDIO;
// Intro-Musik + Szenen-Ton (Bus-Motor, Wind, Bremse, Tür, Brief): Titelmusik ist im Intro ganz aus
const INTRO_MUS = {
  start() { if (!AUDIO.unlocked || document.hidden) return; WA.track('intro', 'musik_intro', 'mus'); WA.fade('intro', 0.75, 1.5); },
  stop(sec) { WA.stop('intro', sec || 1.2); INTRO_MUS.scene(null, sec); },
  scene(sc, sec) { const f = sec || 1.2;
    if (sc === 'bus') { WA.track('motor', 'sfx_bus_motor', 'sfx'); WA.fade('motor', 0.32, 1.5); WA.track('wind', 'amb_wind', 'sfx'); WA.fade('wind', 0.28, 2); }
    else if (sc === 'valley') { WA.track('motor', 'sfx_bus_motor', 'sfx'); WA.fade('motor', 0.14, 2); WA.track('wind', 'amb_wind', 'sfx'); WA.fade('wind', 0.38, 2); }
    else if (sc === 'arrive') { WA.stop('motor', 1.4); WA.track('wind', 'amb_wind', 'sfx'); WA.fade('wind', 0.18, 2); WA.shot('sfx_bus_bremse', 0.7, 0.3); WA.shot('sfx_bus_tuer', 0.7, 1.5); WA.shot('sfx_schritte', 0.55, 2.4); }
    else { WA.stop('motor', f); WA.stop('wind', f); } } };
// Alle Töne/Musik schon im Menü vorladen (Browser-Zwischenspeicher), damit im Spiel sofort Musik läuft
let preStarted = false;
function preloadAudio() { if (preStarted) return; preStarted = true;
  const first = ['musik_intro', 'musik_morgen', 'musik_tag_a', 'jingle_bus', 'sfx_bus_motor', 'sfx_bus_bremse', 'sfx_bus_tuer', 'sfx_schritte', 'sfx_klick', 'sfx_bauen', 'jingle_aufgabe', 'amb_wind', 'amb_voegel'];
  fetch('audio/index.json').then(r => r.ok ? r.json() : []).catch(() => []).then(list => {
    const all = first.concat((list || []).filter(n => !first.includes(n))); let i = 0;
    const next = () => { if (i >= all.length) return; const n = all[i++]; fetch('audio/' + n + '.mp3', { cache: 'force-cache' }).catch(() => {}).finally(next); };
    next(); next(); next();
  });
}
setTimeout(preloadAudio, 1500);
function unlockAudio() { preloadAudio(); WA.unlock(); if (AUDIO.unlocked) return; AUDIO.unlocked = true; for (const ev of ['pointerdown', 'keydown', 'touchend']) window.removeEventListener(ev, unlockAudio, true); AUDIO.start(3); }
for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, unlockAudio, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (WA.ctx) WA.ctx.suspend(); }
  else if (WA.ctx && AUDIO.unlocked) WA.ctx.resume();
});

// ---------- Hinweis ----------
let toastT = 0;
function toast(msg, ms) { const el = $('toast'); el.textContent = msg; el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, ms || 3800); }

// ---------- Vollbild ----------
const de = document.documentElement;
const FS = {
  can: !!(de.requestFullscreen || de.webkitRequestFullscreen) && (document.fullscreenEnabled !== false) && (document.webkitFullscreenEnabled !== false),
  standalone: !!(navigator.standalone || (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches))),
  on() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
  want() { return ls.get(K_FS) === '1'; },
  async enter() {
    if (!FS.can) return false;
    try { const fn = de.requestFullscreen || de.webkitRequestFullscreen, p = fn.call(de, { navigationUI: 'hide' }); if (p && p.then) await p; } catch (e) { return false; }
    try { if (window.innerWidth > window.innerHeight && matchMedia('(pointer: coarse)').matches && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { /* nicht überall erlaubt */ }
    return true;
  },
  async exit() { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* egal */ } try { const fn = document.exitFullscreen || document.webkitExitFullscreen; if (fn && FS.on()) { const p = fn.call(document); if (p && p.then) await p; } } catch (e) { /* egal */ } },
  async toggle() {
    if (!FS.can) { document.documentElement.classList.add('pseudofs'); scrollTo(0, 1); open('pApp'); FS.paint(); return; }   // iPhone: kein Element-Vollbild – Anleitung „Zum Home-Bildschirm“ + Pseudo-Vollbild
    if (FS.on()) { ls.set(K_FS, '0'); await FS.exit(); } else { ls.set(K_FS, '1'); const ok = await FS.enter(); if (!ok) { $('fsHint').hidden = false; toast(T('fsHint'), 6500); } }
    FS.paint();
  },
  paint() { const on = FS.on(), b = $('bFs'), t = $('tFs'); b.innerHTML = '<i data-ico="' + (on ? 'fsx' : 'fs') + '"></i>'; b.title = T(on ? 'fsExit' : 'fsEnter'); b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', on); b.hidden = FS.standalone; t.textContent = T(on ? 'on' : 'off'); t.classList.toggle('on', on); t.setAttribute('aria-checked', on); paintIcons(b); },
};
MH.FS = FS; MH.T = T; MH.TX = TX;

// ---------- Sprache anwenden ----------
function applyLang() {
  de.lang = LANG; document.querySelectorAll('[data-i]').forEach(el => { el.textContent = T(el.dataset.i); });
  $('bLang').textContent = T('langName'); $('bLang').setAttribute('aria-label', T('language')); $('loadTxt').textContent = T('loading');
  document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === LANG));
  document.querySelectorAll('[data-close]').forEach(b => b.setAttribute('aria-label', 'Close'));
  $('tBig').textContent = T(SET.big ? 'on' : 'off'); FS.paint(); if (intro.on) intro.text(true); placeSub(); document.title = 'Fogwick – ' + T('sub');
}
function setLang(l, keep) { LANG = l; if (keep !== false) { ls.set(K_LANG, l); ls.set('monsterspa_lang', l); } applyLang(); }
// Titelbild: Musik / Geräusche direkt an-aus (gespeichert in fogwick_audio, gilt auch im Spiel)
function paintTog() { for (const [id, k] of [['bMus', 'music'], ['bSnd', 'sfx']]) { const b = $(id), on = AUD[k] > 0; b.classList.toggle('off', !on); b.setAttribute('aria-checked', on); const lb = T(k === 'music' ? 'music' : 'sound') + ': ' + T(on ? 'on' : 'off'); b.title = lb; b.setAttribute('aria-label', lb); const tl = b.querySelector('.tl'); if (tl) tl.textContent = (k === 'music' ? T('music') : (document.documentElement.lang === 'en' ? 'Sounds' : 'Geräusche')) + ' ' + (on ? '✓' : '✗'); } }
function togAud(k) { const pk = k + 'Prev'; if (AUD[k] > 0) { SET[pk] = AUD[k]; AUD[k] = 0; } else AUD[k] = SET[pk] || (k === 'music' ? 0.5 : 0.7); SET[k] = Math.round(AUD[k] * 100); saveAud(); applySet(); AUDIO.setMusic(); paintTog(); if (k === 'sfx') blip(); }
function applySet() { try { paintTog(); } catch (e) { /* noch nicht bereit */ }
  de.classList.toggle('big', !!SET.big); $('tBig').classList.toggle('on', !!SET.big); $('tBig').setAttribute('aria-checked', !!SET.big); $('tBig').textContent = T(SET.big ? 'on' : 'off');
  for (const [id, k, o] of [['rMusic', 'music', 'oMusic'], ['rSfx', 'sfx', 'oSfx']]) { $(id).value = SET[k]; $(id).style.setProperty('--v', SET[k] + '%'); $(o).textContent = SET[k]; }
}

// ---------- Fenster ----------
let openP = null, lastFocus = null;
function open(id) { close(true); openT = performance.now(); openP = $(id); lastFocus = document.activeElement; $('shade').hidden = false; openP.hidden = false; $('menu').inert = true; const f = openP.querySelector('.mode:not(.locked), .seg button.on, .x'); if (f) f.focus({ preventScroll: true }); }
let openT = 0;
function close(silent) { if (!openP) return; if (!silent && performance.now() - openT < 350) return; openP.hidden = true; $('shade').hidden = true; openP = null; $('menu').inert = false; if (!silent) { blip('back'); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); } }

// ---------- Schleier ----------
const veil = { el: $('veil'), show(flash) { this.el.classList.toggle('flash', !!flash); this.el.classList.remove('off'); }, hide() { this.el.classList.add('off'); } };
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- Intro ----------
const intro = { on: false, i: 0, n: 0, typing: false, timer: 0,
  steps: [{ sc: 'letter', key: 'letter', letter: true }, { sc: 'bus', key: 'i2' }, { sc: 'valley', key: 'i3' }, { sc: 'arrive', key: 'i4', who: true }],
  async start() { this.on = true; AUDIO.level(0, 1.2); INTRO_MUS.start(); $('menu').hidden = true; $('ver').hidden = true; $('sub').hidden = true; $('hud').classList.add('inintro'); $('intro').hidden = false; $('iDots').innerHTML = this.steps.map(() => '<i></i>').join(''); await this.show(0); },
  async show(i) {
    this.i = i; const st = this.steps[i], sc = MH.intro[st.sc]; INTRO_MUS.scene(st.sc);
    veil.show(true); await wait(q.has('fast') ? 0 : 420);
    if (this.cur && this.cur.leave) this.cur.leave();
    sc.build(S.W, S.H); this.cur = sc; S.scene = sc;
    this.sealed = !!st.letter; $('iSeal').hidden = !st.letter; $('iSeal').classList.remove('open'); $('iLetter').hidden = true; $('iBox').hidden = !!st.letter; $('iWho').hidden = !st.who;
    [...$('iDots').children].forEach((d, k) => d.classList.toggle('on', k === i));
    $('bNext').textContent = T(i === this.steps.length - 1 ? 'go' : 'next');
    this.text(false); veil.hide();
  },
  text(full) {
    if (this.sealed) return;
    const st = this.steps[this.i], el = st.letter ? $('iLetterText') : $('iText'), s = T(st.key); clearInterval(this.timer); $('iLetter').querySelector('.sig').classList.toggle('on', !!full);
    $('bNext').textContent = T(this.i === this.steps.length - 1 ? 'go' : 'next');
    if (full || MH.reduceMotion) { el.textContent = s; this.typing = false; $('iLetter').querySelector('.sig').classList.add('on'); return; }
    this.n = 0; this.typing = true; el.textContent = ''; let k = 0;
    this.timer = setInterval(() => { this.n = Math.min(s.length, this.n + (st.letter ? 3 : 2)); el.textContent = s.slice(0, this.n); if (st.letter) $('iLetter').scrollTop = 1e5; if (!(k++ % 3)) blip('tick'); if (this.n >= s.length) { clearInterval(this.timer); this.typing = false; $('iLetter').querySelector('.sig').classList.add('on'); } }, 30);
  },
  openSeal() { if (!this.sealed) return; this.sealed = false; blip('go'); WA.shot('sfx_brief', 0.8); $('iSeal').classList.add('open'); setTimeout(() => { $('iSeal').hidden = true; $('iLetter').hidden = false; this.text(false); }, 480); },
  next() { if (!this.on) return; if (this.sealed) { this.openSeal(); return; } if (this.typing) { this.text(true); return; } blip(); if (this.i < this.steps.length - 1) this.show(this.i + 1); else go(true); },
  async stop() { this.on = false; INTRO_MUS.stop(); AUDIO.level(1, 1.5); clearInterval(this.timer); veil.show(true); await wait(300); if (this.cur && this.cur.leave) this.cur.leave(); this.cur = null; S.scene = MH.title; $('intro').hidden = true; $('menu').hidden = false; $('ver').hidden = false; $('sub').hidden = false; $('hud').classList.remove('inintro'); veil.hide(); },
};
MH.introCtl = intro;

// ---------- Ins Spiel ----------
async function go(fresh, mode) {
  blip('go'); AUDIO.stop(2); INTRO_MUS.stop(1.5); const url = GAME + (fresh ? '?new=1&mode=' + (mode || 'story') : ''); MH.goUrl = url;
  veil.show(true); await wait(q.has('fast') ? 0 : 450);
  if (q.has('nogo')) return;
  if (true) { // Spiel immer im Rahmen laden: Ton bleibt freigeschaltet, Vollbild bleibt erhalten, Dateien sind schon vorgeladen
    const f = $('game'); f.src = url; f.hidden = false; S.paused = true; $('intro').hidden = true; $('menu').hidden = true; $('sub').hidden = true; $('hud').hidden = true; f.addEventListener('load', () => { veil.hide(); try { f.contentWindow.focus(); } catch (e) { /* egal */ } }, { once: true });
  } else location.href = url;
}

// Rückkehr aus dem Spiel (Vollbild-Rahmen): Spiel schließen, Menü wieder zeigen
window.addEventListener('message', async e => {
  if (!e.data || e.data.fogwick !== 'mainmenu') return; const f = $('game'); if (f.hidden) return;
  veil.show(true); await wait(300); f.hidden = true; f.removeAttribute('src'); f.src = 'about:blank'; S.paused = false;
  $('menu').hidden = false; $('ver').hidden = false; $('sub').hidden = false; $('hud').hidden = false; refreshSave(); veil.hide(); AUDIO.resume(3);
});

// ---------- Start ----------
function refreshSave() { const has = SAVES.some(k => !!ls.get(k)) || q.has('save'); $('bCont').hidden = !has; $('saveWarn').hidden = !has; $('bNew').classList.toggle('pri', !has); paintIcons($('menu')); }
function portrait(id, mood) { try { const c = PEOPLEART.portrait(PEOPLEART.preset('rosi'), mood || 'happy', 48), g = $(id).getContext('2d'); g.clearRect(0, 0, 48, 48); g.drawImage(c, 0, 0); } catch (e) { /* ohne Bild */ } }
async function buildAll() {
  S.apply(); const L = { W: S.W, H: S.H, portrait: S.H > S.W * 1.1 }; L.hy = Math.round(S.H * (L.portrait ? 0.345 : 0.45));
  MH.logo.build(MH.logo.size(L));
  await MH.title.build(S.W, S.H, p => { $('loadBar').style.width = Math.round(p * 100) + '%'; });
  if (intro.on && intro.cur) intro.cur.build(S.W, S.H);
  placeSub();
}
function placeSub() {
  const LG = MH.logo, el = $('sub'); if (!LG.sub || !MH.title.L) return; const p = LG.place(S.W, S.H, MH.title.L), k = S.scale, w = LG.sub.w * k, h = LG.sub.h * k;
  el.style.left = (p.x + LG.sub.x) * k + 'px'; el.style.top = (p.y + LG.sub.y) * k + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px';
  let fs = Math.max(11, Math.floor(h * 0.9)); el.style.fontSize = fs + 'px'; while (fs > 10 && el.scrollWidth > w + 1) { fs--; el.style.fontSize = fs + 'px'; }
}
async function boot() {
  MH.reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (q.get('phase')) MH.forcePhase = MH.title.force = q.get('phase');
  paintIcons(); applySet(); applyLang(); refreshSave();
  S.init($('stage'));
  S.onResize = async () => { veil.show(false); await wait(30); await buildAll(); veil.hide(); };
  await wait(30); await buildAll();
  portrait('cRosie', 'happy'); portrait('cSig', 'happy'); portrait('cWho', 'happy');
  S.scene = MH.title; $('menu').hidden = false; $('ver').hidden = false; $('sub').hidden = false; placeSub(); veil.hide();
  // Vollbild wieder anbieten: Browser erlauben es nur nach einem Tipp
  if (FS.want() && FS.can && !FS.on() && !FS.standalone) { toast(T('fsBack'), 5000); const again = () => { window.removeEventListener('pointerup', again, true); window.removeEventListener('keyup', again, true); if (FS.want() && !FS.on()) FS.enter().then(FS.paint); $('toast').hidden = true; }; window.addEventListener('pointerup', again, true); window.addEventListener('keyup', again, true); }
  const sc = q.get('screen'); if (sc === 'mode') open('pMode'); else if (sc === 'settings') open('pSet'); else if (sc === 'credits') open('pCred'); else if (sc && sc.startsWith('intro')) { await intro.start(); const n = +sc.slice(5) - 1; if (n > 0) await intro.show(n); if (q.has('full')) intro.text(true); }
  MH.booted = true;
}

// ---------- Bedienung ----------
const on = (id, fn) => $(id).addEventListener('click', fn);
// Fehlstart-Schutz: nach dem Öffnen der Modus-Wahl gilt „Story“ erst nach einer kurzen Pause, und die Menü-Knöpfe reagieren erst, wenn das Menü kurz zu sehen war
let modeT = 0; const bootT = performance.now(), calm = () => performance.now() - bootT > 900;
on('bNew', () => { if (!calm()) return; blip(); refreshSave(); nameCard(); });
let anSel = 'hallo';
function nameCard() { open('pName'); const i = $('iName'); i.value = ''; i.placeholder = LANG === 'en' ? 'Your name' : 'Dein Name'; for (const b of $('segAn').children) { b.textContent = T('an' + b.dataset.an[0].toUpperCase() + b.dataset.an.slice(1)); b.classList.toggle('on', b.dataset.an === anSel); } $('bNameOk').disabled = true; }
$('iName').addEventListener('input', () => { $('bNameOk').disabled = !$('iName').value.trim(); });
$('iName').addEventListener('focus', () => document.body.classList.add('kbd')); $('iName').addEventListener('blur', () => setTimeout(() => document.body.classList.remove('kbd'), 150));
$('iName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('bNameOk').click(); } });
for (const b of $('segAn').children) b.addEventListener('click', () => { blip(); anSel = b.dataset.an; for (const x of $('segAn').children) x.classList.toggle('on', x === b); });
on('bNameOk', () => { const n = $('iName').value.trim().slice(0, 16); if (!n) { $('iName').focus(); return; } ls.set(K_PL, JSON.stringify({ name: n, anrede: anSel })); $('iName').blur(); blip('go'); modeT = performance.now(); open('pMode'); });
on('bCont', () => { if (calm()) go(false); });
on('bSet', () => { blip(); open('pSet'); });
on('bMus', () => togAud('music')); on('bSnd', () => togAud('sfx'));
on('bCred', () => { blip(); open('pCred'); });
on('bLang', () => { blip(); setLang(LANG === 'de' ? 'en' : 'de'); });
on('bFs', () => { blip(); FS.toggle(); });
on('tFs', () => { blip(); FS.toggle(); });
on('mStory', () => { if (performance.now() - modeT < 700) return; blip('go'); close(true); intro.start(); });
on('mEndless', () => { if (performance.now() - modeT < 700) return; close(true); go(true, 'free'); });
on('iSeal', e => { e.stopPropagation(); intro.openSeal(); });
on('tBig', () => { blip(); SET.big = !SET.big; saveSet(); applySet(); });
on('bNext', e => { e.stopPropagation(); intro.next(); });
on('bSkip', e => { e.stopPropagation(); go(true); });
on('shade', () => close());
$('intro').addEventListener('click', e => { if (e.target.closest('button,a')) return; intro.next(); });
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => close()));
document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => { blip(); setLang(b.dataset.lang); }));
for (const [id, k] of [['rMusic', 'music'], ['rSfx', 'sfx']]) $(id).addEventListener('input', e => { SET[k] = +e.target.value; AUD[k] = SET[k] / 100; saveAud(); applySet(); if (k === 'sfx') blip('tick'); else AUDIO.setMusic(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (openP) close(); else if (intro.on) intro.stop(); }
  else if ((e.key === 'Enter' || e.key === ' ') && intro.on && !e.target.closest('button')) { e.preventDefault(); intro.next(); }
  else if (e.key === 'f' && !e.ctrlKey && !e.metaKey && !intro.on) FS.toggle();
});
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => FS.paint());
window.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') MH.title.ptr = (e.clientX / window.innerWidth) * 2 - 1; }, { passive: true });
window.addEventListener('deviceorientation', e => { if (e.gamma != null) MH.title.ptr = Math.max(-1, Math.min(1, e.gamma / 25)); }, { passive: true });
window.addEventListener('pageshow', e => { if (e.persisted) { veil.hide(); refreshSave(); AUDIO.resume(3); } });
document.addEventListener('contextmenu', e => { if (!e.target.closest('a,.letter')) e.preventDefault(); });
boot();
})();
