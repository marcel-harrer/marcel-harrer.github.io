// grafik.js – Grafikstufen (Automatisch / Niedrig / Mittel / Hoch / Ultra)
// render.js liest window.GQ (aktuelle Werte). Die Automatik wählt eine Startstufe nach Gerät und schaltet still
// einen Schritt zurück, wenn es länger ruckelt – nur in ruhigen Momenten (kein Fenster, kein Dialog, kein Finger auf dem Bild).
(() => {
  const KEY = 'fogwick_grafik';
  const LV = ['low', 'mid', 'high', 'ultra'];
  const P = {
    low:   { maxFig: 60,  cars: 16, bloom: 0, charLights: false, shadow: false, rainK: 0.4, fogEvery: 3, budgetT: 70000,  budgetP: 140000 },
    mid:   { maxFig: 120, cars: 32, bloom: 1, charLights: true,  shadow: true,  rainK: 0.7, fogEvery: 2, budgetT: 100000, budgetP: 200000 },
    high:  { maxFig: 250, cars: 48, bloom: 2, charLights: true,  shadow: true,  rainK: 1,   fogEvery: 2, budgetT: 100000, budgetP: 250000 },
    ultra: { maxFig: 1e9, cars: 48, bloom: 2, charLights: true,  shadow: true,  rainK: 1,   fogEvery: 1, budgetT: 130000, budgetP: 330000 },
  };
  const TX = {
    de: { title: 'Grafik', auto: 'Automatisch', low: 'Niedrig', mid: 'Mittel', high: 'Hoch', ultra: 'Ultra', now: 'jetzt', close: 'Fertig',
      d_auto: 'Das Spiel wählt selbst und schaltet still einen Schritt zurück, wenn es ruckelt.',
      d_low: 'Für ältere Handys: weniger Leute gleichzeitig zu sehen, einfacheres Licht – die Stadt lebt trotzdem weiter.',
      d_mid: 'Für die meisten Handys: etwas schwächeres Leuchten, bis zu 120 Leute gleichzeitig zu sehen.',
      d_high: 'Volle Lichteffekte, bis zu 250 Leute gleichzeitig zu sehen – für neuere Handys und PCs.',
      d_ultra: 'Alles an, alle Leute zu sehen, weiter herauszoomen – für starke PCs.',
      dyn: 'Bild\u00adausschnitt anpassen', d_dyn: 'Ruckelt es ganz weit draußen, rückt das Bild ein kleines Stück heran – flüssiger, gleich scharf.', on: 'An', off: 'Aus',   // 31-PERF
      g_ton: 'Ton', g_grafik: 'Grafik', g_spiel: 'Spiel', g_stadt: 'Stadt', k_auto: 'Auto', k_low: 'Niedrig', k_mid: 'Mittel', k_high: 'Hoch', k_ultra: 'Ultra', w_auto: 'Auto', w_an: 'An', w_aus: 'Aus',
      s_auto: 'Das Spiel wählt selbst (jetzt: {s}) und geht still eine Stufe zurück, wenn es ruckelt.', s_low: 'Schlichtes Licht ohne Schein und ohne Nebel, wenige Leute auf der Straße – für ältere Handys.', s_mid: 'Sanfter Schein um Lampen, Schatten unter den Leuten, mehr los auf der Straße – für die meisten Handys.',
      s_high: 'Volles Licht um Lampen und Fenster, viele Leute auf der Straße – für neuere Handys und PCs.', s_ultra: 'Alles an: jeder ist zu sehen, und du kannst weiter herauszoomen – für starke PCs.',
      o_hd: 'HD-Grafik', u_hd: 'feine Zeichnung beim Heranzoomen', o_nebel: 'Bodennebel', u_nebel: 'zieht abends durch die Straßen', o_glanz: 'Glanz', u_glanz: 'nasse Straßen spiegeln das Licht', o_dyn: 'Bei Ruckeln näher heran', u_dyn: 'rückt das Bild ein Stück heran',
      m_note: 'Gilt ab dem nächsten Spielstart.', ruckel: 'Es ruckelt gerade stark. Unter Menü, Grafik hilft „Auto“ bei HD-Grafik und Bodennebel.',
      st_t: 'Zeichenstil', st_neu: 'Gezeichnet', st_klassisch: 'Klassisch', st_u: 'Der Wechsel speichert und lädt die Stadt neu.', st_l: 'Speichert und lädt neu …', st_f: 'Das Speichern hat nicht geklappt, der Stil bleibt wie er ist.',   // 57-STIL
      emp: 'Empfohlen', d_emp: 'Gerät kurz prüfen (2 Sekunden) und die passende Stufe setzen.', empIst: 'Empfohlen für dein Gerät: {s}', mess: 'Gerät wird geprüft …', kerne: '{n} Kerne', gb: '{n} GB' },   // 31-WUNSCH2
    en: { title: 'Graphics', auto: 'Automatic', low: 'Low', mid: 'Medium', high: 'High', ultra: 'Ultra', now: 'now', close: 'Done',
      d_auto: 'The game picks for you and quietly steps down one level if it stutters.',
      d_low: 'For older phones: fewer people visible at once, simpler light – the town keeps living anyway.',
      d_mid: 'For most phones: slightly softer glow, up to 120 people visible at once.',
      d_high: 'Full light effects, up to 250 people visible at once – for newer phones and PCs.',
      d_ultra: 'Everything on, everyone visible, zoom out further – for strong PCs.',
      dyn: 'Adapt view', d_dyn: 'If it stutters when fully zoomed out, the view moves in a little – smoother, just as sharp.', on: 'On', off: 'Off',   // 31-PERF
      g_ton: 'Sound', g_grafik: 'Graphics', g_spiel: 'Game', g_stadt: 'Town', k_auto: 'Auto', k_low: 'Low', k_mid: 'Medium', k_high: 'High', k_ultra: 'Ultra', w_auto: 'Auto', w_an: 'On', w_aus: 'Off',
      s_auto: 'The game picks for you (now: {s}) and quietly steps down one level if it stutters.', s_low: 'Plain light with no glow and no fog, few people in the street – for older phones.', s_mid: 'Soft glow around lamps, shadows under people, a busier street – for most phones.',
      s_high: 'Full light around lamps and windows, lots of people in the street – for newer phones and PCs.', s_ultra: 'Everything on: everyone is visible, and you can zoom out further – for strong PCs.',
      o_hd: 'HD graphics', u_hd: 'fine drawing when you zoom in', o_nebel: 'Ground fog', u_nebel: 'drifts through the streets at dusk', o_glanz: 'Shine', u_glanz: 'wet streets mirror the light', o_dyn: 'Closer when it stutters', u_dyn: 'the view moves in a little',
      m_note: 'Applies the next time you start the game.', ruckel: 'It is stuttering a lot right now. Under Menu, Graphics, “Auto” for HD graphics and ground fog helps.',
      st_t: 'Art style', st_neu: 'Drawn', st_klassisch: 'Classic', st_u: 'Switching saves and reloads your town.', st_l: 'Saving and reloading …', st_f: 'Saving did not work, so the style stays as it is.',   // 57-STIL
      emp: 'Recommended', d_emp: 'Check your device briefly (2 seconds) and pick the matching level.', empIst: 'Recommended for your device: {s}', mess: 'Checking your device …', kerne: '{n} cores', gb: '{n} GB' },   // 31-WUNSCH2
  };
  const MENUE = !!window.GRAFIK_MENUE; let mLang = '';   /* 39-GRAFIK: im Startmenü geladen – nur wählen und speichern, nichts regeln */
  const L = () => ((mLang || window.LANG) === 'en' ? 'en' : 'de'), tx = k => TX[L()][k] || k;
  const touch = () => !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
  let choice = 'auto'; try { choice = localStorage.getItem(KEY) || 'auto'; } catch (e) { /* egal */ }
  if (choice !== 'auto' && !P[choice]) choice = 'auto';
  const EKEY = 'fogwick_empf';   /* 31-WUNSCH2: Geräte-Empfehlung { lv, dyn, fps } */
  const empfAlt = () => { try { const o = JSON.parse(localStorage.getItem(EKEY) || 'null'); return o && P[o.lv] ? o : null; } catch (e) { return null; } };
  function startLevel() { { const e = empfAlt(); if (e) return e.lv; }
    const c = navigator.hardwareConcurrency || 4, dm = navigator.deviceMemory, m = dm || 4;
    if (touch()) return (c <= 2 || m <= 2 || (c <= 4 && dm)) ? 'low' : 'mid';   /* 34-HANDY: iPhones melden immer 4 Kerne und keinen Speicher – daraus nicht auf „schwach“ schließen; die 2-Sekunden-Messung und die Automatik stufen bei Bedarf herunter */
    return c >= 8 && m >= 8 ? 'high' : 'mid';
  }
  let autoLv = startLevel(), autoTop = autoLv;
  const level = () => (choice === 'auto' ? autoLv : choice);
  const GQ = window.GQ = {};
  function apply() {
    const lv = level(), p = P[lv]; Object.assign(GQ, p, { lvl: lv, choice, budget: coarse => (coarse ? p.budgetT : p.budgetP) });
    try { window.VIEW && VIEW.requal && VIEW.requal(); } catch (e) { /* egal */ }
    try { optApply(); } catch (e) { /* 39-GRAFIK: beim ersten Aufruf gibt es die Schalter noch nicht */ }
  }
  apply();
  function set(c) { choice = (c === 'auto' || P[c]) ? c : 'auto'; try { localStorage.setItem(KEY, choice); } catch (e) { /* egal */ } if (choice === 'auto') { autoLv = autoTop = startLevel(); } apply(); }

  // ---------- Automatik: still nachregeln ----------
  let fingers = 0; addEventListener('pointerdown', () => { fingers++; }, true); addEventListener('pointerup', () => { fingers = Math.max(0, fingers - 1); }, true); addEventListener('pointercancel', () => { fingers = Math.max(0, fingers - 1); }, true);
  const quiet = () => { const u = window.ui, G = window.G; return !fingers && !(u && u.open) && !(window.STORY && STORY.showing) && !(G && (G.ghost || G.tool)) && !document.getElementById('gb-card') && !document.getElementById('gq-card') && !document.hidden; };
  let last = 0, acc = 0, n = 0, slow = 0, fast = 0, sinceChange = 0;
  function tick(t) {
    if (window.FOTO && FOTO.rechnet) { last = 0; acc = n = slow = fast = 0; requestAnimationFrame(tick); return; }   /* 34-HD: ein Foto darf dauern, das ist kein Ruckeln */
    if (last) { const dt = Math.min(250, t - last); acc += dt; n++; sinceChange += dt; }
    last = t;
    if (acc >= 1000) {   // jede Sekunde auswerten
      const fps = n * 1000 / acc; acc = 0; n = 0; const target = touch() ? 30 : 55;
      if (document.hidden) { slow = fast = 0; }
      else { if (fps < target * 0.8) { slow++; fast = 0; } else if (fps > target * 1.4) { fast++; slow = 0; } else { slow = 0; fast = 0; } }
      if (window.NAH && NAH.gibtNach) slow = 0;   /* 34-HD: am PC gibt zuerst die feine Ebene nach (nahdetail.js), nicht die Grafikstufe */
      GQ.fps = Math.round(fps);
      try { dynTick(fps); } catch (e) { /* 31-PERF: nur ein Plus */ }
      try { ruckelTick(fps); } catch (e) { /* 39-GRAFIK */ }
      if (choice === 'auto' && sinceChange > 4000 && quiet()) {
        const i = LV.indexOf(autoLv);
        if (slow >= 5 && i > 0) { autoLv = LV[i - 1]; slow = 0; sinceChange = 0; apply(); }
        else if (fast >= 30 && i < LV.indexOf(autoTop)) { autoLv = LV[i + 1]; fast = 0; sinceChange = 0; apply(); }
      }
    }
    requestAnimationFrame(tick);
  }
  if (!MENUE) requestAnimationFrame(tick);

  // ---------- 31-PERF: Dynamische Auflösung ----------
  // Ganz weit draußen (Zoom-Untergrenze) und ≥ 2 s unter 40 Bildern/s → render.js hebt die Untergrenze um einen scharfen Schritt an (weniger Bildpunkte, gleich scharf).
  // Zurück erst, wenn es 4 s lang ≥ 55 läuft und die Rechenzeit auch mit mehr Bildpunkten unter 14 ms bliebe; springt es gleich wieder herunter, Sperre 90 s, 180 s … (kein Hin und Her).
  // Nur in ruhigen Momenten, nie während einer Kamerafahrt oder im Bau-Modus. Abschaltbar im Grafik-Fenster (localStorage fogwick_dynres = '0').
  const DKEY = 'fogwick_dynres'; let dynOn = true; try { dynOn = localStorage.getItem(DKEY) !== '0'; } catch (e) { /* egal */ }
  let dynTestOff = false, dynL = 0, dSlow = 0, dFast = 0, dSince = 1e9, dUpAt = -1e9, dLock = 0, dLockN = 0; const dT0 = performance.now();
  function dynSet(l) { dynL = l; dSince = 0; dSlow = 0; dFast = 0; try { window.VIEW && VIEW.dynRes && VIEW.dynRes(l); } catch (e) { /* egal */ } }
  function dynTick(fps) {
    const V = window.VIEW; if (!V || !V.dynInfo) return; dSince += 1000;
    if (!dynOn || dynTestOff) { if (dynL) dynSet(0); return; }
    const I = V.dynInfo(), G = window.G; if (I.lvl !== dynL) dynL = I.lvl;
    if (window.NAH && NAH.gibtNach) { dSlow = 0; dFast = 0; return; }   /* 34-HD: erst die feine Ebene, dann der Bildausschnitt */
    if (document.hidden || !quiet() || (G && G.cine && G.cine.on) || I.ovr || !I.atLimit || (V.bakeQ || 0) > 0 || performance.now() < dT0 + 10000) { dSlow = 0; dFast = 0; return; }   // nicht beim Laden/Nachbacken (kurzes Ruckeln, kein Dauerzustand)
    if (fps < 40) { dSlow++; dFast = 0; } else if (fps >= 55) { dFast++; dSlow = 0; } else { dSlow = 0; dFast = 0; }
    const now = performance.now(), jsMs = (G && G.view && G.view.prof && G.view.prof().frame) || 99;   // Rechenzeit je Bild (Mittel) – die Bildrate selbst ist bei 60 gedeckelt
    if (dSlow >= 2 && dSince > 4000 && I.canDown) { if (now - dUpAt < 15000) { dLockN++; dLock = now + 90000 * dLockN; } dynSet(dynL + 1); }
    else if (dFast >= 4 && dynL > 0 && dSince > 6000 && now > dLock && jsMs / I.ratioUp < 14) { dUpAt = now; dynSet(dynL - 1); }
  }

  // ---------- 31-WUNSCH2: Geräte-Erkennung (erster Start + Knopf „Empfohlen“) ----------
  // Gerät: Bildschirm × devicePixelRatio, Kerne, Speicher, Touch; dazu 2 s Bildrate messen (gedeckelt durch die Bildwiederholrate).
  // Erster Start: Automatik startet auf der Empfehlung (bleibt „Automatisch“, regelt weiter still nach), kurzer Hinweis ohne Unterbrechung.
  // Knopf: setzt die Stufe fest auf die Empfehlung. Eine selbst gewählte Stufe wird beim ersten Start nie überschrieben.
  function geraet() { const n = navigator, sc = window.screen || {}, dpr = Math.min(4, window.devicePixelRatio || 1), w = Math.round((sc.width || innerWidth) * dpr), h = Math.round((sc.height || innerHeight) * dpr);
    return { kerne: n.hardwareConcurrency || 0, gb: n.deviceMemory || 0, dpr, w, h, touch: touch(), px: w * h }; }
  function messen(ms) { return new Promise(res => { let n = 0, t0 = 0, worst = 0, lt = 0; const f = t => { if (!t0) { t0 = lt = t; } else { n++; worst = Math.max(worst, t - lt); lt = t; } if (t - t0 < ms) requestAnimationFrame(f); else res({ fps: n * 1000 / Math.max(1, t - t0), worst }); }; requestAnimationFrame(f); }); }
  function empfehlen(d, m) { const c = d.kerne || 4, g = d.gb || 4; let p = 0;
    p += c >= 8 ? 2 : c >= 6 ? 1 : 0; p += g >= 8 ? 2 : g >= 4 ? 1 : 0; if (!d.touch) p += 1; if (d.px > 5e6) p -= 1;   // sehr viele Bildpunkte (4K, große Retina) kosten
    let i = p >= 5 ? 3 : p >= 3 ? 2 : p >= 1 ? 1 : 0; if (d.touch) i = Math.min(i, 2);   // Handy/Tablet höchstens „Hoch“
    const f = m ? m.fps : 60; if (f < 24) i = 0; else if (f < 40) i = Math.min(i, 1); else if (f < 52) i = Math.min(i, 2);
    const lv = LV[i]; return { lv, dyn: lv !== 'ultra', fps: Math.round(f), d }; }
  let messLauf = null;
  function pruefen() { if (messLauf) return messLauf; const d = geraet(); messLauf = messen(2000).then(m => { messLauf = null; const e = empfehlen(d, m); try { localStorage.setItem(EKEY, JSON.stringify({ lv: e.lv, dyn: e.dyn, fps: e.fps })); } catch (x) { /* egal */ } return e; }); return messLauf; }
  const empfText = e => tx('empIst').replace('{s}', tx(e.lv));
  function dynSetzen(v) { dynOn = !!v; try { localStorage.setItem(DKEY, dynOn ? '1' : '0'); } catch (x) { /* egal */ } if (!dynOn && dynL) dynSet(0); }
  let letzte = empfAlt();
  function empfKnopf() {
    return pruefen().then(e => { letzte = e; set(e.lv); dynSetzen(e.dyn); if (document.getElementById('gq-card')) open(); hinweis(empfText(e)); return e; }); }
  function hinweis(s) { try { if (window.ui && ui.toast) ui.toast(s); } catch (x) { /* egal */ } }
  (function ersterStart() { if (window.FOGWICK_DEMO || MENUE) return; let neu = false; try { neu = localStorage.getItem(EKEY) === null; } catch (x) { return; } if (!neu) return;
    const t0 = performance.now(), warte = () => { if (document.hidden || !window.G || !G.started || !quiet() || performance.now() - t0 < 6000) { setTimeout(warte, 1500); return; }   // erst, wenn das Spiel ruhig läuft
      pruefen().then(e => { letzte = e; if (choice !== 'auto') return; autoLv = autoTop = e.lv; apply(); let dk = null; try { dk = localStorage.getItem(DKEY); } catch (x) { /* egal */ } if (dk === null) dynSetzen(e.dyn); hinweis(empfText(e)); }); };
    setTimeout(warte, 1500); })();

  /* ---------- 39-GRAFIK: Schalter HD-Grafik / Bodennebel / Glanz ---------- */
  /* Gespeichert in fogwick_gopt. „Auto“ ist Standard. Wirkt über vorhandene Schnittstellen: NAH.off (nahdetail.js), G36.teile.nebel / G36.teile.glanz (grafik36.js).
     Dazu stehen die Wünsche in GQ.hd ('auto'|'an'|'aus'), GQ.nebel (true/false), GQ.glanz (true/false), damit die Zeichner sie lesen können. */
  const OKEY = 'fogwick_gopt', opt = { hd: 'auto', nebel: 'auto', glanz: '' };
  try { const o = JSON.parse(localStorage.getItem(OKEY) || 'null'); if (o) { if (/^(auto|an|aus)$/.test(o.hd)) opt.hd = o.hd; if (/^(auto|an|aus)$/.test(o.nebel)) opt.nebel = o.nebel; if (/^(an|aus)$/.test(o.glanz)) opt.glanz = o.glanz; } } catch (e) { /* egal */ }
  let t36 = null;   /* was grafik36.js beim Laden selbst gewählt hat (Adresse ?g36=…): ein dort abgeschalteter Teil bleibt aus */
  const GKEY = 'fogwick_gkann';   /* merkt fürs Startmenü, ob es den Glanz gibt ('1') und ob er von selbst an ist ('2') */
  const gk = () => { try { return localStorage.getItem(GKEY) || ''; } catch (e) { return ''; } };
  const kannGlanz = () => (MENUE ? !!gk() : !!(window.G36 && G36.kann && G36.kann.glanz));
  const nebelAn = () => (opt.nebel === 'aus' ? false : opt.nebel === 'an' ? true : level() !== 'low');
  const glanzAn = () => (opt.glanz ? opt.glanz === 'an' : MENUE ? gk() === '2' : !!(t36 && t36.glanz));
  function optApply() {
    const N = window.NAH, T = window.G36 && G36.teile; GQ.hd = opt.hd; GQ.nebel = nebelAn();
    if (N) { const aus = opt.hd === 'aus'; if (N.off !== aus) N.off = aus; }
    if (T) { if (!t36) t36 = { nebel: T.nebel, glanz: T.glanz }; if (t36.nebel) T.nebel = GQ.nebel ? 1 : 0; if (kannGlanz()) { const m = t36.glanz ? '2' : '1'; if (gk() !== m) try { localStorage.setItem(GKEY, m); } catch (e) { /* egal */ } GQ.glanz = glanzAn(); T.glanz = GQ.glanz ? 1 : 0; } }
  }
  function setOpt(k, v) { if (!(k in opt)) return; opt[k] = v; try { localStorage.setItem(OKEY, JSON.stringify(opt)); } catch (e) { /* egal */ } optApply(); rSlow = 0; }
  addEventListener('load', () => setTimeout(optApply, 0));
  /* Hat der Spieler etwas fest auf „An“ gestellt und es ruckelt lange, nimmt das Spiel nichts zurück – es sagt es nur einmal freundlich. */
  let rSlow = 0, rGesagt = false;
  function ruckelTick(fps) { optApply(); if (rGesagt || (opt.hd !== 'an' && opt.nebel !== 'an' && opt.glanz !== 'an')) { rSlow = 0; return; }
    if (document.hidden || !quiet() || fps >= (touch() ? 22 : 30)) { rSlow = Math.max(0, rSlow - 1); return; }
    if (++rSlow >= 10) { rGesagt = true; hinweis(tx('ruckel')); } }

  /* ---------- 57-STIL: Zeichenstil „Gezeichnet“ (Standard) / „Klassisch“ ---------- */
  /* Gelesen wird der Merker beim Laden von world-art.js (und vom Bau-Thread über die Adresse). Darum: erst speichern, dann neu laden – es ist immer nur ein Stil im Speicher. */
  const SKEY = 'fogwick_stil', SBILD = { neu: 'data:image/png;base64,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', klassisch: 'data:image/png;base64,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' };
  const stilGemerkt = () => { try { return localStorage.getItem(SKEY) === 'klassisch' ? 'klassisch' : 'neu'; } catch (e) { return 'neu'; } };
  const stil = () => (!MENUE && window.FOGSTIL) || stilGemerkt();
  let stilLauf = false;
  function setStil(w) { if (stilLauf || (w !== 'neu' && w !== 'klassisch') || w === stil()) return false;
    if (!MENUE && window.G && G.started !== false && G.save) { stilLauf = true; let ok = true; try { const Q = window.FWSPEICHER, f0 = Q ? Q.stat.fehl : 0; G.save(true); ok = !Q || Q.stat.fehl === f0; } catch (e) { ok = false; } if (!ok) { stilLauf = false; hinweis(tx('st_f')); return false; } }
    try { localStorage.setItem(SKEY, w); } catch (e) { stilLauf = false; return false; }
    if (MENUE) return true;
    setTimeout(() => { const u = new URL(location.href); if (u.searchParams.has('stil')) { u.searchParams.delete('stil'); location.replace(u.href); } else location.reload(); }, 60); return true; }
  const stilWahl = kl => '<div class="' + kl + '"><b>' + esc(tx('st_t')) + '</b><div class="gq-stp">' + ['neu', 'klassisch'].map(w => '<button type="button" class="' + (w === stil() ? (kl === 'gqm-st' ? 'tog on' : 'pri') : (kl === 'gqm-st' ? 'tog' : 'ghost')) + '" data-stil="' + w + '" aria-pressed="' + (w === stil()) + '"><img alt="" width="72" height="54" src="' + SBILD[w] + '"><span>' + esc(tx('st_' + w)) + '</span></button>').join('') + '</div>' + (MENUE ? '' : '<small id="gq-stu">' + esc(tx('st_u')) + '</small>') + '</div>';
  const CSSST = (a, rand) => a + '{margin:0 0 8px}' + a + ' b{display:block;font-weight:400;font-size:18px;line-height:1.1;margin:0 0 3px}' + a + ' small{display:block;font-size:15px;line-height:1.05;opacity:.78;margin-top:4px}' + a + ' .gq-stp{display:flex;gap:8px}' + a + ' .gq-stp button{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:5px 6px;min-height:66px;text-align:left;font-size:18px;line-height:1.05}' + a + ' .gq-stp span{min-width:0;white-space:nowrap}' + a + ' .gq-stp img{flex:none;width:72px;height:54px;image-rendering:pixelated;image-rendering:crisp-edges;border:2px solid ' + rand + ';border-radius:5px;box-sizing:content-box}'
    + '@media (max-width:379px),(max-height:520px){' + a + ' .gq-stp button{gap:5px;padding:4px;font-size:16px}' + a + ' .gq-stp img{width:60px;height:45px}}';

  /* ---------- 39-GRAFIK: kleine gezeichnete Symbole ---------- */
  const SPAL = { N: '#4a2a12', n: '#b8783e', k: '#5a4632', b: '#5f9ac4', B: '#2c58b0', y: '#f6c843', Y: '#c9872a', g: '#6fb86a', G: '#2e7a44', r: '#c0492f', R: '#8a2a1c', w: '#fff6dc', s: '#9fd0e8', d: '#e9d3a0' };
  const SYM = {
    ton: ['....N.....', '...NN..b..', 'NNNnN...b.', 'NnnnN.b.b.', 'NnnnN.b.b.', 'NnnnN.b.b.', 'NNNnN...b.', '...NN..b..', '....N.....'],
    grafik: ['NNNNNNNNNN', 'NsssssyysN', 'NsssssyysN', 'NssssssssN', 'NsssGssssN', 'NssGGGsgsN', 'NsGGGGGggN', 'NGGGGGGGgN', 'NNNNNNNNNN'],
    spiel: ['...NN....', '.N.NN.N..', '..NnnN...', 'NNn..nNN.', 'NNn..nNN.', '..NnnN...', '.N.NN.N..', '...NN....'],
    stadt: ['....rr....', '...rrrr.N.', '..rrrrrrN.', '.rrrrrrrr.', 'RRRRRRRRRR', '.NddddddN.', '.NdydnndN.', '.NdddnndN.', '.NNNNNNNN.'],
    zu: ['r.....r', 'rr...rr', '.rr.rr.', '..rrr..', '.rr.rr.', 'rr...rr', 'r.....r'],
    pfeil: ['N...', 'NN..', 'NNN.', 'NNNN', 'NNN.', 'NN..', 'N...'],
  };
  const symC = {};
  function sym(id, sc) { sc = sc || 2; const k = id + sc; if (!symC[k]) { const rows = SYM[id], w = Math.max.apply(null, rows.map(r => r.length)), c = document.createElement('canvas'); c.width = w * sc; c.height = rows.length * sc; const g = c.getContext('2d');
      rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = SPAL[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x * sc, y * sc, sc, sc); } } }); try { symC[k] = [c.toDataURL(), c.width, c.height]; } catch (e) { symC[k] = ['', c.width, c.height]; } }
    const s = symC[k]; return '<img class="gm-ico" alt="" width="' + s[1] + '" height="' + s[2] + '" src="' + s[0] + '">'; }

  /* ---------- 39-GRAFIK: Vorschaubild (Häuserecke mit Laterne am Abend) ---------- */
  /* Gezeichnet auf einem 2er-Raster (72×54 Felder). o = { lv: 'low'…'ultra', hd, nebel, glanz }. HD legt die feinen 1er-Punkte darüber, sonst bleibt es grob. */
  const FIG = ['.hh.', '.ss.', '.ss.', 'cccc', 'cccc', 'cccc', '.pp.', '.pp.', '.pp.'], KID = ['.hh', '.ss', 'ccc', 'ccc', '.pp', '.pp'], KATZE = ['k...k', 'kkkkk', '.kkkk', '.k..k'];
  function vorschau(cv, o) {
    const W = 72, H = 54; if (cv.width !== W * 2) { cv.width = W * 2; cv.height = H * 2; } const g = cv.getContext('2d'), li = Math.max(0, LV.indexOf(o.lv)), hd = !!o.hd;
    const R = (x, y, w, h, c, a) => { g.globalAlpha = a == null ? 1 : a; g.fillStyle = c; g.fillRect(x * 2, y * 2, w * 2, h * 2); g.globalAlpha = 1; };
    const F = (x, y, w, h, c, a) => { if (!hd) return; g.globalAlpha = a == null ? 1 : a; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; };   /* feine Punkte, nur mit HD */
    const scheibe = (cx, cy, rx, ry, c, a) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) { const d = 1 - ((y + 0.5 - cy) / ry) ** 2; if (d <= 0) continue; const hw = rx * Math.sqrt(d), x0 = Math.round(cx - hw), x1 = Math.round(cx + hw); if (x1 > x0) R(x0, y, x1 - x0, 1, c, a); } };
    const bild = (rows, x, y, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) R(x + i, y + j, 1, 1, pal[r[i]]); });
    /* Himmel */
    const HIM = [[0, '#252a52'], [6, '#323463'], [12, '#473d70'], [18, '#684a78'], [23, '#935a79'], [27, '#c2756d'], [31, '#e09a6c']];
    for (let i = 0; i < HIM.length; i++) { const y0 = HIM[i][0], y1 = i + 1 < HIM.length ? HIM[i + 1][0] : 34; R(0, y0, W, y1 - y0, HIM[i][1]); if (i) for (let x = (i & 1); x < W; x += 2) R(x, y0 - 1, 1, 1, HIM[i][1]); }
    [[8, 3], [23, 7], [41, 2], [49, 9]].forEach(p => R(p[0], p[1], 1, 1, '#d9d2c4', 0.75)); [[30, 9], [100, 5], [121, 21], [58, 27], [9, 22], [137, 12], [72, 15]].forEach(p => F(p[0], p[1], 1, 1, '#f2ecd8', 0.9));
    scheibe(65.5, 6.5, 3.5, 3.5, '#f6eecb'); scheibe(67, 5.6, 2.9, 2.9, '#252a52'); F(124, 9, 1, 3, '#fffbe6'); F(125, 16, 3, 1, '#fffbe6');   /* Mondsichel */
    /* ferne Hügel, Tannen */
    for (let x = 0; x < W; x++) { const h = Math.round(28 - 2.4 * Math.sin(x / 9 + 1) - 1.4 * Math.sin(x / 3.7)); R(x, h, 1, 34 - h, '#4a4470'); }
    [[42, 26], [47, 24], [52, 27], [61, 23], [66, 26], [70, 24], [1, 25]].forEach(p => { for (let j = 0; j < 34 - p[1]; j++) { const hw = Math.min(3, 0.5 + j * 0.45); R(Math.round(p[0] - hw), p[1] + j, Math.max(1, Math.round(hw * 2)), 1, '#232f48'); } F(p[0] * 2, p[1] * 2 - 1, 1, 1, '#232f48'); });
    /* Boden: Wiese, Gehsteig, Randstein, Straße */
    R(0, 33, W, 6, '#33553a'); [[3, 34, 5], [44, 35, 6], [60, 34, 7], [50, 37, 4], [12, 37, 3]].forEach(p => R(p[0], p[1], p[2], 1, '#3e6844'));
    for (let x = 1; x < W * 2; x += 5) F(x + ((x * 7) % 3), 66 + ((x * 13) % 10), 1, 2, '#4f7e50');
    R(0, 39, W, 5, '#8c8377'); R(0, 39, W, 1, '#a39a8c'); R(0, 44, W, 1, '#b9af9d'); R(0, 45, W, 1, '#57524c'); R(0, 46, W, 8, '#444148');
    for (let x = 9; x < W * 2; x += 14) F(x, 80, 1, 8, '#6f675d'); for (let x = 3; x < W * 2; x += 7) F(x, 93 + ((x * 5) % 14), 1, 1, (x & 1) ? '#56525a' : '#38353c');
    scheibe(38, 49.5, 5, 1.5, '#37364c');   /* Pfütze */
    /* Baum links */
    R(2, 30, 2, 9, '#4a3526'); scheibe(2.5, 24.5, 6, 6.5, '#27433a'); scheibe(1.5, 23, 3.5, 3.5, '#335744'); F(6, 40, 2, 1, '#44705a'); F(11, 46, 1, 2, '#44705a'); F(3, 51, 2, 1, '#1d332c'); F(14, 54, 2, 1, '#1d332c'); F(5, 62, 1, 10, '#5f4632');
    /* Haus: Seitenwand mit Giebel, Dach, Vorderwand */
    R(36, 19, 8, 20, '#3f7076'); for (let y = 9; y < 19; y++) { const d = (y - 9) * 4 / 9; R(Math.round(40 - d), y, Math.max(1, Math.round(d * 2)), 1, '#3f7076'); }
    R(39, 25, 3, 6, '#2b3654'); R(38, 24, 5, 1, '#5a463c'); R(38, 31, 5, 1, '#5a463c'); F(79, 51, 1, 10, '#44557c'); F(81, 56, 4, 1, '#5a463c');
    R(8, 18, 28, 21, '#62aaa2'); R(8, 37, 28, 2, '#6f7f84'); R(8, 19, 28, 1, '#4b8a86'); R(8, 20, 1, 17, '#e9dcc0'); R(35, 20, 1, 17, '#e9dcc0');
    for (let y = 43; y < 74; y += 5) F(18, y, 52, 1, '#4b8a86', 0.6);
    for (let y = 9; y < 19; y++) { const xl = Math.round(12 - (y - 9) * 6 / 9), xr = Math.round(40 - (y - 9) * 4 / 9); R(xl, y, xr - xl, 1, y === 9 ? '#c96447' : '#a5452f'); if (hd && y > 9) for (let x = xl * 2 + ((y & 1) ? 1 : 4); x < xr * 2 - 1; x += 6) F(x, y * 2, 1, 2, '#7f3223'); F(xl * 2, y * 2 + 1, (xr - xl) * 2, 1, '#8e3a28', y > 9 ? 0.7 : 0); }
    R(5, 18, 32, 1, '#70291d'); F(10, 38, 62, 1, '#4f1d14');
    R(28, 4, 4, 6, '#8a5c4a'); R(27, 3, 6, 1, '#5c3c31'); F(57, 10, 1, 8, '#a8745e'); F(60, 12, 3, 1, '#6f4638'); F(57, 16, 3, 1, '#6f4638');
    R(30, 0, 3, 2, '#b9b3c4', 0.45); R(32, -1, 4, 2, '#b9b3c4', 0.3); F(63, 3, 2, 1, '#d5d0dc', 0.5);
    /* Fenster (Licht an), Blumenkasten */
    R(13, 22, 9, 10, '#5b4031'); R(14, 23, 7, 8, '#ffd464'); R(14, 23, 7, 3, '#ffe9a2'); R(17, 23, 1, 8, '#5b4031'); R(14, 26, 7, 1, '#5b4031');
    F(28, 46, 3, 4, '#f4b9a0'); F(28, 50, 2, 3, '#f4b9a0'); F(39, 46, 3, 4, '#f4b9a0'); F(40, 50, 2, 3, '#f4b9a0');
    R(12, 32, 11, 1, '#77543a'); R(13, 33, 9, 1, '#5b4031'); [[14, '#d8607a'], [16, '#f3c64a'], [18, '#d8607a'], [20, '#f1ede0']].forEach(p => { R(p[0], 31, 1, 1, p[1]); F(p[0] * 2 - 1, 63, 1, 1, '#4f8a4a'); F(p[0] * 2 + 2, 62, 1, 2, '#4f8a4a'); });
    /* Tür */
    R(24, 20, 11, 5, '#241d33'); R(24, 20, 11, 1, '#3a3050'); if (hd) { const Z = { C: ['111', '100', '100', '100', '111'], A: ['111', '101', '111', '101', '101'], F: ['111', '100', '110', '100', '100'], E: ['111', '100', '110', '100', '111'] }; 'CAFE'.split('').forEach((ch, n) => Z[ch].forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] === '1') F(51 + n * 4 + i, 43 + j, 1, 1, n & 1 ? '#ffd0e4' : '#ff6fb0'); })); } else { R(25, 22, 2, 2, '#ff6fb0'); R(28, 22, 2, 2, '#ff9cc8'); R(31, 22, 2, 2, '#ff6fb0'); }
    if (li) scheibe(29.5, 22.5, li > 1 ? 9 : 7, li > 1 ? 5 : 4, '#ff6fb0', li > 1 ? 0.14 : 0.1);
    R(25, 26, 9, 1, '#4b2e1f'); R(26, 27, 7, 12, '#6d432b'); R(31, 33, 1, 1, '#e2b24e'); R(25, 39, 9, 1, '#b9af9d');
    F(54, 56, 4, 8, '#58341f'); F(60, 56, 4, 8, '#58341f'); F(54, 68, 4, 8, '#58341f'); F(60, 68, 4, 8, '#58341f'); F(52, 54, 1, 24, '#84563a'); F(57, 50, 4, 2, '#ffd464');
    R(34, 36, 3, 3, '#2f5239'); R(35, 35, 2, 1, '#3e6844'); F(69, 72, 1, 1, '#5c8f5c'); F(72, 74, 1, 1, '#5c8f5c'); F(70, 76, 1, 1, '#1f3a2a');
    const LX = 56;
    /* Lichtschein je Stufe */
    scheibe(LX + 0.5, 42, li ? 9 : 6, 2.4, '#ffd98a', li ? 0.22 : 0.12); scheibe(17.5, 41.5, 6, 1.8, '#ffd98a', li ? 0.16 : 0.08);
    if (li === 1) { scheibe(LX + 0.5, 17, 6, 6, '#ffcf6a', 0.2); scheibe(17.5, 27, 7, 7, '#ffcf6a', 0.1); }
    if (li >= 2) { scheibe(LX + 0.5, 17, 4.5, 4.5, '#ffd77a', 0.26); scheibe(LX + 0.5, 17, 8.5, 8.5, '#ffcf6a', 0.15); scheibe(LX + 0.5, 17, 13, 13, '#ffc85a', 0.09); scheibe(17.5, 27, 7, 7, '#ffcf6a', 0.14); scheibe(17.5, 27, 11, 10, '#ffc85a', 0.08); scheibe(LX + 0.5, 42.5, 13, 3.2, '#ffd98a', 0.12); }
    /* Laterne (über dem Schein, damit sie klar bleibt) */
    R(LX, 20, 1, 22, '#23222e'); R(LX - 1, 42, 3, 2, '#23222e'); R(LX - 2, 14, 5, 1, '#23222e'); R(LX, 13, 1, 1, '#23222e'); R(LX - 1, 15, 3, 4, '#fff1ac'); R(LX - 2, 19, 5, 1, '#23222e'); R(LX - 1, 20, 3, 1, '#23222e');
    F(LX * 2, 42, 1, 42, '#4d4b66'); F(LX * 2 - 2, 30, 1, 8, '#23222e'); F(LX * 2 + 3, 30, 1, 8, '#23222e'); F(LX * 2, 31, 2, 4, '#ffffff'); F(LX * 2 - 4, 27, 1, 1, '#23222e'); F(LX * 2 + 5, 27, 1, 1, '#23222e'); F(LX * 2 - 3, 87, 8, 1, '#3a3848');
    /* Bodennebel hinten (vor Haus und Wiese, hinter den Leuten) */
    const NC = '#dfe5f2', schwade = (x, y, n, a) => { R(x + 2, y, n - 5, 1, NC, a * 0.7); R(x, y + 1, n, 1, NC, a); R(x + 3, y + 2, n - 7, 1, NC, a * 0.6); F(x * 2 - 2, y * 2 + 2, 2, 1, NC, a * 0.8); F((x + n) * 2, y * 2 + 3, 3, 1, NC, a * 0.8); F(x * 2 + 2, y * 2 - 1, n - 8, 1, NC, a * 0.5); F((x + n) * 2 - 8, y * 2 + 6, 5, 1, NC, a * 0.5); };
    if (o.nebel) { R(0, 29, W, 17, NC, 0.07); [[-2, 29, 30], [36, 28, 40]].forEach(p => schwade(p[0], p[1], p[2], 0.2)); [[-3, 33, 17], [21, 34, 21], [47, 33, 19], [63, 35, 13], [7, 36, 15], [37, 36, 15]].forEach(p => schwade(p[0], p[1], p[2], 0.34));
      if (li) for (let y = 20; y < 44; y++) { const hw = (y - 17) * 0.33; R(Math.round(LX + 0.5 - hw), y, Math.max(1, Math.round(hw * 2)), 1, '#ffe2a0', 0.07); } }
    /* Leute (je Stufe mehr), Schatten ab Mittel */
    const leute = [[45, FIG, { h: '#5a3a22', s: '#e9b990', c: '#3f78a8', p: '#34344a' }]];
    if (li >= 1) leute.push([20, FIG, { h: '#d9b04a', s: '#f0c8a2', c: '#b8493a', p: '#4a3a30' }]);
    if (li >= 2) leute.push([62, FIG, { h: '#2c2420', s: '#c99670', c: '#5a8a4a', p: '#2f3a52' }], [50, KID, { h: '#8a4a26', s: '#f0c8a2', c: '#e0b23e', p: '#3c4a6a' }]);
    if (li >= 3) leute.push([9, FIG, { h: '#b9b3ac', s: '#e9b990', c: '#7a5a94', p: '#3a3230' }], [28, FIG, { h: '#3a2a22', s: '#e0aa82', c: '#d98a3a', p: '#33384a' }]);
    leute.forEach(p => { const hh = p[1].length, x = p[0], y = 43 - hh; if (li >= 1) { R(x - 1, 43, p[1][0].length + 2, 1, '#1c1a24', 0.3); R(x, 42, p[1][0].length + 1, 1, '#1c1a24', 0.18); } bild(p[1], x, y, p[2]);
      if (p[1] === FIG) { F(x * 2 + 3, y * 2 + 3, 1, 1, '#2a1a14'); F(x * 2 + 5, y * 2 + 3, 1, 1, '#2a1a14'); F(x * 2 + 2, y * 2, 4, 1, p[2].h); F(x * 2 + 1, y * 2 + 1, 1, 2, p[2].h); F(x * 2, y * 2 + 7, 1, 5, p[2].s); F(x * 2 + 7, y * 2 + 7, 1, 5, p[2].s); F(x * 2 + 3, y * 2 + 6, 2, 1, '#fff6dc', 0.8); F(x * 2 + 4, y * 2 + 12, 1, 6, '#1c1a24', 0.5); F(x * 2 + 1, y * 2 + 17, 2, 1, '#15131a'); F(x * 2 + 5, y * 2 + 17, 2, 1, '#15131a'); }
      else { F(x * 2 + 3, y * 2 + 2, 1, 1, '#2a1a14'); F(x * 2 + 5, y * 2 + 2, 1, 1, '#2a1a14'); F(x * 2 + 2, y * 2 + 11, 2, 1, '#15131a'); F(x * 2 + 4, y * 2 + 11, 2, 1, '#15131a'); } });
    if (li >= 3) { bild(KATZE, 65, 39, { k: '#2a2630' }); F(131, 80, 1, 1, '#f3c64a'); F(134, 80, 1, 1, '#f3c64a'); F(140, 76, 1, 3, '#2a2630'); }
    /* Glanz: nasse Straße spiegelt Laterne, Fenster und Himmel */
    if (o.glanz) { [[LX, 46, 1, 2, 0.85], [LX - 1, 48, 2, 1, 0.55], [LX, 49, 1, 2, 0.65], [LX + 1, 51, 1, 1, 0.4], [LX, 52, 1, 2, 0.35]].forEach(p => R(p[0], p[1], p[2], p[3], '#ffe08a', p[4]));
      [[17, 46, 2, 1, 0.4], [17, 48, 1, 2, 0.3], [16, 51, 2, 1, 0.2]].forEach(p => R(p[0], p[1], p[2], p[3], '#ffd464', p[4])); [[29, 46, 2, 1, 0.45], [30, 48, 1, 2, 0.35], [29, 51, 1, 1, 0.25]].forEach(p => R(p[0], p[1], p[2], p[3], '#ff6fb0', p[4]));
      [[5, 47, 4], [27, 52, 3], [46, 47, 3], [63, 50, 5], [10, 51, 2]].forEach(p => R(p[0], p[1], p[2], 1, '#8f82ac', 0.45));
      scheibe(38, 49.5, 4, 1, '#77699a'); R(39, 49, 2, 1, '#f6eecb', 0.9); R(0, 44, W, 1, '#fff6dc', 0.25); R(LX - 2, 14, 2, 1, '#8f8cae'); R(13, 22, 2, 1, '#8d6a52');
      F(LX * 2 + 1, 92, 1, 6, '#fff6d0', 0.7); F(LX * 2 - 1, 101, 1, 3, '#fff6d0', 0.5); F(73, 98, 5, 1, '#b6a8d2', 0.8); F(12, 95, 6, 1, '#b6a8d2', 0.5); F(126, 99, 8, 1, '#b6a8d2', 0.5); F(88, 105, 5, 1, '#b6a8d2', 0.4); }
    /* Bodennebel vorn (über Randstein und Straße, um die Füße) */
    if (o.nebel) { [[-2, 42, 21], [25, 43, 17], [49, 42, 25], [9, 46, 25], [43, 47, 19], [63, 49, 12]].forEach(p => schwade(p[0], p[1], p[2], 0.4)); if (li) scheibe(LX + 0.5, 43, 8, 2.5, '#ffe2a0', 0.16); }
  }

  /* ---------- 39-GRAFIK: Grafik-Blatt (Stadt bleibt sichtbar: Handy hoch = Blatt von unten, quer und PC = seitlich) ---------- */
  function css() {
    if (document.getElementById('gq-css')) return; const st = document.createElement('style'); st.id = 'gq-css';
    st.textContent = CSSST('#gq-card .gq-st', 'var(--wood,#8a5228)') + '#gq-card .gq-st{margin-top:8px}' + '#gq-card{position:fixed;z-index:70;box-sizing:border-box;display:flex;flex-direction:column;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #4a2a12,inset 0 3px 0 #fffbe9,0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:8px 10px 10px;color:var(--ink,#4a2a12);font:17px/1.2 Jx,Px,ui-monospace,monospace;touch-action:manipulation}'
      + '#gq-card{left:max(6px,env(safe-area-inset-left));right:max(6px,env(safe-area-inset-right));bottom:calc(env(safe-area-inset-bottom) + 8px);max-height:55vh}'
      + '@media (min-aspect-ratio:1/1){#gq-card{left:auto;right:max(10px,env(safe-area-inset-right));top:calc(env(safe-area-inset-top) + 64px);bottom:auto;width:356px;max-height:calc(100vh - 76px)}}'
      + '@media (min-aspect-ratio:1/1) and (max-height:520px){#gq-card{top:calc(env(safe-area-inset-top) + 58px);bottom:calc(env(safe-area-inset-bottom) + 6px);max-height:none;width:340px;padding-top:6px}body #gq-card .gq-v{width:96px;height:72px}body #gq-card h3{font-size:19px;margin-bottom:3px}body #gq-card .gq-s{font-size:15px;padding:3px 6px}body #gq-card .gq-lv{margin:6px 0 2px}body #gq-card .gq-r{margin-top:0;padding:6px 0 8px;position:sticky;bottom:0;z-index:2;background:#f1dcab;box-shadow:0 -2px 0 #e3c995}body #gq-card{display:block;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding-bottom:0}body #gq-card .gq-b{overflow:visible}}'
      + '@media (max-aspect-ratio:1/1),(max-height:520px){body:has(#gq-card) #dock{visibility:hidden}}'   /* wie bei jedem Fenster am Handy: die Knopfleiste liegt sonst unter dem Blatt */
      + '#gq-card .gq-b{overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;min-height:0;flex:1 1 auto;margin:0 -4px;padding:0 4px}'
      + '#gq-card .gq-k,#gq-card .gq-lv{flex:none}#gq-card .gq-b .gq-z:first-child{border-top:0}#gq-card .gq-k{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;align-items:stretch}#gq-card .gq-v{display:block;width:144px;height:108px;image-rendering:pixelated;image-rendering:crisp-edges;border:3px solid var(--wood,#8a5228);border-radius:8px;box-shadow:0 0 0 2px #4a2a12,0 3px 0 rgba(45,22,6,.35);background:#252a52}'
      + '#gq-card .gq-t{display:flex;flex-direction:column;min-width:0}#gq-card h3{display:flex;align-items:center;gap:7px;margin:1px 0 5px;font-size:22px;line-height:1;font-weight:400}#gq-card .gm-ico,.kmenu .gm-ico{image-rendering:pixelated;image-rendering:crisp-edges;flex:none}'
      + '#gq-card .gq-s{margin:0;font-size:17px;line-height:1.12;background:#fff6da;border:2px solid #dcc08a;border-radius:8px;padding:5px 7px;flex:1 1 auto}#gq-card .gq-s b{font-weight:600;color:#7a4a10}'
      + '#gq-card .gq-seg{display:flex}#gq-card .gq-seg button{flex:1 1 0;min-width:0;min-height:40px;padding:0 2px;border-radius:0;margin-left:-2px;font-size:17px;line-height:1;white-space:nowrap}#gq-card .gq-seg button:first-child{margin-left:0;border-radius:9px 0 0 9px}#gq-card .gq-seg button:last-child{border-radius:0 9px 9px 0}'
      + '#gq-card .gq-seg button.pri{position:relative;z-index:1}#gq-card .gq-seg button:not(.pri){color:#6b4423}#gq-card .gq-lv{margin:9px 0 4px}'
      + '#gq-card .gq-z{display:grid;grid-template-columns:minmax(0,1fr) 168px;gap:8px;align-items:center;min-height:44px;padding:3px 0;border-top:2px solid #e3c995}#gq-card .gq-z b{display:block;font-weight:400;font-size:18px;line-height:1.05}#gq-card .gq-z small{display:block;font-size:15px;line-height:1.05;opacity:.78}'
      + '#gq-card .gq-r{display:flex;justify-content:space-between;gap:8px;margin-top:8px;flex:none}#gq-card .gq-r button{min-height:42px;white-space:nowrap;padding:2px 12px;font-size:18px}#gq-card #gq-ok{min-width:104px}'
      + '@media (max-width:379px){#gq-card .gq-v{width:120px;height:90px}#gq-card .gq-z{grid-template-columns:minmax(0,1fr) 150px}#gq-card .gq-seg button{font-size:16px}}'
      + '@media (max-aspect-ratio:1/1){body:has(#gq-card) #klern{visibility:hidden}}'   /* der Lern-Zettel läge sonst halb unter dem Blatt; er ist danach wieder da */
      /* Spielmenü in Gruppen */
      + '#sheet.kfit .body.kmenu.gm{display:block;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding-right:2px}'
      + '.kmenu .gm-g{background:#fff6da;border:2px solid #dcc08a;border-radius:10px;padding:5px 8px 8px;margin:0 0 7px;break-inside:avoid}.kmenu .gm-h{display:flex;align-items:center;gap:7px;margin:0 0 5px;padding:0 0 3px;font-size:14px;line-height:1;letter-spacing:.6px;text-transform:uppercase;color:#7a4a10;border-bottom:2px solid #ead7a8}'
      + '.kmenu .gm-c{display:flex;flex-wrap:wrap;gap:6px}.kmenu .gm-c>button,.kmenu .gm-c>.gm-n>button{flex:1 1 calc(50% - 6px);min-height:40px;min-width:0;padding:2px 6px;font-size:17px;line-height:1.02;white-space:normal;overflow-wrap:anywhere}.kmenu.gm .khint button{min-height:40px}#sheet.kfit:has(.kmenu.gm) h2{min-height:42px;display:flex;align-items:center;margin:0 0 4px}.kmenu .gm-c>.gm-n{display:contents}'
      + '.kmenu .gm-c>.row{flex:1 1 100%;margin:0;align-items:center}.kmenu .gm-c>.row>span{flex:1 1 auto}.kmenu .gm-c>.kvol{flex:1 1 100%;margin:0}'
      + '.kmenu .gm-c>#kgfx{flex:1 1 100%;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;padding:2px 10px}.kmenu #kgfx span{min-width:0;overflow:hidden;text-overflow:ellipsis}'
      + '@media (min-width:640px){#sheet.kfit .body.kmenu.gm{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;align-items:start}.kmenu.gm .kver{grid-column:1/3}.kmenu.gm .gm-g{margin-bottom:8px}}'
      + '@media (min-width:640px) and (max-height:480px){.kmenu.gm .kvol{margin:0!important}}.kmenu.gm .row button{min-height:40px}';
    document.head.appendChild(st);
  }
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const geraetZeile = e => { const d = e.d, a = []; if (d.kerne) a.push(tx('kerne').replace('{n}', d.kerne)); if (d.gb) a.push(tx('gb').replace('{n}', d.gb)); a.push(d.w + '×' + d.h); a.push(e.fps + ' FPS'); return a.join(' · '); };   // 31-WUNSCH2
  const label = () => tx('title') + ': ' + tx(choice) + (choice === 'auto' ? ' (' + tx(autoLv) + ')' : '');
  const satz = () => (choice === 'auto' ? tx('s_auto').replace('{s}', tx(autoLv)) : tx('s_' + choice));
  const seg = (id, werte, ist) => '<div class="gq-seg" data-o="' + id + '">' + werte.map(w => '<button type="button" class="' + (w === ist ? 'pri' : 'ghost') + '" data-w="' + w + '" aria-pressed="' + (w === ist) + '">' + esc(tx(id === 'lv' ? 'k_' + w : 'w_' + w)) + '</button>').join('') + '</div>';
  const zeile = (id, werte, ist) => '<div class="gq-z"><div><b>' + esc(tx('o_' + id)) + '</b><small>' + esc(tx('u_' + id)) + '</small></div>' + seg(id, werte, ist) + '</div>';
  function open() {
    css(); optApply(); const alt = document.getElementById('gq-card'), sc = alt ? alt.querySelector('.gq-b').scrollTop : 0; close(); const c = document.createElement('div'); c.id = 'gq-card'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', tx('title'));
    c.innerHTML = '<div class="gq-k"><canvas class="gq-v" id="gq-v" width="144" height="108" aria-hidden="true"></canvas><div class="gq-t"><h3>' + sym('grafik') + esc(tx('title')) + '</h3><p class="gq-s" id="gq-s">' + esc(satz()) + '</p></div></div>'
      + '<div class="gq-b">' + stilWahl('gq-st') + '<div class="gq-lv">' + seg('lv', ['auto'].concat(LV), choice) + '</div>'
      + zeile('hd', ['auto', 'an', 'aus'], opt.hd) + (window.G36 && t36 && t36.nebel ? zeile('nebel', ['auto', 'an', 'aus'], opt.nebel) : '') + (kannGlanz() ? zeile('glanz', ['an', 'aus'], glanzAn() ? 'an' : 'aus') : '') + zeile('dyn', ['an', 'aus'], dynOn ? 'an' : 'aus')
      + '</div><div class="gq-r"><button class="ghost" id="gq-emp" title="' + esc(letzte && letzte.d ? geraetZeile(letzte) : tx('d_emp')) + '">' + esc(tx('emp') + (letzte ? ': ' + tx(letzte.lv) : '')) + '</button><button class="pri" id="gq-ok">' + esc(tx('close')) + '</button></div>';
    document.body.appendChild(c); c.querySelector('.gq-b').scrollTop = sc;
    vorschau(c.querySelector('#gq-v'), { lv: level(), hd: opt.hd !== 'aus', nebel: nebelAn(), glanz: kannGlanz() && glanzAn() });
    c.querySelectorAll('[data-stil]').forEach(b => { b.onclick = () => { if (!setStil(b.dataset.stil)) return; c.querySelectorAll('button').forEach(q => { q.disabled = true; }); const u = c.querySelector('#gq-stu'); if (u) u.textContent = tx('st_l'); }; });   /* 57-STIL */
    c.querySelectorAll('.gq-seg button').forEach(b => { b.onclick = () => { const o = b.parentElement.dataset.o, w = b.dataset.w; if (o === 'lv') set(w); else if (o === 'dyn') dynSetzen(w === 'an'); else setOpt(o, w); open(); }; });
    { const em = c.querySelector('#gq-emp'); if (em) em.onclick = () => { if (messLauf) return; em.textContent = tx('mess'); em.disabled = true; empfKnopf(); }; }   // 31-WUNSCH2: Knopf „Empfohlen“ (2 s messen, dann Stufe setzen)
    c.querySelector('#gq-ok').onclick = () => { close(); try { window.ui && ui.menu && ui.menu(); } catch (e) { /* egal */ } };
  }
  function close() { const c = document.getElementById('gq-card'); if (c) c.remove(); }
  /* 48-FEHLER: Esc schließt das Blatt; geht ein anderes Fenster auf, schließt es sich */
  if (!MENUE) {
    addEventListener('keydown', e => { if (e.key !== 'Escape' || !document.getElementById('gq-card')) return; e.preventDefault(); e.stopImmediatePropagation(); close(); }, true);
    const F = ['sheet', 'sfb-panel', 'fi-card', 'nx-card', 'kdlg', 'k2brief', 'rp-card', 'bs-card', 'gb-card', 'dv-card', 'dv-code'], da = n => !!n && !n.hidden && n.getClientRects().length > 0;
    const start = () => new MutationObserver(L => { if (!document.getElementById('gq-card')) return; if (L.some(m => m.type === 'childList' ? [...m.addedNodes].some(n => F.includes(n.id) || (n.classList && n.classList.contains('dv-card'))) : F.includes(m.target.id) && m.attributeName === 'hidden' && da(m.target)) || F.some(i => i !== 'sheet' && da(document.getElementById(i))) || (window.ui && ui.open && da(document.getElementById('sheet')))) close(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    if (document.body) start(); else addEventListener('DOMContentLoaded', start);
  }

  /* ---------- 39-GRAFIK: dieselbe Auswahl im Startmenü (Einstellungen → Grafik), im Holz-Stil von menu.css ---------- */
  /* index.html lädt diese Datei mit window.GRAFIK_MENUE = true; menu.js ruft GRAFIK.menue({ lang, open, blip }) in applyLang. Hier wird nur gespeichert – das Spiel liest es beim Start. */
  let mApi = null;
  function cssM() { if (document.getElementById('gq-cssm')) return; const st = document.createElement('style'); st.id = 'gq-cssm';
    st.textContent = CSSST('#gfxHost .gqm-st', 'var(--brass)') + '#pGfx{width:min(94vw,560px)}#gfxHost .gqm-k{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;margin-bottom:8px}'
      + '#gfxHost .gq-v{display:block;width:144px;height:108px;image-rendering:pixelated;image-rendering:crisp-edges;border:2px solid var(--brass);border-radius:3px;box-shadow:0 3px 0 #0a0603;background:#252a52}'
      + '#gfxHost .gqm-s{margin:0;padding:6px 9px;background:#00000030;border:1px solid #4a3018;border-radius:3px;line-height:1.1;color:var(--ink)}'
      + '#gfxHost .seg{gap:4px}#gfxHost .seg button{min-width:0;flex:1 1 0;padding:2px 1px;white-space:nowrap;font-size:.95em;letter-spacing:0}html.big #gfxHost .seg button{font-size:.8em}#gfxHost .gqm-lv{margin-bottom:8px}'
      + '#gfxHost .rows{gap:6px}#gfxHost .row{min-height:52px;padding:3px 8px}#gfxHost .row label{flex:1 1 0;min-width:0}#gfxHost .row label b{display:block;font-weight:400;line-height:1}#gfxHost .row label small{display:block;font-size:.8em;line-height:1;opacity:.85;color:var(--ink);margin-top:2px}'
      + '#gfxHost .row .seg{flex:0 0 min(50%,236px)}#gfxHost .gqm-n{margin:6px 2px 0;font-size:.85em;opacity:.85}#gfxHost .gqm-r{display:flex;justify-content:space-between;gap:8px;margin-top:8px}#gfxHost .gqm-r .tog{white-space:nowrap}'
      + '@media (max-width:430px){#gfxHost .gqm-st .gq-stp button{gap:6px;padding:4px;font-size:16px;letter-spacing:0}#gfxHost .gqm-st .gq-stp img{width:52px;height:39px}}@media (max-width:400px){#gfxHost .gq-v{width:120px;height:90px}#gfxHost .row .seg{flex-basis:46%}}'  /* 58: „Gezeichnet“ ragte bei 390 px über den Knopf */
      + '@media (max-height:480px) and (min-width:600px){#pGfx{width:min(96vw,800px)}#pGfx h2{min-height:38px;margin-bottom:2px}#gfxHost{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:0 14px;align-items:start}#gfxHost .gqm-z{grid-column:2;grid-row:1/5;gap:4px}#gfxHost .row{min-height:48px;padding:1px 8px}#gfxHost .gqm-k{margin-bottom:6px}#gfxHost .gqm-lv{margin-bottom:4px}#gfxHost .gqm-n{margin-top:2px}#gfxHost .gqm-r{margin-top:4px}}';
    document.head.appendChild(st); }
  const segM = (id, werte, ist) => '<div class="seg" data-o="' + id + '">' + werte.map(w => '<button type="button" class="' + (w === ist ? 'on' : '') + '" data-w="' + w + '" aria-pressed="' + (w === ist) + '">' + esc(tx(id === 'lv' ? 'k_' + w : 'w_' + w)) + '</button>').join('') + '</div>';
  const zeileM = (id, werte, ist) => '<div class="row"><label><b>' + esc(tx('o_' + id)) + '</b><small>' + esc(tx('u_' + id)) + '</small></label>' + segM(id, werte, ist) + '</div>';
  function bauM() { const host = document.getElementById('gfxHost'); if (!host) return; cssM(); const sc = host.parentElement ? host.parentElement.scrollTop : 0;
    host.innerHTML = '<div class="gqm-k"><canvas class="gq-v" id="gq-v" width="144" height="108" aria-hidden="true"></canvas><p class="gqm-s" id="gq-s">' + esc(satz()) + '</p></div>' + stilWahl('gqm-st') + '<div class="gqm-lv">' + segM('lv', ['auto'].concat(LV), choice) + '</div>'
      + '<div class="rows gqm-z">' + zeileM('hd', ['auto', 'an', 'aus'], opt.hd) + zeileM('nebel', ['auto', 'an', 'aus'], opt.nebel) + (kannGlanz() ? zeileM('glanz', ['an', 'aus'], glanzAn() ? 'an' : 'aus') : '') + zeileM('dyn', ['an', 'aus'], dynOn ? 'an' : 'aus') + '</div>'
      + '<p class="note gqm-n">' + esc(tx('m_note')) + '</p><div class="gqm-r"><button class="tog" type="button" id="gq-emp">' + esc(tx('emp') + (letzte ? ': ' + tx(letzte.lv) : '')) + '</button><button class="tog on" type="button" id="gq-ok">' + esc(tx('close')) + '</button></div>';
    if (host.parentElement) host.parentElement.scrollTop = sc;
    vorschau(host.querySelector('#gq-v'), { lv: level(), hd: opt.hd !== 'aus', nebel: nebelAn(), glanz: kannGlanz() && glanzAn() });
    const ton = () => { try { mApi && mApi.blip && mApi.blip(); } catch (e) { /* egal */ } };
    host.querySelectorAll('[data-stil]').forEach(b => { b.onclick = () => { ton(); setStil(b.dataset.stil); bauM(); }; });   /* 57-STIL */
    host.querySelectorAll('.seg button').forEach(b => { b.onclick = () => { ton(); const o = b.parentElement.dataset.o, w = b.dataset.w; if (o === 'lv') set(w); else if (o === 'dyn') dynSetzen(w === 'an'); else setOpt(o, w); bauM(); knopfM(); }; });
    host.querySelector('#gq-emp').onclick = ev => { if (messLauf) return; ton(); ev.currentTarget.textContent = tx('mess'); ev.currentTarget.disabled = true; empfKnopf().then(() => { bauM(); knopfM(); }); };
    host.querySelector('#gq-ok').onclick = () => { ton(); try { mApi.open('pSet'); } catch (e) { /* egal */ } }; }
  function knopfM() { const b = document.getElementById('bGfx'); if (b) b.textContent = tx(choice); }
  function menue(api) { mApi = api || mApi; if (!mApi) return; mLang = mApi.lang || mLang; const row = document.getElementById('gfxRow'), b = document.getElementById('bGfx'), h = document.getElementById('hGfx'); if (!row || !b) return;
    row.querySelector('label').textContent = tx('title'); if (h) h.textContent = tx('title'); knopfM();
    if (!b._g) { b._g = 1; b.addEventListener('click', () => { try { mApi.blip && mApi.blip(); mApi.open('pGfx'); } catch (e) { /* egal */ } bauM(); }); }
    const p = document.getElementById('pGfx'); if (p && !p.hidden) bauM(); }

  /* ---------- 39-GRAFIK: Spielmenü in Gruppen ordnen (nur Ordnung – jeder Knopf und jede id bleibt) ---------- */
  /* ui.menu() baut wie bisher, andere Dateien hängen ihre Knöpfe wie bisher an (snd, kgfx, kmain …). Danach, noch vor dem nächsten Bild, wandern alle Knöpfe in vier Gruppen.
     Unbekannte Knöpfe landen in „Spiel“. „Neues Spiel“ tauscht beim Tippen den Inhalt seines Elternteils – deshalb bekommt es eine eigene Hülle. */
  const GRUPPEN = { ton: ['.kvol', '#snd'], grafik: ['#kgfx', '#kbigs', '#mo-fotob'], stadt: ['#kqm', '#kbes', '#kslot', '#newg', '#kmain'] };
  let mScroll = 0, mScrollT = 0;
  function ordnen() {
    const m = document.querySelector('#sheet .body.kmenu'); if (!m || m.classList.contains('gm')) return; css();
    const mk = k => { const g = document.createElement('div'); g.className = 'gm-g gm-' + k; g.innerHTML = '<div class="gm-h">' + sym(k) + '<span>' + esc(tx('g_' + k)) + '</span></div><div class="gm-c"></div>'; return g; };
    const G4 = { ton: mk('ton'), grafik: mk('grafik'), spiel: mk('spiel'), stadt: mk('stadt') }, C = k => G4[k].lastChild, ver = m.querySelector('.kver');
    for (const k in GRUPPEN) for (const s of GRUPPEN[k]) { const el = m.querySelector(s); if (!el) continue; if (s === '#newg') { const h = document.createElement('div'); h.className = 'gm-n'; h.appendChild(el); C(k).appendChild(h); } else C(k).appendChild(el); }
    { const sp = m.querySelector('#lde'); if (sp && sp.parentElement !== m) C('spiel').appendChild(sp.parentElement); }
    m.querySelectorAll(':scope > .row > button, :scope > button').forEach(b => C('spiel').appendChild(b));
    m.querySelectorAll(':scope > .row').forEach(r => { if (!r.children.length) r.remove(); else C('spiel').appendChild(r); });
    { const b = G4.grafik.querySelector('#kgfx'); if (b) b.innerHTML = '<span>' + esc(label()) + '</span>' + sym('pfeil'); }
    const ord = ['ton', 'grafik', 'spiel', 'stadt']; ord.forEach(k => { if (C(k).children.length) m.insertBefore(G4[k], ver || null); });
    m.classList.add('gm'); if (performance.now() - mScrollT < 900) m.scrollTop = mScroll;
    m.addEventListener('pointerdown', () => { mScroll = m.scrollTop; mScrollT = performance.now(); }, true); m.addEventListener('scroll', () => { mScroll = m.scrollTop; }, { passive: true });
  }
  // Haken im Spielmenü: Knopf „Grafik“ (bleibt id kgfx, hinter „Ton“ – daran hängen sich andere Dateien), danach ordnen
  function menuHook() {
    const snd = document.getElementById('snd'); if (!snd || document.getElementById('kgfx')) return;
    const b = document.createElement('button'); b.id = 'kgfx'; b.className = 'ghost'; b.textContent = label();
    b.onclick = () => { try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ } open(); };
    snd.insertAdjacentElement('afterend', b);
    Promise.resolve().then(() => { try { ordnen(); } catch (e) { console.error('GRAFIK', e); } });   /* nach allen Einhängern dieses Aufrufs, vor dem nächsten Bild */
  }
  window.GRAFIK = { get choice() { return choice; }, get level() { return level(); }, set, open, close, menuHook, levels: LV, P,
    empfehlen: empfKnopf, pruefen, get empf() { return letzte; },   /* 31-WUNSCH2 */
    get opt() { return { hd: opt.hd, nebel: opt.nebel, glanz: opt.glanz, nebelAn: nebelAn(), glanzAn: kannGlanz() && glanzAn(), kannGlanz: kannGlanz() }; }, setOpt, get stil() { return stil(); }, setStil, vorschau, ordnen, menue, get ruckel() { return { n: rSlow, gesagt: rGesagt, ruhig: quiet() }; },   /* 39-GRAFIK */
    get dyn() { return { on: dynOn, lvl: dynL, slow: dSlow, fast: dFast, since: dSince, lock: Math.max(0, Math.round(dLock - performance.now())) }; }, dynOff(v) { dynTestOff = !!v; if (v && dynL) dynSet(0); } };   // 31-PERF: dynOff nur für Prüfskripte (nicht gespeichert)
})();
