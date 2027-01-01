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
    const N = window.NAH, T = window.G36 && G36.teile; GQ.hd = opt.hd; GQ.nebel = nebelAn(); GQ.nebelAus = opt.nebel === 'aus';   /* 72-KLEIN: selbst abgeschaltet → auch kein alter Dunst */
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
  const SKEY = 'fogwick_stil', SBILD = { neu: 'data:image/webp;base64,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', klassisch: 'data:image/webp;base64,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' };
  const stilGemerkt = () => { try { return localStorage.getItem(SKEY) === 'klassisch' ? 'klassisch' : 'neu'; } catch (e) { return 'neu'; } };
  const stil = () => (!MENUE && window.FOGSTIL) || stilGemerkt();
  let stilLauf = false;
  function setStil(w) { if (stilLauf || (w !== 'neu' && w !== 'klassisch') || w === stil()) return false;
    if (!MENUE && window.G && G.started !== false && G.save) { stilLauf = true; let ok = true; try { const Q = window.FWSPEICHER, f0 = Q ? Q.stat.fehl : 0; G.save(true); ok = !Q || Q.stat.fehl === f0; } catch (e) { ok = false; } if (!ok) { stilLauf = false; hinweis(tx('st_f')); return false; } }
    try { localStorage.setItem(SKEY, w); } catch (e) { stilLauf = false; return false; }
    if (MENUE) return true;
    setTimeout(() => { const u = new URL(location.href); if (u.searchParams.has('stil')) { u.searchParams.delete('stil'); location.replace(u.href); } else location.reload(); }, 60); return true; }
  const stilWahl = kl => '<div class="' + kl + '"><b>' + esc(tx('st_t')) + '</b><div class="gq-stp">' + ['neu', 'klassisch'].map(w => '<button type="button" class="' + (w === stil() ? (kl === 'gqm-st' ? 'tog on' : 'pri') : (kl === 'gqm-st' ? 'tog' : 'ghost')) + '" data-stil="' + w + '" aria-pressed="' + (w === stil()) + '"><img alt="" width="72" height="54" src="' + SBILD[w] + '"><span>' + esc(tx('st_' + w)) + '</span></button>').join('') + '</div>' + (MENUE ? '' : '<small id="gq-stu">' + esc(tx('st_u')) + '</small>') + '</div>';
  const CSSST = (a, rand) => a + '{margin:0 0 8px}' + a + ' b{display:block;font-weight:400;font-size:18px;line-height:1.1;margin:0 0 3px}' + a + ' small{display:block;font-size:15px;line-height:1.05;opacity:.78;margin-top:4px}' + a + ' .gq-stp{display:flex;gap:8px}' + a + ' .gq-stp button{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:5px 6px;min-height:66px;text-align:left;font-size:18px;line-height:1.05}' + a + ' .gq-stp span{min-width:0;white-space:nowrap}' + a + ' .gq-stp img{flex:none;box-sizing:content-box;object-fit:none;width:72px;height:54px;image-rendering:pixelated;image-rendering:crisp-edges;border:2px solid ' + rand + ';border-radius:5px;box-sizing:content-box}'
    + '@media (max-width:480px){' + a + ' .gq-stp button{gap:6px;padding:4px}' + a + ' .gq-stp img{width:58px;height:50px}}@media (max-width:379px),(max-height:520px){' + a + ' .gq-stp button{gap:5px;padding:4px;font-size:16px}' + a + ' .gq-stp img{width:50px;height:45px}}';

  /* ---------- 39-GRAFIK: kleine gezeichnete Symbole ---------- */
  const SPAL = { N: '#4a2a12', n: '#b8783e', k: '#5a4632', b: '#5f9ac4', B: '#2c58b0', y: '#f6c843', Y: '#c9872a', g: '#6fb86a', G: '#2e7a44', r: '#c0492f', R: '#8a2a1c', w: '#fff6dc', s: '#9fd0e8', d: '#e9d3a0' };
  const SYM = {
    ton: ['....N.....', '...NN..b..', 'NNNnN...b.', 'NnnnN.b.b.', 'NnnnN.b.b.', 'NnnnN.b.b.', 'NNNnN...b.', '...NN..b..', '....N.....'],
    grafik: ['NNNNNNNNNN', 'NsssssyysN', 'NsssssyysN', 'NssssssssN', 'NsssGssssN', 'NssGGGsgsN', 'NsGGGGGggN', 'NGGGGGGGgN', 'NNNNNNNNNN'],
    spiel: ['...NN....', '.N.NN.N..', '..NnnN...', 'NNn..nNN.', 'NNn..nNN.', '..NnnN...', '.N.NN.N..', '...NN....'],
    stadt: ['....rr....', '...rrrr.N.', '..rrrrrrN.', '.rrrrrrrr.', 'RRRRRRRRRR', '.NddddddN.', '.NdydnndN.', '.NdddnndN.', '.NNNNNNNN.'],
    pfeilh: ['d...', 'dd..', 'ddd.', 'dddd', 'ddd.', 'dd..', 'd...'],   /* 65-EINST: heller Pfeil fürs dunkle Holz */
    zu: ['r.....r', 'rr...rr', '.rr.rr.', '..rrr..', '.rr.rr.', 'rr...rr', 'r.....r'],
    pfeil: ['N...', 'NN..', 'NNN.', 'NNNN', 'NNN.', 'NN..', 'N...'],
  };
  const symC = {};
  function sym(id, sc) { sc = sc || 2; const k = id + sc; if (!symC[k]) { const rows = SYM[id], w = Math.max.apply(null, rows.map(r => r.length)), c = document.createElement('canvas'); c.width = w * sc; c.height = rows.length * sc; const g = c.getContext('2d');
      rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = SPAL[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x * sc, y * sc, sc, sc); } } }); try { symC[k] = [c.toDataURL(), c.width, c.height]; } catch (e) { symC[k] = ['', c.width, c.height]; } }
    const s = symC[k]; return '<img class="gm-ico" alt="" width="' + s[1] + '" height="' + s[2] + '" src="' + s[0] + '">'; }

  /* ---------- 65-EINST: Vorschaubild = echte Spielgrafik (Dot's Diner, Abend nach Regen), mit dem Foto-Modus aufgenommen ---------- */
  /* Je ein Bogen für HD an (diner_fein) und aus (diner_grob), geladen erst, wenn das Fenster aufgeht. 4 Spalten = Stufen, Felder je 192×144, alle punktgenau deckungsgleich:
     Zeile 0 Bild (Niedrig ganz, jede weitere Stufe nur was dazukommt) · 1 Glanz · 2 Bodennebel · 3 / 4 Zeichenstil „Klassisch“ ohne / mit Nebel (nur andere Punkte). */
  const VB = {}, VORT = (() => { try { return new URL('../../img/grafik/', document.currentScript.src).href; } catch (e) { return '../img/grafik/'; } })(), VVER = (/[?&]v=[^&]+/.exec((document.currentScript && document.currentScript.src) || '') || [''])[0].replace('&', '?');
  function bogen(n) { let b = VB[n]; if (!b) { b = VB[n] = new Image(); b.addEventListener('error', () => { delete VB[n]; }); b.src = VORT + 'diner_' + n + '.webp' + VVER; } return b; }
  function vorschau(cv, o) {
    const W = 192, H = 144, n = o.hd ? 'fein' : 'grob', b = bogen(n); if (cv.width !== W) { cv.width = W; cv.height = H; }
    if (!b.complete || !b.naturalWidth) { b.addEventListener('load', () => { if (cv.isConnected) vorschau(cv, o); }, { once: true }); return; }
    const g = cv.getContext('2d'), s = Math.max(0, LV.indexOf(o.lv)), feld = (x, y) => g.drawImage(b, x * W, y * H, W, H, 0, 0, W, H); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
    for (let i = 0; i <= s; i++) feld(i, 0); if (o.glanz) feld(s, 1); if (o.nebel) feld(s, 2); if (o.stil === 'klassisch') feld(s, o.nebel ? 4 : 3);
    g.drawImage(cv, 183, 84, 5, 28, 187, 84, 5, 28);   /* angeschnittenes Neonschild am rechten Rand überdecken */
    bogen(o.hd ? 'grob' : 'fein'); }   /* der andere Bogen kommt gleich nach, dann springt der HD-Schalter sofort um */
  const vorschauJetzt = cv => vorschau(cv, { lv: level(), hd: opt.hd !== 'aus', nebel: nebelAn(), glanz: kannGlanz() ? glanzAn() : MENUE, stil: stil() });   /* Startmenü vor dem ersten Spiel: Glanz ist von selbst an */

  /* ---------- 39-GRAFIK: Grafik-Blatt (Stadt bleibt sichtbar: Handy hoch = Blatt von unten, quer und PC = seitlich) ---------- */
  function css() {
    if (document.getElementById('gq-css')) return; const st = document.createElement('style'); st.id = 'gq-css';
    st.textContent = CSSST('#gq-card .gq-st', 'var(--wood,#8a5228)') + '#gq-card .gq-st{margin-top:8px}' + '#gq-card{position:fixed;z-index:70;box-sizing:border-box;display:flex;flex-direction:column;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #4a2a12,inset 0 3px 0 #fffbe9,0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:8px 10px 10px;color:var(--ink,#4a2a12);font:17px/1.2 Jx,Px,ui-monospace,monospace;touch-action:manipulation}'
      + '#gq-card{left:max(6px,env(safe-area-inset-left));right:max(6px,env(safe-area-inset-right));bottom:calc(env(safe-area-inset-bottom) + 8px);max-height:55vh}'
      + '@media (min-aspect-ratio:1/1){#gq-card{left:auto;right:max(10px,env(safe-area-inset-right));top:calc(env(safe-area-inset-top) + 64px);bottom:auto;width:420px;max-height:calc(100vh - 76px)}}'
      + '@media (min-aspect-ratio:1/1) and (max-height:520px){#gq-card{top:calc(env(safe-area-inset-top) + 58px);bottom:calc(env(safe-area-inset-bottom) + 6px);max-height:none;width:340px;padding-top:6px}body #gq-card .gq-v{width:144px;height:108px}body #gq-card h3{font-size:19px;margin-bottom:3px}body #gq-card .gq-s{font-size:15px;padding:3px 6px}body #gq-card .gq-lv{margin:6px 0 2px}body #gq-card .gq-r{margin-top:0;padding:6px 0 8px;position:sticky;bottom:0;z-index:2;background:#f1dcab;box-shadow:0 -2px 0 #e3c995}body #gq-card{display:block;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding-bottom:0}body #gq-card .gq-b{overflow:visible}}'
      + '@media (max-aspect-ratio:1/1),(max-height:520px){body:has(#gq-card) #dock{visibility:hidden}}'   /* wie bei jedem Fenster am Handy: die Knopfleiste liegt sonst unter dem Blatt */
      + '#gq-card .gq-b{overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;min-height:0;flex:1 1 auto;margin:0 -4px;padding:0 4px}'
      + '#gq-card .gq-k,#gq-card .gq-lv{flex:none}#gq-card .gq-b .gq-z:first-child{border-top:0}#gq-card .gq-k{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;align-items:stretch}#gq-card .gq-v{display:block;box-sizing:content-box;object-fit:none;object-position:40% 0;align-self:start;width:192px;height:144px;image-rendering:pixelated;image-rendering:crisp-edges;border:3px solid var(--wood,#8a5228);border-radius:8px;box-shadow:0 0 0 2px #4a2a12,0 3px 0 rgba(45,22,6,.35);background:#1d2430}'
      + '#gq-card .gq-t{display:flex;flex-direction:column;min-width:0}#gq-card h3{display:flex;align-items:center;gap:7px;margin:1px 0 5px;font-size:22px;line-height:1;font-weight:400}#gq-card .gm-ico,.kmenu .gm-ico{image-rendering:pixelated;image-rendering:crisp-edges;flex:none}'
      + '#gq-card .gq-s{margin:0;font-size:17px;line-height:1.12;background:#fff6da;border:2px solid #dcc08a;border-radius:8px;padding:5px 7px;flex:1 1 auto}#gq-card .gq-s b{font-weight:600;color:#7a4a10}'
      + '#gq-card .gq-seg{display:flex}#gq-card .gq-seg button{flex:1 1 0;min-width:0;min-height:40px;padding:0 2px;border-radius:0;margin-left:-2px;font-size:17px;line-height:1;white-space:nowrap}#gq-card .gq-seg button:first-child{margin-left:0;border-radius:9px 0 0 9px}#gq-card .gq-seg button:last-child{border-radius:0 9px 9px 0}'
      + '#gq-card .gq-seg button.pri{position:relative;z-index:1}#gq-card .gq-seg button:not(.pri){color:#6b4423}#gq-card .gq-lv{margin:9px 0 4px}'
      + '#gq-card .gq-z{display:grid;grid-template-columns:minmax(0,1fr) 168px;gap:8px;align-items:center;min-height:44px;padding:3px 0;border-top:2px solid #e3c995}#gq-card .gq-z b{display:block;font-weight:400;font-size:18px;line-height:1.05}#gq-card .gq-z small{display:block;font-size:15px;line-height:1.05;opacity:.78}'
      + '#gq-card .gq-r{display:flex;justify-content:space-between;gap:8px;margin-top:8px;flex:none}#gq-card .gq-r button{min-height:42px;white-space:nowrap;padding:2px 12px;font-size:18px}#gq-card #gq-ok{min-width:104px}'
      + '@media (max-width:480px){#gq-card .gq-v{width:160px;height:126px}}@media (max-aspect-ratio:1/1) and (max-height:700px){#gq-card{max-height:66vh}}@media (max-width:379px){#gq-card .gq-v{width:136px;height:108px}#gq-card .gq-z{grid-template-columns:minmax(0,1fr) 150px}#gq-card .gq-seg button{font-size:16px}}'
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
    c.innerHTML = '<div class="gq-k"><canvas class="gq-v" id="gq-v" width="192" height="144" aria-hidden="true"></canvas><div class="gq-t"><h3>' + sym('grafik') + esc(tx('title')) + '</h3><p class="gq-s" id="gq-s">' + esc(satz()) + '</p></div></div>'
      + '<div class="gq-b">' + stilWahl('gq-st') + '<div class="gq-lv">' + seg('lv', ['auto'].concat(LV), choice) + '</div>'
      + zeile('hd', ['auto', 'an', 'aus'], opt.hd) + (window.G36 && t36 && t36.nebel ? zeile('nebel', ['auto', 'an', 'aus'], opt.nebel) : '') + (kannGlanz() ? zeile('glanz', ['an', 'aus'], glanzAn() ? 'an' : 'aus') : '') + zeile('dyn', ['an', 'aus'], dynOn ? 'an' : 'aus')
      + '</div><div class="gq-r"><button class="ghost" id="gq-emp" title="' + esc(letzte && letzte.d ? geraetZeile(letzte) : tx('d_emp')) + '">' + esc(tx('emp') + (letzte ? ': ' + tx(letzte.lv) : '')) + '</button><button class="pri" id="gq-ok">' + esc(tx('close')) + '</button></div>';
    document.body.appendChild(c); c.querySelector('.gq-b').scrollTop = sc;
    vorschauJetzt(c.querySelector('#gq-v'));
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
      + '#gfxHost .gq-v{display:block;box-sizing:content-box;object-fit:none;object-position:40% 0;width:192px;height:144px;image-rendering:pixelated;image-rendering:crisp-edges;border:2px solid var(--brass);border-radius:3px;box-shadow:0 3px 0 #0a0603;background:#1d2430}'
      + '#gfxHost .gqm-s{margin:0;padding:6px 9px;background:#00000030;border:1px solid #4a3018;border-radius:3px;line-height:1.1;color:var(--ink)}'
      + '#gfxHost .seg{gap:4px}#gfxHost .seg button{min-width:0;flex:1 1 0;padding:2px 1px;white-space:nowrap;font-size:.95em;letter-spacing:0}html.big #gfxHost .seg button{font-size:.8em}#gfxHost .gqm-lv{margin-bottom:8px}'
      + '#gfxHost .rows{gap:6px}#gfxHost .row{min-height:52px;padding:3px 8px}#gfxHost .row label{flex:1 1 0;min-width:0}#gfxHost .row label b{display:block;font-weight:400;line-height:1}#gfxHost .row label small{display:block;font-size:.8em;line-height:1;opacity:.85;color:var(--ink);margin-top:2px}'
      + '#gfxHost .row .seg{flex:0 0 min(50%,236px)}#gfxHost .gqm-n{margin:6px 2px 0;font-size:.85em;opacity:.85}#gfxHost .gqm-r{display:flex;justify-content:space-between;gap:8px;margin-top:8px}#gfxHost .gqm-r .tog{white-space:nowrap}'
      + '@media (max-width:430px){#gfxHost .gqm-st .gq-stp button{gap:6px;padding:4px;font-size:16px;letter-spacing:0}#gfxHost .gqm-st .gq-stp img{width:50px;height:45px}}@media (max-width:480px){#gfxHost .gq-v{width:160px;height:126px}}@media (max-width:400px){#gfxHost .gq-v{width:144px;height:126px}#gfxHost .row .seg{flex-basis:46%}}'  /* 58: „Gezeichnet“ ragte bei 390 px über den Knopf */
      + '@media (max-height:480px) and (min-width:600px){#pGfx{width:min(96vw,800px)}#pGfx h2{min-height:38px;margin-bottom:2px}#gfxHost{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:0 14px;align-items:start}#gfxHost .gqm-z{grid-column:2;grid-row:1/5;gap:4px}#gfxHost .row{min-height:48px;padding:1px 8px}#gfxHost .gqm-k{margin-bottom:6px}#gfxHost .gqm-lv{margin-bottom:4px}#gfxHost .gqm-n{margin-top:2px}#gfxHost .gqm-r{margin-top:4px;grid-column:2;grid-row:4}#gfxHost .gqm-z{grid-row:1/4}#gfxHost .gqm-n{grid-column:1;grid-row:4}#gfxHost .gq-v{width:144px;height:108px}#gfxHost .gqm-st{margin-bottom:5px}#gfxHost .gqm-st .gq-stp button{min-height:54px;padding:2px 4px}#pGfx.panel{padding-bottom:8px}}';
    document.head.appendChild(st); }
  const segM = (id, werte, ist) => '<div class="seg" data-o="' + id + '">' + werte.map(w => '<button type="button" class="' + (w === ist ? 'on' : '') + '" data-w="' + w + '" aria-pressed="' + (w === ist) + '">' + esc(tx(id === 'lv' ? 'k_' + w : 'w_' + w)) + '</button>').join('') + '</div>';
  const zeileM = (id, werte, ist) => '<div class="row"><label><b>' + esc(tx('o_' + id)) + '</b><small>' + esc(tx('u_' + id)) + '</small></label>' + segM(id, werte, ist) + '</div>';
  function bauM() { const host = document.getElementById('gfxHost'); if (!host) return; cssM(); const sc = host.parentElement ? host.parentElement.scrollTop : 0;
    host.innerHTML = '<div class="gqm-k"><canvas class="gq-v" id="gq-v" width="192" height="144" aria-hidden="true"></canvas><p class="gqm-s" id="gq-s">' + esc(satz()) + '</p></div>' + stilWahl('gqm-st') + '<div class="gqm-lv">' + segM('lv', ['auto'].concat(LV), choice) + '</div>'
      + '<div class="rows gqm-z">' + zeileM('hd', ['auto', 'an', 'aus'], opt.hd) + zeileM('nebel', ['auto', 'an', 'aus'], opt.nebel) + (kannGlanz() ? zeileM('glanz', ['an', 'aus'], glanzAn() ? 'an' : 'aus') : '') + zeileM('dyn', ['an', 'aus'], dynOn ? 'an' : 'aus') + '</div>'
      + '<p class="note gqm-n">' + esc(tx('m_note')) + '</p><div class="gqm-r"><button class="tog" type="button" id="gq-emp">' + esc(tx('emp') + (letzte ? ': ' + tx(letzte.lv) : '')) + '</button><button class="tog on" type="button" id="gq-ok">' + esc(tx('close')) + '</button></div>';
    if (host.parentElement) host.parentElement.scrollTop = sc;
    vorschauJetzt(host.querySelector('#gq-v'));
    const ton = () => { try { mApi && mApi.blip && mApi.blip(); } catch (e) { /* egal */ } };
    host.querySelectorAll('[data-stil]').forEach(b => { b.onclick = () => { ton(); setStil(b.dataset.stil); bauM(); }; });   /* 57-STIL */
    host.querySelectorAll('.seg button').forEach(b => { b.onclick = () => { ton(); const o = b.parentElement.dataset.o, w = b.dataset.w; if (o === 'lv') set(w); else if (o === 'dyn') dynSetzen(w === 'an'); else setOpt(o, w); bauM(); knopfM(); }; });
    host.querySelector('#gq-emp').onclick = ev => { if (messLauf) return; ton(); ev.currentTarget.textContent = tx('mess'); ev.currentTarget.disabled = true; empfKnopf().then(() => { bauM(); knopfM(); }); };
    host.querySelector('#gq-ok').onclick = () => { ton(); try { mApi.open('pSet'); } catch (e) { /* egal */ } }; }
  function knopfM() { const b = document.getElementById('bGfx'); if (b) b.innerHTML = '<span>' + esc(label()) + '</span>' + sym('pfeilh'); }   /* 65-EINST: wie der Grafik-Knopf im Spielmenü */
  function menue(api) { mApi = api || mApi; if (!mApi) return; mLang = mApi.lang || mLang; const row = document.getElementById('gfxRow'), b = document.getElementById('bGfx'), h = document.getElementById('hGfx'); if (!row || !b) return;
    document.querySelectorAll('#pSet [data-g]').forEach(e => { e.innerHTML = '<i>' + sym(e.dataset.g) + '</i><span>' + esc(tx('g_' + e.dataset.g)) + '</span>'; });   /* 65-EINST: Gruppen wie im Spielmenü */
    if (h) h.textContent = tx('title'); knopfM();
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
