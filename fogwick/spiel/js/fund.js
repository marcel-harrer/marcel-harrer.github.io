// fund.js – Fundstücke: kleine versteckte Geschichten in der Stadt
// Nichts liegt sichtbar herum (Startbild hat keine Fundstücke). Funde entstehen durch Handlungen:
//   baum   – beim Fällen/Roden des n-ten Baums in einem Gebiet
//   ausbau – beim n-ten Ausbau eines Gebäudes im Gebiet
//   kauf   – beim Kauf des Gebiets (der Nebel gibt etwas frei)
//   wilma  – Wilma (Geist) führt in einer ihrer seltenen Nächte dorthin
//   gluehwurm – nachts schwirrt ein heller Glühwürmchen-Schwarm; antippen
// Speicher: S.flags.fund = { id: Tag }. API: window.FUND = { LIST, TOTAL, found(), open(), reveal(id, x, y), tapAt(X, Y), cut(o), … }
(() => {
  const TOTAL = 30;   // geplante Zahl (6 Gebiete × 5); weitere Texte folgen
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const nm = s => String(s).split('{name}').join(((window.player && player()) || {}).name || (L() === 'en' ? 'Mayor' : 'Bürgermeister'));
  // gebiet: 'tal' = altes Tal (Start, nur durch Ausbau/Bäume am Rand), sonst GEBIET-id
  const LIST = [
    { id: 'fahrrad', gebiet: 'wiese', how: 'baum', n: 2, ico: 'rad', reward: { gold: 150, fame: 3 },
      de: ['Kinderfahrrad mit Namensschild', 'Zwischen den Wurzeln steckt ein rostiges Kinderrad. Auf dem Blechschild steht „Arthur, 7 Jahre“. Wer war Arthur, {name}?'],
      en: ['Child’s bike with a name tag', 'A rusty child’s bike is stuck between the roots. The tin tag reads “Arthur, age 7”. Who was Arthur, {name}?'] },
    { id: 'zeitkapsel', gebiet: 'tal', how: 'ausbau', n: 1, ico: 'dose', reward: { gold: 300, fame: 4 },
      de: ['Zeitkapsel von 1955', 'Beim Ausbau stoßen die Arbeiter auf eine Blechdose: Zeitungsausschnitte vom Grand Hotel und ein Zettel – „Wer das findet, soll gut auf Fogwick aufpassen.“'],
      en: ['Time capsule from 1955', 'During the work the builders hit a tin box: clippings about the Grand Hotel and a note – “Whoever finds this, take good care of Fogwick.”'] },
    { id: 'flaschenpost', gebiet: 'see', how: 'kauf', ico: 'flasche', reward: { gold: 200, herz: 3 },
      de: ['Flaschenpost am See', 'Als sich der Nebel hebt, treibt eine Flasche ans Ufer. Darin: „Ich warte am Bahnsteig. Komm bald. – W.“'],
      en: ['Message in a bottle', 'As the fog lifts, a bottle drifts ashore. Inside: “I’m waiting on the platform. Come soon. – W.”'] },
    { id: 'tagebuch', gebiet: '*', how: 'wilma', ico: 'buch', reward: { fame: 6, herz: 4 },
      de: ['Tagebuchseite von Arthur', 'Wilma schwebt davon und lässt eine vergilbte Seite zurück: „Morgen nehme ich den letzten Zug. Wilma soll nicht umsonst warten.“'],
      en: ['A page from Arthur’s diary', 'Wilma drifts away, leaving a yellowed page: “Tomorrow I’ll take the last train. Wilma shall not wait in vain.”'] },
    { id: 'liebesbrief', gebiet: 'tal', how: 'ausbau', n: 3, ico: 'brief', reward: { fame: 8, herz: 3 }, rosie: 1,
      de: ['Liebesbrief im Keller', 'Hinter einem losen Ziegel liegt ein Brief: „Liebe Rosie, ich habe dich beim Tanzfest gesehen …“ Den solltest du Rosie bringen, {name}.'],
      en: ['Love letter in the cellar', 'Behind a loose brick lies a letter: “Dear Rosie, I saw you at the dance …” You should bring it to Rosie, {name}.'] },
    { id: 'laterne', gebiet: 'wald', how: 'baum', n: 3, ico: 'laterne', reward: { gold: 200, fame: 3 },
      de: ['Alte Bahnsteig-Laterne', 'Unter Moos und Nadeln: eine verbeulte Laterne mit der Aufschrift „Fogwick Hbf.“ Hier fuhr also einmal ein Zug …'],
      en: ['Old platform lamp', 'Under moss and needles: a dented lamp marked “Fogwick Stn.” So a train once came through here …'] },
    { id: 'gluehglas', gebiet: 'wiese', how: 'gluehwurm', ico: 'glas', reward: { gold: 100, herz: 2 },
      de: ['Glühwürmchen-Glas', 'Mitten im Schwarm liegt ein Einmachglas mit Löchern im Deckel. Jemand hat hier früher Sommernächte eingefangen.'],
      en: ['Firefly jar', 'In the middle of the swarm lies a jar with holes in the lid. Someone used to catch summer nights here.'] },
    { id: 'schillinge', gebiet: 'ost', how: 'baum', n: 1, ico: 'muenzen', reward: { gold: 500 },
      de: ['Dose mit alten Schillingen', 'Beim Roden klappert es: eine Keksdose voller alter Münzen. Ein kleines Startgeld für neue Pläne, {name}!'],
      en: ['Tin of old coins', 'Something rattles while clearing: a biscuit tin full of old coins. A little seed money for new plans, {name}!'] },
  ];
  const BY = {}; for (const f of LIST) BY[f.id] = f;
  const S = () => window.G && G.S, F = () => { const s = S(); if (!s) return {}; s.flags.fund = s.flags.fund || {}; return s.flags.fund; };
  const has = id => !!F()[id];
  const areaOf = (x, y) => { if (x < 44 && y < 30) return 'tal'; const a = window.GEBIET && GEBIET.areaAt(x, y); return a ? a.id : null; };
  const owns = g => g === 'tal' || g === '*' || (window.GEBIET && GEBIET.has(g));
  const W = { trail: [], spark: null, glow: null };   // für render.js

  // ---------- Fund-Moment: Glitzer + Ton + Karte ----------
  function reveal(id, x, y) {
    const f = BY[id]; if (!f || has(id)) return false; const s = S(); if (!s) return false;
    F()[id] = s.day + 1;
    const r = f.reward || {};
    if (r.gold) s.gold += r.gold; if (r.fame) try { G.debug.fame(r.fame, 'fund'); } catch (e) { /* egal */ } if (r.herz) try { G.addHerz(r.herz); } catch (e) { /* egal */ }
    if (x != null) { W.spark = { x, y, t: 0 }; try { for (let i = 0; i < 24; i++) SIM.addP('spark', x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 12, { z: 2 + Math.random() * 14, vx: (Math.random() - 0.5) * 14, vz: 14 + Math.random() * 22, life: 1.2 + Math.random(), col: i % 3 ? '#ffe9a0' : '#ffffff' }); } catch (e) { /* egal */ } }
    try { window.SND && SND.play('aufgabe'); } catch (e) { /* egal */ }
    setTimeout(() => card(f), x != null ? 700 : 100);
    try { G.emit && G.emit('event', { type: 'fund', id }); } catch (e) { /* egal */ }
    return true;
  }
  const TX = {
    de: { found: 'Fundstück!', ok: 'Schön!', all: 'Alle Fundstücke', title: 'Fundstücke', unknown: '???', hint: 'Noch nicht gefunden', close: 'Schließen', gold: '{g} G', fame: '+{f} Ansehen', herz: '+{h} Herz' },
    en: { found: 'Found something!', ok: 'Nice!', all: 'All finds', title: 'Finds', unknown: '???', hint: 'Not found yet', close: 'Close', gold: '{g} G', fame: '+{f} renown', herz: '+{h} heart' },
  };
  const tx = (k, o) => { let s = TX[L()][k]; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  // Pixel-Symbole (16×16 + automatische dunkle Umrandung, Palette wie die übrigen Spiel-Symbole)
  const IPAL = {"w": "#fff6dc", "y": "#ffd23c", "Y": "#c9872a", "g": "#6fd08a", "G": "#2e8a44", "d": "#1d5a2e", "n": "#a8703f", "N": "#5e3c22", "s": "#f3e0ae", "S": "#d4b072", "r": "#e0303a", "R": "#8a1420", "b": "#7ab4dc", "B": "#2c58b0", "a": "#b8c0c8", "A": "#6a7480", "l": "#fffbd0", "c": "#cfeef4", "C": "#8cc4d2", "o": "#ff9a30", "e": "#4a3a2a", "p": "#ff9ab0"}, IMAP = {"flasche": ["......nn........", "......NN........", "......gG........", ".....GgdG.......", ".....GgdG.......", "....GggddG......", "...GgwgggdG.....", "...GgwssssdG....", "...GgwsSSsdG....", "...GgwssssdG....", "...GggsSSsdG....", "...GggssssdG....", "...GggggggdG....", "...GdgggggdG....", "....GGGGGGG.....", "................"], "buch": ["................", "...ssssssssss...", "...sNNNNNsNNs...", "...ssssssssss...", "...sNNsNNNNNs...", "...ssssssssss...", "...sNNNNsNNNs...", "...ssssssssss...", "...sNNNNNNsss...", "...ssssssssss...", "...sNNNsNNNNs...", "...ssssssssSs...", "...sNNNNNsSSs...", "...ssssssSSs....", "...sssssSSs.....", "................"], "glas": ["................", "....AAAAAAAA....", "....aaAaaAaa....", "....AAAAAAAA....", "...cccccccccc...", "...cCCCCCCCCc...", "...cCClCCCCCc...", "...cClylCCyCc...", "...cCClCClylc...", "...cCCCCCClCc...", "...cCyCCCCCCc...", "...clylCClCCc...", "...cClCClylCc...", "...cwCCCCClCc...", "...cccccccccc...", "................"], "muenzen": ["................", "....yYy..yYy....", "...yYYYyyYYYy...", "..yYyYyyyyYyYy..", "..BBBBBBBBBBBB..", "..BbbbbbbbbbbB..", "..BbrrrrrrrrbB..", "..BbrwwrrwwrbB..", "..BbrrrrrrrrbB..", "..BbbbbbbbbbbB..", "..BBBBBBBBBBBB..", "..BbbbbbbbbbbB..", "..BbbbbbbbbbbB..", "..BBBBBBBBBBBB..", "................", "................"], "rad": ["................", "..NNN......AA...", "....r.....A.....", "....rrrrrrrr....", "....r.r...rr....", "...r...r.r.r....", "..AAAA..r..AAAA.", ".A..r.A.rYA.r..A", ".A...rAYYYAr...A", ".A....AYAYA....A", ".A....A...A....A", "..AAAA.....AAAA.", "................", "................", "................", "................"], "dose": ["................", "....aaaaaaaa....", "...aAAAAAAAAa...", "...aaaaaaaaaa...", "...AaaaaaaaaA...", "...AaasssssaA...", "...AaasNNNsaA...", "...AaasssssaA...", "...AaasNNNsaA...", "...AaasssssaA...", "...AaaaaaaaaA...", "...AaYaaaaYaA...", "...AaaaaaaaaA...", "....AAAAAAAA....", "................", "................"], "brief": ["................", "................", "..wwwwwwwwwwww..", "..wSwwwwwwwwSw..", "..wwSwwwwwwSww..", "..wwwSwwwwSwww..", "..wwwwrrwrrwww..", "..wwwwrrrrrwww..", "..wwwwwrrrwwww..", "..wwwSwwrwwSww..", "..wwSwwwwwwSww..", "..wSwwwwwwwwSw..", "..wwwwwwwwwwww..", "................", "................", "................"], "laterne": ["......AAAA......", "......A..A......", ".....eeeeee.....", "....eeeeeeee....", ".....eyyyye.....", ".....elyyle.....", ".....eylllye....", ".....eylllye....", ".....eyllye.....", ".....eyyyye.....", "....eeeeeeee....", ".....eeeeee.....", "......e..e......", "................", "................", "................"], "frage": ["................", "..SSSSSSSSSSSS..", "..SssssssssssS..", "..SssssNNNsssS..", "..SsssNsssNssS..", "..SsssssssNssS..", "..SssssssNsssS..", "..SsssssNssssS..", "..SsssssNssssS..", "..SssssssssssS..", "..SsssssNssssS..", "..SssssssssssS..", "..SSSSSSSSSSSS..", "................", "................", "................"]}, icoC = {};
  function icoURL(k) {
    if (icoC[k]) return icoC[k]; const rows = IMAP[k] || IMAP.frage, W = 18, sc = 3, g = [];
    for (let y = 0; y < W; y++) { g.push([]); for (let x = 0; x < W; x++) g[y].push(rows[y - 1] && rows[y - 1][x - 1] && rows[y - 1][x - 1] !== '.' ? rows[y - 1][x - 1] : '.'); }
    const c = document.createElement('canvas'); c.width = c.height = W * sc; const x2 = c.getContext('2d');
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const ch = g[y][x]; let col = ch !== '.' ? IPAL[ch] : null; if (!col && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a] && g[y + b][x + a] !== '.')) col = '#3a2412'; if (col) { x2.fillStyle = col; x2.fillRect(x * sc, y * sc, sc, sc); } }
    try { icoC[k] = c.toDataURL(); } catch (e) { icoC[k] = ''; } return icoC[k];
  }
  const ICO = k => '<img class="fd-px" alt="" src="' + icoURL(k) + '">';
  function css() {
    if (document.getElementById('fd-css')) return; const st = document.createElement('style'); st.id = 'fd-css';
    st.textContent = '.fd-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,400px);max-height:92vh;overflow:auto;z-index:65;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #5a3010,0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:10px 14px 12px;color:var(--ink,#4a2a12);font-family:Jx,Px,ui-monospace,monospace;font-size:19px;line-height:1.1}'
      + '.fd-card h3{margin:0 0 2px;font-size:24px;font-weight:400;color:var(--brass-hi,#7a4a10)}.fd-card .fd-k{font-size:16px;opacity:.75}.fd-card p{margin:6px 0 8px}.fd-card .fd-ico{float:right;margin:0 0 4px 8px}.fd-card .fd-ico .fd-px{width:72px;height:72px}.fd-px{image-rendering:pixelated;display:block}.fd-it .fd-px{width:40px;height:40px}'
      + '.fd-card .fd-rw{color:#2c6a1c;margin-bottom:8px}.fd-card .fd-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}.fd-card button{min-height:42px;min-width:96px;font-family:inherit}'
      + '.fd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;margin:6px 0 8px}.fd-it{border:2px solid var(--wood,#8a5228);border-radius:8px;background:#fff6dc;min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;text-align:center;padding:2px;cursor:pointer}'
      + '.fd-it.no{background:#e9d6aa;color:#8a6a40;cursor:default}.fd-it b{font-weight:400}.fd-det{min-height:3.3em;font-size:17px}'
      + '@media (max-height:480px){.fd-grid{grid-template-columns:repeat(10,1fr)}.fd-it{min-height:48px}.fd-it .fd-px{width:30px;height:30px}}';
    document.head.appendChild(st);
  }
  function close() { document.querySelectorAll('.fd-card').forEach(e => e.remove()); }
  function rewardText(r) { const o = []; if (r.gold) o.push(tx('gold', { g: '+' + r.gold })); if (r.fame) o.push(tx('fame', { f: r.fame })); if (r.herz) o.push(tx('herz', { h: r.herz })); return o.join(' · '); }
  function card(f) {
    css(); close(); const [t, d] = f[L()], c = document.createElement('div'); c.className = 'fd-card'; c.id = 'fd-found';
    c.innerHTML = '<div class="fd-k">' + tx('found') + ' (' + found().length + '/' + TOTAL + ')</div><span class="fd-ico">' + ICO(f.ico) + '</span><h3>' + t + '</h3><p>' + nm(d) + '</p><div class="fd-rw">' + rewardText(f.reward || {}) + '</div>'
      + '<div class="fd-row"><button class="fd-all">' + tx('all') + '</button><button class="pri fd-ok">' + tx('ok') + '</button></div>';
    document.body.appendChild(c); c.querySelector('.fd-ok').onclick = close; c.querySelector('.fd-all').onclick = open;
    c.addEventListener('pointerdown', e => e.stopPropagation());
  }
  // Sammelseite „Fundstücke“ (x/30) – für das Notizbuch: FUND.open()
  function open() {
    css(); close(); const c = document.createElement('div'); c.className = 'fd-card'; c.id = 'fd-book';
    let html = '<h3>' + tx('title') + ' · ' + found().length + '/' + TOTAL + '</h3><div class="fd-grid">';
    for (let i = 0; i < TOTAL; i++) { const f = LIST[i]; if (f && has(f.id)) html += '<div class="fd-it" data-id="' + f.id + '"><b>' + ICO(f.ico) + '</b>' + f[L()][0] + '</div>'; else html += '<div class="fd-it no"><b>' + ICO('frage') + '</b>' + tx('unknown') + '</div>'; }
    html += '</div><div class="fd-det">' + tx('hint') + '</div><div class="fd-row"><button class="pri fd-ok">' + tx('close') + '</button></div>';
    c.innerHTML = html; document.body.appendChild(c);
    c.querySelector('.fd-ok').onclick = close; c.addEventListener('pointerdown', e => e.stopPropagation());
    c.querySelectorAll('.fd-it[data-id]').forEach(el => { el.onclick = () => { const f = BY[el.dataset.id]; c.querySelector('.fd-det').textContent = nm(f[L()][1]); }; });
  }
  const found = () => LIST.filter(f => has(f.id));

  // ---------- Auslöser ----------
  function next(how, g) { return LIST.find(f => f.how === how && !has(f.id) && (f.gebiet === g || f.gebiet === '*') && owns(f.gebiet === '*' ? 'tal' : f.gebiet)); }
  function cut(o) {   // render.js meldet gefällte Bäume
    if (!o || !['pine', 'dead', 'bush', 'rock'].includes(o.kind)) return; const s = S(); if (!s) return; const g = areaOf(o.x, o.y); if (!g) return;
    if (g === 'tal' && SIM.RINGS && (o.x >= SIM.RINGS[0].x && o.y >= SIM.RINGS[0].y && o.x < SIM.RINGS[0].x + SIM.RINGS[0].w && o.y < SIM.RINGS[0].y + SIM.RINGS[0].h)) return;   // Startbild: nichts
    const cnt = s.flags.fundCut = s.flags.fundCut || {}; cnt[g] = (cnt[g] || 0) + 1;
    const f = LIST.find(f => f.how === 'baum' && f.gebiet === g && !has(f.id) && cnt[g] >= (f.n || 1)); if (f) reveal(f.id, o.x * 16 + 8, o.y * 16 + 8);
  }
  function onEvent(e) {
    const s = S(); if (!s || !e) return;
    if (e.type === 'upgraded' && e.b) { const g = areaOf(e.b.x, e.b.y); if (!g) return; const cnt = s.flags.fundUp = s.flags.fundUp || {}; cnt[g] = (cnt[g] || 0) + 1; const f = LIST.find(f => f.how === 'ausbau' && f.gebiet === g && !has(f.id) && cnt[g] >= (f.n || 1)); if (f) { const d = SIM.DB(e.b); reveal(f.id, (e.b.x + d.w / 2) * 16, (e.b.y + d.h / 2) * 16); } }
    if (e.type === 'gebiet' && e.id) { const f = LIST.find(f => f.how === 'kauf' && f.gebiet === e.id && !has(f.id)); if (f) { const a = GEBIET.AREAS.find(a => a.id === e.id); setTimeout(() => reveal(f.id, a ? (a.x0 + a.x1) / 2 * 16 : null, a ? (a.y0 + a.y1) / 2 * 16 : null), 3800); } }
  }
  // Glühwürmchen: nachts (21–3 Uhr) in einem gekauften Gebiet mit offenem Glühwürmchen-Fund, nicht jede Nacht
  function glowTick() {
    const s = S(); if (!s) { W.glow = null; return; } const h = s.time * 24, night = h >= 21 || h < 3;
    if (!night) { W.glow = null; return; }
    const f = LIST.find(f => f.how === 'gluehwurm' && !has(f.id) && owns(f.gebiet)); if (!f) { W.glow = null; return; }
    const key = s.day; if (W.glowDay !== key) { W.glowDay = key; W.glowOn = ((s.day * 7919 + 13) % 3) === 0 || !s.flags.fundGlowSeen; }
    if (!W.glowOn) { W.glow = null; return; }
    if (!W.glow || W.glow.id !== f.id) { const a = GEBIET.AREAS.find(a => a.id === f.gebiet); let spot = null; for (let k = 0; k < 60 && !spot; k++) { const x = a.x0 + 1 + ((k * 7) % Math.max(1, a.x1 - a.x0 - 1)), y = a.y0 + 1 + ((k * 5) % Math.max(1, a.y1 - a.y0 - 1)); if (SIM.unlocked(x, y) && !(SIM.occ[y * SIM.MW + x] > 0) && !SIM.isRoad(x, y)) spot = [x * 16 + 8, y * 16 + 8]; } if (spot) W.glow = { id: f.id, x: spot[0], y: spot[1] }; }
  }
  function tapAt(X, Y) {   // Weltkoordinaten (Boden) – true, wenn ein Glühwürmchen-Schwarm getroffen wurde
    const g = W.glow; if (!g) return false; if (Math.hypot(X - g.x, Y - g.y) > 22) return false;
    const s = S(); s.flags.fundGlowSeen = 1; W.glow = null; reveal(g.id, g.x, g.y); return true;
  }

  // ---------- Wilma: selten, meist nur ihre Melodie; antippen → sie führt zu einem Fund ----------
  let AC = null, src = null, gain = null, pan = null, el = null;
  function melody(on, x, y) {
    try {
      if (!on) { if (gain && AC) gain.gain.setTargetAtTime(0, AC.currentTime, 0.6); return; }
      if (!window.SND || !SND.started || SND.muted) { if (gain && AC) gain.gain.setTargetAtTime(0, AC.currentTime, 0.3); return; }
      if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); el = new Audio(); el.src = (SND.base || 'audio/') + 'musik_spuk.mp3'; el.loop = true; el.crossOrigin = 'anonymous'; src = AC.createMediaElementSource(el); gain = AC.createGain(); gain.gain.value = 0; pan = AC.createStereoPanner ? AC.createStereoPanner() : null; src.connect(gain); if (pan) { gain.connect(pan); pan.connect(AC.destination); } else gain.connect(AC.destination); }
      if (AC.state === 'suspended') AC.resume(); if (el.paused) el.play().catch(() => { });
      // Lautstärke: lauter, je näher die Bildmitte an ihr ist und je weiter hineingezoomt; Richtung über Stereo
      const v = G.view, cx = v.cam.x + v.VW / 2, cy = v.cam.y + v.VH / 2, [sx, sy] = v.toScreen(x, y, 0), dx = sx - cx, dy = sy - cy, d = Math.hypot(dx, dy * 1.6);
      const zoom = Math.min(1, (G.zoomScale || 3) / 5), vol = (SND.vol.music || 0.5) * Math.max(0.04, Math.min(0.8, 1 - d / 380)) * (0.55 + 0.45 * zoom);
      gain.gain.setTargetAtTime(vol, AC.currentTime, 0.4); if (pan) pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, dx / 220)), AC.currentTime, 0.3);
    } catch (e) { /* egal */ }
  }
  addEventListener('pointerdown', () => { try { if (AC && AC.state === 'suspended') AC.resume(); } catch (e) { /* egal */ } }, true);   // iOS: Ton erst nach einer Berührung
  let guide = null;
  function wilmaNight() {   // nach der Wilma-Mission: ca. jede 6. Nacht; davon ~1/3 sichtbar, sonst nur Melodie
    const s = S(); if (!s || !s.flags || s.flags.wm !== 4) return null; const h = s.time * 24, night = h >= 22.5 || h < 2;
    const k = s.flags.wNight; if (!k || k.day !== s.day) { const r = ((s.day * 2654435761) >>> 0) % 1000 / 1000; s.flags.wNight = { day: s.day, mode: r < 1 / 6 ? (r < 1 / 18 ? 'sicht' : 'ton') : 'none' }; }
    return night ? s.flags.wNight.mode : null;
  }
  function wilmaSpot() { const s = S(); const f = s.b.find(b => b.t === 'friedhof') || s.b.find(b => b.t === 'bushalt') || s.b[0]; return f ? [(f.x + 1) * 16, (f.y + 2) * 16] : [22 * 16, 15 * 16]; }
  function wilmaTick() {
    const s = S(); if (!s) return; const mode = wilmaNight();
    if (!mode) { melody(false); return; }
    if (mode === 'none') { s.wilmaLast = s.day; melody(false); return; }   // in dieser Nacht kommt sie nicht (verhindert auch den Zufalls-Auftritt in sim.js)
    const sp = wilmaSpot();
    if (mode === 'ton') { s.wilmaLast = s.day; if (G.wilma && !guide) G.wilma.gone = 1; melody(true, sp[0], sp[1]); return; }
    if (mode === 'sicht') { if (!G.wilma && s.wilmaDay !== s.day && !guide) G.debug.spawnWilma(sp, 18); const w = G.wilma; melody(true, w ? w.x : sp[0], w ? w.y : sp[1]); }
  }
  // Wilma wurde angetippt (nach der Mission) → schwebt voraus zu einem Fund
  function wilmaTap() {
    const s = S(), w = G.wilma; if (!s || !w || guide) return false;
    const f = LIST.find(f => f.how === 'wilma' && !has(f.id)); if (!f) return false;
    // Ziel: ruhiger Platz im freigeschalteten Land, ca. 5–8 Felder entfernt
    let best = null, bd = 1e9; const wx = w.x / 16, wy = w.y / 16;
    for (let y = 1; y < SIM.MH - 1; y++) for (let x = 1; x < SIM.MW - 1; x++) { if (!SIM.unlocked(x, y) || SIM.occ[y * SIM.MW + x] > 0) continue; const d = Math.abs(Math.hypot(x - wx, y - wy) - 6.5); if (d < bd) { bd = d; best = [x * 16 + 8, y * 16 + 8]; } }
    if (!best) return false; guide = { f, to: best, t: 0 }; w.calm = 1; w.end = s.tick + 30; try { window.SND && SND.play('geist'); } catch (e) { /* egal */ }
    return true;
  }
  function guideTick(dt) {
    if (!guide) return; const w = G.wilma; if (!w) { guide = null; return; }
    guide.t += dt; const dx = guide.to[0] - w.ox, dy = guide.to[1] - w.oy, d = Math.hypot(dx, dy), sp = 17 * dt;
    if (d > 2) { w.ox += dx / d * Math.min(sp, d); w.oy += dy / d * Math.min(sp, d); }
    W.trail.push({ x: w.x, y: w.y, t: 0 }); if (W.trail.length > 90) W.trail.shift();
    if (d <= 2 || guide.t > 40) { const g = guide; guide = null; reveal(g.f.id, g.to[0], g.to[1]); w.gone = 1; }
  }
  // Takt: eigener rAF (leicht), Spielzeit-unabhängig
  let last = 0, acc = 0;
  function loop(t) { const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; try { guideTick(dt); for (const p of W.trail) p.t += dt; while (W.trail.length && W.trail[0].t > 2.2) W.trail.shift(); if (W.spark) { W.spark.t += dt; if (W.spark.t > 2) W.spark = null; } acc += dt; if (acc > 0.5) { acc = 0; if (S()) { wilmaTick(); glowTick(); } } } catch (e) { /* egal */ } requestAnimationFrame(loop); }
  requestAnimationFrame(loop);
  const hook = () => { if (window.G && G.on && !hook.done) { hook.done = 1; G.on('event', onEvent); } else if (!hook.done) setTimeout(hook, 300); }; hook();
  window.FUND = { LIST, TOTAL, W, found, has, reveal, open, close, card, cut, tapAt, wilmaTap, wilmaNight, get guiding() { return !!guide; } };
})();
