// dev.js – Entwickler-Menü (nur zum Testen)
// Freischalten: Spielmenü → „Code eingeben“ → nebel1985 (merkt sich localStorage fogwick_dev=1).
// Arbeitet nur über vorhandene Schnittstellen (G, SIM, G.S, GEBIET, FUND, STORY, GRAFIK, ui). Keine fremde Datei wird geändert:
// der Knopf im Spielmenü entsteht, indem ui.menu() umhüllt wird (gleiches Muster wie GRAFIK.menuHook).
// Test-Stadt: eigener Speicherplatz. Solange fogwick_dev_test=1 gilt, liest/schreibt das Spiel „fogwick_v1“ in Wahrheit unter
// „fogwick_test_v1“ – der normale Spielstand bleibt unberührt (zusätzlich Sicherung „fogwick_v1_backup“).
(() => {
  if (window.FOGWICK_DEMO) return;   // DEMO: kein Entwickler-Menü in der Demo
  const CODE = 'nebel1985', K_ON = 'fogwick_dev', K_TEST = 'fogwick_dev_test', K_FPS = 'fogwick_dev_fps', K_ALL = 'fogwick_dev_all';
  const SAVE = 'fogwick_v1', SAVE_OLD = 'misthollow85_v1', TSAVE = 'fogwick_test_v1', TOLD = 'fogwick_test_old', BACKUP = 'fogwick_v1_backup';
  const SP = Storage.prototype, oGet = SP.getItem, oSet = SP.setItem, oDel = SP.removeItem;
  const rGet = k => { try { return oGet.call(localStorage, k); } catch (e) { return null; } };
  const rSet = (k, v) => { try { oSet.call(localStorage, k, v); return true; } catch (e) { return false; } };
  const rDel = k => { try { oDel.call(localStorage, k); } catch (e) { /* egal */ } };
  const testOn = () => rGet(K_TEST) === '1';
  // Umleitung hängt am Zustand dieser Sitzung (nicht am Merker): so landet auch das letzte Speichern beim Neuladen nie im normalen Spielstand
  let TM = testOn() && rGet(K_ON) === '1';

  // ---------- eigener Speicherplatz für die Test-Stadt ----------
  const mapK = (st, k) => { if (st !== localStorage || !TM) return k; return k === SAVE ? TSAVE : k === SAVE_OLD ? TOLD : k; };
  SP.getItem = function (k) { return oGet.call(this, mapK(this, k)); };
  SP.setItem = function (k, v) { return oSet.call(this, mapK(this, k), v); };
  SP.removeItem = function (k) { return oDel.call(this, mapK(this, k)); };

  // ---------- Texte ----------
  const TX = {
    de: {
      code: 'Code eingeben', codeT: 'Code eingeben', codeP: 'Code', ok: 'OK', cancel: 'Abbrechen', wrong: 'Dieser Code passt nicht.', unlocked: 'Entwickler-Menü freigeschaltet!',
      dev: 'Entwickler', devTest: 'Entwickler (Test-Stadt)', title: 'Entwickler-Menü', close: 'Fertig',
      s_kreativ: 'Kreativmodus', krNeu: 'Kreativmodus: neue Stadt', krWeiter: 'Kreativstadt fortsetzen', krAsk: 'Ersetzt deine Kreativstadt! Nochmal tippen', krW: 'Eigene Stadt zum Bauen für Bilder: alles gratis und offen, keine Aufgaben, Zeitsprünge. Eigener Spielstand – deine normalen Städte bleiben unberührt.', krJetzt: 'Du bist gerade im Kreativmodus.', krRaus: 'Zurück zum normalen Spiel',   /* 34-KREATIV */
      s_money: 'Geld & Stimmung', s_land: 'Land & Gebäude', s_people: 'Einwohner', s_city: 'Großstadt-Test', s_time: 'Zeit', s_story: 'Geschichte', s_view: 'Anzeige', s_off: 'Entwickler',
      gold: '+{n} G', fame: 'Ansehen +50', herz: 'Herz auf 100 %', areas: 'Alle Gebiete freischalten', allB: 'Alle Gebäude freischalten', allBOff: 'Gebäude-Sperren wieder an',
      pop: '+{n} Zuzügler', city: 'Großstadt erzeugen', cityWarn: 'Erzeugt eine große Teststadt (×1 ≈ 160 Gebäude / 300 Einwohner) in einem eigenen Test-Spielstand. Dein normaler Spielstand wird nicht überschrieben (Sicherung: fogwick_v1_backup).',
      cityAsk: 'Wirklich? Tippe nochmal zum Bestätigen.', restore: 'Normalen Spielstand wiederherstellen', testNow: 'Gerade läuft der TEST-Spielstand.',
      sp10: 'Tempo 10×', sp30: 'Tempo 30×', sp1: 'Tempo 1×', night: 'Nächste Nacht', morning: 'Nächster Morgen', month: 'Nächster Monat',
      skip1: 'Kapitel 1 überspringen', skip3: 'Kapitel 3 starten', k3next: 'Kapitel 3: Aufgabe erfüllen', t_skip3: 'Kapitel 3, Aufgabe {n}', t_k3no: 'Kapitel 3 läuft nicht', /* 29-DEVENDE */ skipAll: 'Story komplett überspringen → Endlos-Modus', skipAllAsk: 'Wirklich? Unumkehrbar für diesen Spielstand – nochmal tippen', t_skipAll: 'Story übersprungen – Endlos-Modus läuft', t_skipAllDone: 'Die Story ist schon fertig – Endlos-Modus läuft',   /* K3-P1 */ wilma: 'Wilma erscheinen lassen', fund: 'Zufälliges Fundstück',
      fps: 'FPS-Zähler', on: 'an', offW: 'aus', gfx: 'Grafik erzwingen', auto: 'Auto', low: 'Niedrig', mid: 'Mittel', high: 'Hoch', ultra: 'Ultra',
      devOff: 'Entwickler aus (sperren)',
      t_gold: '+{n} G gutgeschrieben', t_fame: 'Ansehen +50', t_herz: 'Herz des Tals: 100 %', t_areas: '{n} Gebiete freigeschaltet', t_areasNone: 'Alles schon offen', t_hill: 'Die Sternwarte öffnet sich erst in Kapitel 2 – bleibt zu.',
      t_allB: 'Alle Gebäude baubar (bis zum Neuladen bzw. bis „Sperren an“)', t_allBOff: 'Gebäude-Sperren wieder aktiv',
      t_pop: '{n} Leute eingezogen', t_popH: ' · {h} Häuser gebaut', t_popNone: 'Kein Platz mehr für neue Häuser gefunden',
      t_speed: 'Tempo {n}×', t_night: 'Es ist Nacht (22:30)', t_morning: 'Guten Morgen! Tag {d}', t_month: 'Neuer Monat beginnt', t_dlg: 'Erst das offene Fenster schließen',
      t_skip1: 'Kapitel 1 übersprungen', t_skip1Done: 'Kapitel 1 ist schon geschafft', t_wilma: 'Wilma ist da', t_fund: 'Fundstück ausgelöst', t_fundNone: 'Alle Fundstücke sind schon gefunden',
      t_fps: 'FPS-Zähler {s}', t_gfx: 'Grafik: {s}', t_off: 'Entwickler-Menü gesperrt', t_city: 'Großstadt fertig: {b} Gebäude, {p} Einwohner', t_cityBusy: 'Großstadt wird gebaut …',
      t_cityFull: 'Karte voll: {b} Gebäude / {p} Einwohner', t_cityBig: 'Stadt zu groß zum Speichern – bleibt nur bis zum Neuladen.', t_pB: '{n} Gebäude …', t_pV: 'Bild wird aufgebaut …', t_pP: '{n} Einwohner …', fac: 'Großstadt ×{n}',
      s_bench: 'Belastungstest', bench: 'Belastungstest starten', benchCmp: 'Test: Grafik hoch + niedrig', benchW: 'Läuft ca. 4 Min. von selbst (Vergleich ca. 8 Min.). Vorher Bildschirmaufnahme starten. Dein Spielstand wird nicht verändert.',   // BENCH
      t_test: 'TEST-Spielstand (Großstadt) aktiv – im Entwickler-Menü zurück zum normalen Spielstand.', t_restore: 'Normaler Spielstand wird geladen …',
    },
    en: {
      code: 'Enter code', codeT: 'Enter code', codeP: 'Code', ok: 'OK', cancel: 'Cancel', wrong: 'That code doesn\u2019t fit.', unlocked: 'Developer menu unlocked!',
      dev: 'Developer', devTest: 'Developer (test town)', title: 'Developer menu', close: 'Done',
      s_kreativ: 'Creative mode', krNeu: 'Creative mode: new town', krWeiter: 'Continue creative town', krAsk: 'Replaces your creative town! Tap again', krW: 'A town of its own to build for pictures: everything free and open, no tasks, time jumps. Separate save – your normal towns stay untouched.', krJetzt: 'You are in creative mode right now.', krRaus: 'Back to the normal game',   /* 34-KREATIV */
      s_money: 'Money & mood', s_land: 'Land & buildings', s_people: 'Residents', s_city: 'Big city test', s_time: 'Time', s_story: 'Story', s_view: 'Display', s_off: 'Developer',
      gold: '+{n} G', fame: 'Renown +50', herz: 'Heart to 100 %', areas: 'Unlock all areas', allB: 'Unlock all buildings', allBOff: 'Building locks back on',
      pop: '+{n} newcomers', city: 'Generate big city', cityWarn: 'Builds a large test town (×1 ≈ 160 buildings / 300 residents) in a separate test save. Your normal save is not overwritten (backup: fogwick_v1_backup).',
      cityAsk: 'Sure? Tap again to confirm.', restore: 'Restore normal save', testNow: 'The TEST save is running right now.',
      sp10: 'Speed 10×', sp30: 'Speed 30×', sp1: 'Speed 1×', night: 'Next night', morning: 'Next morning', month: 'Next month',
      skip1: 'Skip chapter 1', skip3: 'Start chapter 3', k3next: 'Chapter 3: complete task', t_skip3: 'Chapter 3, task {n}', t_k3no: 'Chapter 3 is not running', /* 29-DEVENDE */ skipAll: 'Skip whole story → Endless', skipAllAsk: 'Sure? Cannot be undone for this save – tap again', t_skipAll: 'Story skipped – endless mode is on', t_skipAllDone: 'The story is already finished – endless mode is on',   /* K3-P1 */ wilma: 'Make Wilma appear', fund: 'Random find',
      fps: 'FPS counter', on: 'on', offW: 'off', gfx: 'Force graphics', auto: 'Auto', low: 'Low', mid: 'Medium', high: 'High', ultra: 'Ultra',
      devOff: 'Developer off (lock)',
      t_gold: '+{n} G added', t_fame: 'Renown +50', t_herz: 'Heart of the Valley: 100 %', t_areas: '{n} areas unlocked', t_areasNone: 'Everything is open already', t_hill: 'The observatory only opens in chapter 2 – stays closed.',
      t_allB: 'All buildings available (until reload or “locks on”)', t_allBOff: 'Building locks active again',
      t_pop: '{n} people moved in', t_popH: ' · {h} houses built', t_popNone: 'No room left for new houses',
      t_speed: 'Speed {n}×', t_night: 'It is night (10:30 pm)', t_morning: 'Good morning! Day {d}', t_month: 'A new month begins', t_dlg: 'Close the open window first',
      t_skip1: 'Chapter 1 skipped', t_skip1Done: 'Chapter 1 is already complete', t_wilma: 'Wilma is here', t_fund: 'Find triggered', t_fundNone: 'All finds have been found',
      t_fps: 'FPS counter {s}', t_gfx: 'Graphics: {s}', t_off: 'Developer menu locked', t_city: 'Big city ready: {b} buildings, {p} residents', t_cityBusy: 'Building the big city …',
      t_cityFull: 'Map full: {b} buildings / {p} residents', t_cityBig: 'Town too big to save – lasts only until reload.', t_pB: '{n} buildings …', t_pV: 'Drawing the town …', t_pP: '{n} residents …', fac: 'Big city ×{n}',
      s_bench: 'Stress test', bench: 'Start stress test', benchCmp: 'Test: graphics high + low', benchW: 'Runs about 4 min on its own (comparison about 8 min). Start screen recording first. Your save is not changed.',   // BENCH
      t_test: 'TEST save (big city) active – go back to your normal save in the developer menu.', t_restore: 'Loading your normal save …',
    },
  };
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const tx = (k, o) => { let s = TX[L()][k] || TX.de[k] || k; for (const q in (o || {})) s = s.split('{' + q + '}').join(o[q]); return s; };
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, L() === 'en' ? ',' : '.');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = () => window.G && G.S;
  const toast = s => { try { window.ui && ui.toast && ui.toast(s); } catch (e) { /* egal */ } };
  const upd = () => { try { window.ui && ui.update && ui.update(); } catch (e) { /* egal */ } };
  const isOn = () => rGet(K_ON) === '1';

  // ---------- Aussehen (Holz & Papier wie die anderen Karten) ----------
  function css() {
    if (document.getElementById('dv-css')) return; const st = document.createElement('style'); st.id = 'dv-css';
    st.textContent = '.dv-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(94vw,460px);max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);display:flex;flex-direction:column;z-index:75;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,4,.45);padding:10px 12px;color:var(--ink,#3a2410);box-sizing:border-box;font-family:inherit}'
      + '.dv-card h3{margin:0 0 6px;font-size:22px;font-weight:400;line-height:1.1;color:var(--brass-hi,#7a4a10);flex:none}'
      + '.dv-card .dv-l{overflow-y:auto;overflow-x:hidden;flex:1 1 auto;min-height:0;padding-right:2px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
      + '.dv-card h4{margin:8px 0 4px;font-size:15px;font-weight:400;color:var(--wood,#8a5228);border-bottom:2px dashed rgba(138,82,40,.35);padding-bottom:2px}'
      + '.dv-card .dv-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}'
      + '.dv-card button{min-height:40px;font-family:inherit;font-size:15px;line-height:1.1;padding:4px 6px;white-space:normal;overflow-wrap:anywhere}'
      + '.dv-card button.on{outline:3px solid var(--wood,#8a5228);outline-offset:-3px}'
      + '.dv-card .dv-w{font-size:13px;line-height:1.2;margin:2px 0 5px;opacity:.85}.dv-card .dv-t{font-size:14px;margin:2px 0 5px;color:var(--red,#b0301c)}'
      + '.dv-card .dv-r{display:flex;justify-content:flex-end;gap:8px;margin-top:8px;flex:none}.dv-card .dv-r button{min-width:96px;min-height:42px}'
      + '.dv-card input{width:100%;box-sizing:border-box;font-family:inherit;font-size:20px;padding:6px 8px;border:3px solid var(--wood,#8a5228);border-radius:8px;background:#fffaf0;color:inherit}'
      + '.dv-card .dv-msg{min-height:18px;font-size:14px;color:var(--red,#b0301c);margin-top:4px}'
      + '.dv-bar{height:16px;border:3px solid var(--wood,#8a5228);border-radius:8px;background:#fffaf0;overflow:hidden;margin:6px 0}.dv-bar i{display:block;height:100%;width:0;background:linear-gradient(#ffd27a,#d99a2b)}'
      + '#dv-fps{position:fixed;right:6px;bottom:calc(env(safe-area-inset-bottom) + 6px);z-index:74;pointer-events:none;font:13px/1 monospace;background:rgba(30,15,4,.72);color:#ffe9a0;padding:3px 6px;border-radius:6px}'
      + '@media (max-height:500px){.dv-card{width:min(96vw,760px)}.dv-card .dv-g{grid-template-columns:repeat(4,minmax(0,1fr))}.dv-card h3{font-size:19px;margin-bottom:2px}.dv-card h4{margin:5px 0 3px}}'
      + '@media (min-width:700px) and (min-height:501px){.dv-card{width:min(92vw,560px)}.dv-card .dv-g{grid-template-columns:repeat(3,minmax(0,1fr))}}';
    document.head.appendChild(st);
  }
  function close() { for (const id of ['dv-code', 'dv-card']) { const c = document.getElementById(id); if (c) c.remove(); } }
  function card(id, html) {
    css(); close(); try { window.ui && ui.close && ui.close(); } catch (e) { /* egal */ }
    const c = document.createElement('div'); c.id = id; c.className = 'dv-card'; c.innerHTML = html; document.body.appendChild(c);
    for (const ev of ['pointerdown', 'wheel', 'touchstart']) c.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    return c;
  }
  const backToMenu = () => { close(); try { window.ui && ui.menu && ui.menu(); } catch (e) { /* egal */ } };

  // ---------- Code eingeben ----------
  function codeDlg() {
    const c = card('dv-code', '<h3>' + esc(tx('codeT')) + '</h3><input id="dv-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(tx('codeP')) + '"><div class="dv-msg" id="dv-msg"></div>'
      + '<div class="dv-r"><button class="ghost" id="dv-no">' + esc(tx('cancel')) + '</button><button class="pri" id="dv-ok">' + esc(tx('ok')) + '</button></div>');
    c.style.top = '30%';
    const inp = c.querySelector('#dv-in');
    const go = () => { if (inp.value.trim().toLowerCase() === CODE) { rSet(K_ON, '1'); toast(tx('unlocked')); open(); } else { c.querySelector('#dv-msg').textContent = tx('wrong'); inp.select(); } };
    c.querySelector('#dv-ok').onclick = go; c.querySelector('#dv-no').onclick = backToMenu;
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') backToMenu(); });
    inp.addEventListener('keyup', e => e.stopPropagation());
    setTimeout(() => { try { inp.focus(); } catch (e) { /* egal */ } }, 50);
  }

  // ---------- Funktionen ----------
  function addGold(n) { const s = S(); if (!s) return; s.gold += n; upd(); toast(tx('t_gold', { n: fmt(n) })); }
  function addFame() { const s = S(); if (!s) return; try { G.debug.fame(50, 'dev'); } catch (e) { s.ansehen += 50; } upd(); toast(tx('t_fame')); }
  function fullHerz() { const s = S(); if (!s) return; for (const p of s.people) { p.mood = Math.max(p.mood || 0, 6); } s.herz = 100; upd(); toast(tx('t_herz')); }   // Herz folgt danach wieder der echten Stimmung

  function allAreas() {
    const s = S(); if (!s || !window.GEBIET) return; let n = 0, hill = false;
    while (s.ring < 2 && G.RING_COST) { const c = G.RING_COST[s.ring], r0 = s.ring; s.gold += c; G.expand(); if (s.ring === r0) { s.gold -= c; break; } n++; }
    for (const a of GEBIET.list()) { if (a.ring || a.owned) continue; if (a.locked) { hill = true; continue; } s.gold += a.cost; if (GEBIET.buy(a.id)) n++; else s.gold -= a.cost; }
    upd(); toast(n ? tx('t_areas', { n }) : tx('t_areasNone')); if (hill) setTimeout(() => toast(tx('t_hill')), 700);
  }

  // Gebäude-Sperren nur im Speicher aufheben (Stufe, Rechte, Bedingungen) – nichts davon landet im Spielstand
  let saved = null;
  function unlockAll(on) {
    const B = window.G && G.BDEF; if (!B) return;
    if (on && !saved) { saved = {}; for (const k in B) { const d = B[k]; saved[k] = { tier: d.tier, rights: d.rights, need: d.need, req: d.req }; d.tier = 0; d.rights = 0; delete d.need; delete d.req; } }
    if (!on && saved) { for (const k in saved) { const d = B[k], o = saved[k]; if (!d) continue; d.tier = o.tier; if (o.rights === undefined) delete d.rights; else d.rights = o.rights; if (o.need) d.need = o.need; if (o.req) d.req = o.req; } saved = null; }
    if (on) rSet(K_ALL, '1'); else rDel(K_ALL);
    try { window.ui && ui.labels && ui.labels(); } catch (e) { /* egal */ } upd();
  }

  // freier Bauplatz mit Straßenanschluss (nah an der Mitte zuerst)
  function findSpot(tp, cx, cy) {
    if (!window.SIM) return null; const MW = SIM.MW, MH = SIM.MH, r0 = SIM.rot; let best = null, bd = 1e9;
    for (const r of [0, 1]) { SIM.setRot(r); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const dd = Math.abs(x - cx) + Math.abs(y - cy); if (dd >= bd) continue; if (SIM.canPlace(tp, x, y)) { bd = dd; best = [x, y, r]; } } }
    SIM.setRot(r0); return best;
  }
  function putB(tp, cx, cy) { const sp = findSpot(tp, cx, cy); if (!sp) return null; const s = S(), d = G.BDEF[tp], r0 = SIM.rot; SIM.setRot(sp[2]); s.gold += (d.cost || 0) + 5; const n0 = s.b.length, ok = G.place(tp, sp[0], sp[1]); SIM.setRot(r0); if (!ok) { s.gold -= (d.cost || 0) + 5; return null; } return s.b.length > n0 ? s.b[s.b.length - 1] : null; }
  // Meldungen/Töne während Massen-Aktionen stumm schalten
  function quietly(fn) { const u = window.ui, ot = u && u.toast, sp = window.SND && SND.play; try { if (u) u.toast = () => { }; if (sp) SND.play = () => { }; return fn(); } finally { if (u) u.toast = ot; if (sp) SND.play = sp; } }
  function center() { try { const c = G.cine.get(); return [Math.round(c.x / 16), Math.round(c.y / 16)]; } catch (e) { return [22, 15]; } }

  function addPeople(n) {
    const s = S(); if (!s || !G.debug || !G.debug.newApplicant) return; const [cx, cy] = center(); let moved = 0, houses = 0, tries = 0, stuck = false;
    quietly(() => {
      while (moved < n && tries++ < n * 4) {
        const q = G.debug.newApplicant(true); if (!q) break; const k = q.members.length;
        let r = G.acceptQueue(q.id, true);
        if (r !== 1) {   // kein passendes Bett: Haus dazu bauen (Hütte, für große Familien ausgebaut)
          const h = putB('huette', cx, cy); if (!h) { stuck = true; G.rejectImmigrant(q.id, true); break; }
          houses++; const need = k <= 3 ? 1 : k === 4 ? 3 : 5; if (need > 1) { h.lv = need; try { window.VIEW && VIEW.changed('b', h); } catch (e) { /* egal */ } }
          G.placeWaiting(true); r = s.queue.includes(q) ? 0 : 1;
          if (!r) { G.rejectImmigrant(q.id, true); continue; }
        }
        for (const m of q.members) delete m.bus;
        moved += k;
      }
    });
    upd(); toast(moved ? tx('t_pop', { n: moved }) + (houses ? tx('t_popH', { h: houses }) : '') : tx('t_popNone')); if (stuck && moved) setTimeout(() => toast(tx('t_popNone')), 700);
  }

  // ---------- Zeit ----------
  function speed(n) { try { G.setSpeed(n); } catch (e) { /* egal */ } upd(); toast(tx('t_speed', { n })); }
  function toMorning() { const s = S(); if (!s) return false; if (G.dialogOpen) { toast(tx('t_dlg')); return false; } G.setTime(0.2499); SIM.step(0.1); return true; }
  function nextMorning() { if (toMorning()) { upd(); toast(tx('t_morning', { d: S().day + 1 })); } }
  function nextNight() { const s = S(); if (!s) return; if (G.dialogOpen) return toast(tx('t_dlg')); if (s.time < 0.25 || s.time >= 0.9375) { if (!toMorning()) return; } G.setTime(0.9375); upd(); toast(tx('t_night')); }
  function nextMonth() { const s = S(); if (!s) return; const M = G.MONTH_DAYS || 4; let g = 0; do { if (!toMorning()) return; for (let i = 0; i < 20; i++) SIM.step(0.05); } while (s.day % M !== 0 && g++ < M + 1); upd(); toast(tx('t_month')); }

  // ---------- Geschichte ----------
  function skipCh1() {
    const s = S(); if (!s || !window.STORY) return; const st = s.story || (s.story = { i: 0, done: {}, intro: {} });
    if (s.flags.kapEnd || st.i >= STORY.quests.length) return toast(tx('t_skip1Done'));
    for (const q of STORY.quests) { st.done[q.id] = 1; st.intro[q.id] = 1; s.goals[q.id] = 1; } st.i = STORY.quests.length; st.base = 0;
    if (s.stage < 1) { s.stage = 1; s.rights = (s.rights || 0) + 1; }
    s.flags.reno_rathaus = 1; s.flags.mieteOk = 1; s.flags.rosiWait = 0; s.festN = Math.max(1, s.festN || 0);
    for (const b of s.b) if ((b.t === 'rathaus' || b.t === 'baeckerei') && b.closed) { b.closed = 0; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } }
    try { G.releaseRosie(); } catch (e) { /* egal */ }
    if (window.LEITER) LEITER.sprung(30); /* 69-LEITER */ close(); upd(); toast(tx('t_skip1')); try { STORY.chapterEnd(); } catch (e) { /* egal */ }
  }
  // K3-P1: Sprung „Kapitel 3“ (Kapitel 1 und 2 gelten als fertig) und „laufende Aufgabe erfüllen“ (js/story-k3.js)
  function skipCh3(n) { const s = S(); if (!s || !window.K3) return toast(tx('t_k3no')); if (!s.flags.kapEnd && !s.flags.free) skipCh1(); K3.dev(n || 1); if (window.LEITER) LEITER.sprung(130); /* 69-LEITER */ close(); upd(); toast(tx('t_skip3', { n: K3.state.i + 1 })); }
  function k3Next() { if (!window.K3 || !K3.on) return toast(tx('t_k3no')); K3.devNext(); upd(); toast(tx('t_skip3', { n: K3.state.i + 1 })); }
  // 29-DEVENDE: ganze Geschichte still überspringen (Kapitel 1–3 fertig, wie nach echtem Durchspielen) → Endlos-Modus. Keine Dialoge/Filme, nur ein Toast.
  function skipAll() {
    const s = S(); if (!s || !window.K3 || !K3.dev) return toast(tx('t_k3no'));
    if (G.dialogOpen) {   // offenes Story-Fenster: nichts mehr nachschieben, Sprung startet von selbst, sobald es zu ist
      try { const I = window.STORY_IN; if (I && I.queue) I.queue.length = 0; } catch (e) { /* egal */ }
      close(); toast(tx('t_dlg')); if (!skipAll.w) { skipAll.w = 1; let n = 0; const warte = () => { if (G.dialogOpen && n++ < 600) return void setTimeout(warte, 300); skipAll.w = 0; if (!G.dialogOpen) skipAll(); }; setTimeout(warte, 300); } return;
    }
    const F = s.flags, fertig = () => !!(F.k3end && K3.state && K3.state.i >= K3.Q3.length);
    if (fertig()) { close(); return toast(tx('t_skipAllDone')); }
    quietly(() => {
      // Kapitel 1 (wie skipCh1 + chapterEnd, aber ohne Karte und ohne Rosie-Dialoge)
      if (!F.free && !F.kapEnd && window.STORY) {
        const st = s.story || (s.story = { i: 0, done: {}, intro: {} });
        for (const q of STORY.quests) { st.done[q.id] = 1; st.intro[q.id] = 1; s.goals[q.id] = 1; } st.i = STORY.quests.length; st.base = 0; st.done.platz = 1; s.goals.platz = 1; st.v = 2;
        if (s.stage < 1) { s.stage = 1; s.rights = (s.rights || 0) + 1; }
        Object.assign(F, { reno_rathaus: 1, mieteOk: 1, rosiWait: 0, kapEnd: 1, kapEndDay: s.day, mtDone: 1 }); s.festN = Math.max(1, s.festN || 0);
        for (const b of s.b) if ((b.t === 'rathaus' || b.t === 'baeckerei') && b.closed) { b.closed = 0; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } }
        try { G.releaseRosie(); } catch (e) { /* egal */ }
      }
      if (!F.free && !(F.wm >= 4)) F.wm = 4;   // Wilma-Mission aus Kapitel 1 abgeschlossen
      F.legende = 1;   // Rosies Legende (Herz steigt) gehört zum Kapitel-1-Durchlauf
      // Kapitel 2 + 3: der Dev-Weg aus story-k3.js (setzt Flags, Fälle, Zähler) bis zur letzten Aufgabe, dann den Epilog wie echt abschließen
      K3.dev(K3.Q3.length); K3.devNext();
      const K = K3.state, last = K3.Q3[K3.Q3.length - 1];
      K.done[last.id] = 1; K.intro[last.id] = 1; s.goals['k3_' + last.id] = 1; K.i = K3.Q3.length; K.vorab = null; K.introSpaeter = null; K.nacht = [];
      F.k3end = 1; F.k3_finale = 1; F.regie_wilma = 1; K.finTag = K.finTag == null ? s.day : K.finTag; K.zugTag = s.day; K.festGes = s.stat.stadtfest || 0; K.verpasst = 0; K.rosieBrief = 1;
      // Land: alles kaufen, was Kapitel 3 freigibt (gratis, ohne Kauf-Ereignis → keine Kamerafahrten)
      if (window.GEBIET) {
        while (s.ring < 2 && G.RING_COST) { const c = G.RING_COST[s.ring], r0 = s.ring; s.gold += c; G.expand(); if (s.ring === r0) { s.gold -= c; break; } }
        for (let pass = 0; pass < 6; pass++) { let n = 0; for (const a of GEBIET.list()) { if (a.ring || a.owned || a.locked || GEBIET.has(a.id)) continue; s.gold += a.cost; if (GEBIET.buy(a.id, true, true)) n++; else s.gold -= a.cost; } if (!n) break; }
      }
      // Bauten wie nach dem echten Abschluss: Orte, Grand Hotel, Werk (Wahl aus dem Dev-Weg), Sternwarte offen, Haltepunkt
      try { window.K3WELT && K3WELT.start && K3WELT.start(); } catch (e) { /* egal */ }
      const g0 = s.gold; try { window.K3BAU && K3BAU.sichern(); } catch (e) { console.warn('skipAll bau', e); } if (s.gold < g0) s.gold = g0;
      const lvMin = (t, n) => { for (const b of s.b) if (b.t === t && (b.lv || 1) < n) { b.lv = n; b.closed = 0; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } } };
      lvMin('hotel', 2); lvMin('bushalt', 2); lvMin('motel', 2);
      for (const b of s.b) if (b.t === 'sternwarte' && b.closed) { b.closed = 0; b.v = 1; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } }
      if (window.BRETT && !BRETT.on) try { BRETT.start(['pop', 'laeden', 'wunsch']); } catch (e) { /* egal */ }
      try { SIM.k3Neu && SIM.k3Neu(); G.debug.hire && G.debug.hire(); } catch (e) { /* egal */ }
    });
    close(); upd(); toast(tx('t_skipAll'));
  }
  function wilmaNow() { try { const c = G.cine.get(); G.wilmaAt(c.x, c.y - 6, 90); close(); toast(tx('t_wilma')); } catch (e) { /* egal */ } }
  function fundNow() {
    if (!window.FUND) return; const open = FUND.LIST.filter(f => !FUND.has(f.id)); if (!open.length) return toast(tx('t_fundNone'));
    const f = open[(Math.random() * open.length) | 0]; let c = null; try { c = G.cine.get(); } catch (e) { /* egal */ }
    close(); FUND.reveal(f.id, c ? c.x : null, c ? c.y : null); toast(tx('t_fund'));
  }

  // ---------- Anzeige ----------
  let fpsT = 0;
  function fpsShow(on) {
    clearInterval(fpsT); const el = document.getElementById('dv-fps'); if (el) el.remove(); if (on) rSet(K_FPS, '1'); else rDel(K_FPS); if (!on) return;
    css(); const d = document.createElement('div'); d.id = 'dv-fps'; d.textContent = 'FPS –'; document.body.appendChild(d);
    fpsT = setInterval(() => { const f = (window.GQ && GQ.fps) || (window.G && G.fps) || 0, p = S() ? S().people.length : 0, b = S() ? S().b.length : 0; d.textContent = 'FPS ' + f + ' · ' + p + ' P · ' + b + ' B' + (window.GQ && GQ.lvl ? ' · ' + GQ.lvl : ''); }, 500);
  }
  function gfx(k) { try { GRAFIK.set(k); } catch (e) { /* egal */ } toast(tx('t_gfx', { s: tx(k) })); open(); }

  // ---------- Großstadt-Test (eigener Spielstand) ----------
  // Faktor ×1 ≈ 160 Gebäude / 300 Einwohner. Gebaut wird in Häppchen (je ≤ 30 ms), damit nichts einfriert; dazu eine Fortschrittsanzeige.
  let cityBusy = false;
  // BENCH: bigCity(f, { bench: true }) – für den Belastungstest (js/bench.js): kein Test-Spielstand, keine Sicherung, keine Merker/Meldungen; gibt ein Promise zurück
  function bigCity(f, o) {
    const bench = !!(o && o.bench);
    if (!window.SIM || !window.G || cityBusy) return Promise.resolve(null); f = Math.max(1, +f || 1);
    if (!bench && !testOn()) { const cur = rGet(SAVE); if (cur) rSet(BACKUP, cur); try { G.save(true); /* 32-SPEICHER */ const c2 = rGet(SAVE); if (c2) rSet(BACKUP, c2); } catch (e) { /* egal */ } rSet(K_TEST, '1'); }
    if (!bench) TM = true; close(); cityBusy = true;
    const u = window.ui, ot = u && u.toast, sp = window.SND && SND.play; let done = false;
    const mute = () => { if (u) u.toast = () => { }; if (sp) SND.play = () => { }; }, unmute = () => { if (u) u.toast = ot; if (sp) SND.play = sp; };
    // Während des Aufbaus zeichnet das Bild nicht jedes neue Haus einzeln neu (sonst ruckelt es); am Ende einmal komplett laden
    const V = window.VIEW, oc = V && V.changed; if (V && oc) V.changed = () => { };
    mute(); try { G.setSpeed(0); } catch (e) { /* egal */ }
    return buildCity(f, bench, o && o.pop).catch(e => console.error(e)).then(res => {
      if (V && oc) V.changed = oc; try { G.boot(S(), false); } catch (e) { console.error(e); }
      unmute(); progress(null); cityBusy = false; try { G.setSpeed(1); } catch (e) { /* egal */ }
      if (bench) { upd(); return res; }   // BENCH
      setTimeout(zoomOut, 300); fpsShow(true); upd(); const s = S();
      toast(res && res.full ? tx('t_cityFull', { b: s.b.length, p: s.people.length }) : tx('t_city', { b: s.b.length, p: s.people.length }));
      if (res && !res.saved) setTimeout(() => toast(tx('t_cityBig')), 1800);
      return res;
    });
  }
  function progress(k, txt) {
    let c = document.getElementById('dv-prog');
    if (k == null) { if (c) c.remove(); return; }
    if (!c) { css(); c = document.createElement('div'); c.id = 'dv-prog'; c.className = 'dv-card'; c.style.width = 'min(86vw,360px)'; c.innerHTML = '<h3>' + esc(tx('t_cityBusy')) + '</h3><div class="dv-bar"><i></i></div><div class="dv-w" id="dv-ptx"></div>'; document.body.appendChild(c); c.addEventListener('pointerdown', e => e.stopPropagation()); }
    c.querySelector('.dv-bar i').style.width = Math.round(k * 100) + '%'; c.querySelector('#dv-ptx').textContent = txt || '';
  }
  const pause = () => new Promise(r => setTimeout(r, 0));
  async function buildCity(f, bench, popW) {
    let t0 = performance.now(); window.DEV_SLICE = 0; const slice = async () => { const d = performance.now() - t0; if (d > window.DEV_SLICE) window.DEV_SLICE = Math.round(d); if (d > 30) { await pause(); t0 = performance.now(); } };
    const wantB = Math.round(160 * f), wantP = Math.round(popW || 300 * f);   // BENCH: popW = gewünschte Einwohnerzahl
    progress(0, ''); await pause();
    G.reset(true); let s = S();
    s.ring = 2; s.gebiete = GEBIET.list().filter(a => !a.ring && !a.locked).map(a => a.id); s.stage = 1; s.rights = 99; s.gold = 5e7; s.ansehen = 400;
    s.flags.mieteOk = 1; s.flags.reno_rathaus = 1; s.festN = 1; s.flags.dev_city = f;
    try { GEBIET.reset && GEBIET.reset(); } catch (e) { /* egal */ }
    // Bauland roden: Bäume/Steine merken und entfernen; die Belegung neu berechnen (Verschieben-Start/-Abbruch rechnet sie neu – billiger als ein ganzer Neustart)
    { const O = SIM.objs; for (const o of O) s.cut[o.n] = 1; O.length = 0; const b0 = s.b.find(b => !G.BDEF[b.t].paint); if (b0 && SIM.moveStart(b0)) SIM.moveCancel(); }
    await pause(); t0 = performance.now();
    const MW = SIM.MW, MH = SIM.MH, rows = [], cols = [], dy = f >= 2 ? 5 : 7, dx = f >= 2 ? 7 : 9;
    for (let y = 4; y < MH - 1; y += dy) rows.push(y); for (let x = 3; x < MW - 1; x += dx) cols.push(x);
    for (const y of rows) for (let x = 1; x < MW - 1; x++) SIM.paint(cols.includes(x) ? 'road_cross' : 'road_street', x, y, true);
    for (const x of cols) for (let y = 1; y < MH - 1; y++) if (!rows.includes(y)) SIM.paint('road_street', x, y, true);
    const B = G.BDEF, homes = ['siedlung', 'reihenhaus', 'huette', 'bungalow', 'siedlung', 'huette', 'studentenheim', 'seniorenheim'].filter(k => B[k]);
    const other = Object.keys(B).filter(k => { const d = B[k]; return !d.paint && !d.paintObj && !d.decor && !d.cap && (d.tier || 0) <= 1 && k !== 'rathaus' && k !== 'bushalt'; });
    const deco = Object.keys(B).filter(k => B[k].decor && !B[k].paint && !B[k].paintObj);
    const cx = MW >> 1, cy = MH >> 1, spots = [];
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) spots.push([x, y]);
    spots.sort((a, b) => (Math.abs(a[0] - cx) + Math.abs(a[1] - cy)) - (Math.abs(b[0] - cx) + Math.abs(b[1] - cy)));
    // Typ-Reihenfolge: 2 Wohnhäuser, 2 andere, ab und zu Deko; je Platz bis zu 6 Typen probieren (ein Durchgang über die Karte)
    // je Platz: erst die gerade fällige Sorte (≈ 45 % Wohnhäuser, sonst Läden/Betriebe, wenig Deko), dann bis zu 5 andere probieren
    let hi = 0, oi = 0, di = 0, nH = 0, nO = 0, nD = 0;
    const order = () => { const tot = nH + nO + nD + 1, h = [0, 1, 2].map(i => homes[(hi + i) % homes.length]), o = [0, 1, 2].map(i => other[(oi + i) % other.length]);
      if (nH / tot < (f >= 5 ? 0.7 : 0.45)) return h.concat(o); if (deco.length && nD / tot < 0.06) return [deco[di % deco.length]].concat(o, h); return o.concat(h); };
    const took = tp => { if (homes.includes(tp)) { nH++; hi++; } else if (deco.includes(tp)) { nD++; di++; } else { nO++; oi++; } };
    const fits = (tp, x, y) => { const d = B[tp]; if (!d || (SIM.reqLock && SIM.reqLock(tp))) return false; const r0 = SIM.rot; for (const r of [0, 1]) { SIM.setRot(r); if (SIM.canPlace(tp, x, y)) { s.gold += d.cost || 0; if (G.place(tp, x, y)) { SIM.setRot(r0); return true; } } } SIM.setRot(r0); return false; };
    const nb0 = s.b.length; let si = 0;
    const placeAll = async (pass) => {
      for (; si < spots.length && s.b.length - nb0 < wantB; si++) {
        const [x, y] = spots[si]; for (const tp of order()) if (fits(tp, x, y)) { took(tp); break; }
        if (!pass) { oi++; }   // Läden reihum, damit nicht immer dieselben fehlschlagen
        if (si % 40 === 0) progress((pass ? 0.35 : 0.05) + 0.3 * si / spots.length, tx('t_pB', { n: s.b.length })); await slice();
      }
    };
    await placeAll(0);
    for (const b of s.b) { const d = B[b.t]; if (d && d.cap && d.lvs && b.lv < d.lvs.length) { b.lv = d.lvs.length; try { window.VIEW && VIEW.changed('b', b); } catch (e) { /* egal */ } } }   // Wohnhäuser voll ausgebaut → viele Betten
    await pause(); t0 = performance.now();
    // Einwohner in großen Mengen: direkt in leere Wohnungen setzen (der normale Einzug prüft bei jedem Haushalt die ganze Stadt –
    // bei Tausenden Leuten viel zu langsam). Arbeit, Pacht und Bekanntschaften werden danach einmal für alle verteilt.
    const PE = window.PEOPLE, slots = [];
    for (const b of s.b) { const d = SIM.DB(b); if (!d || !d.cap || b.closed || s.people.some(p => p.home === b.id)) continue; const un = d.units || 1, cap = d.units ? Math.min(3, Math.floor(d.cap / d.units)) : d.cap; for (let u = 0; u < un; u++) slots.push({ b, u, cap }); }
    slots.sort((a, b) => a.cap - b.cap);
    let tries = 0; const maxT = wantP * 2, newP = [];
    while (s.people.length < wantP && tries++ < maxT && slots.length) {
      const q = G.debug.newApplicant(true); if (!q) break; const k = q.members.length;
      const si2 = slots.findIndex(x => x.cap >= k);
      if (si2 < 0) { G.rejectImmigrant(q.id, true); continue; }
      const sl = slots.splice(si2, 1)[0], home = sl.b, dr = SIM.doorOf(home);
      s.queue = s.queue.filter(x => x !== q);
      for (const m of q.members) {
        delete m.queue; delete m.hid; delete m.bus; m.hh = q.id; m.unit = sl.u; m.home = home.id; m.loc = home.id; m.st = 'in'; m.path = [];
        m.x = dr[0] * 16 + 8; m.y = dr[1] * 16 + 11; m.act = { type: 'zuhause', bid: home.id, until: s.tick + 2 + ((Math.random() * 6) | 0) };
        if (!home.inside.includes(m.id)) home.inside.push(m.id); s.people.push(m); newP.push(m);
        try { PE.init(m); m.base = SIM.moodBase(m); m.mood = m.base + 1; } catch (e) { /* egal */ }
      }
      if (tries % 10 === 0) progress(0.65 + 0.25 * Math.min(1, s.people.length / wantP), tx('t_pP', { n: s.people.length })); await slice();
    }
    { const by = new Map(); for (const m of newP) { let a = by.get(m.home); if (!a) by.set(m.home, a = []); a.push(m); } for (const a of by.values()) { try { PE.seedRelations(a); } catch (e) { /* egal */ } await slice(); } }
    progress(0.92, tx('t_pP', { n: s.people.length })); await pause();
    try { G.debug.hire(); G.debug.leaseDay(true); G.debug.hire(); } catch (e) { console.error(e); }
    await pause(); t0 = performance.now();
    // Gebäude mit Bedingungen (Einwohnerzahl, Kinder …) jetzt nachholen
    si = 0; await placeAll(1);
    for (const b of s.b) if (b.closed && (b.t === 'rathaus' || b.t === 'baeckerei')) b.closed = 0;
    try { G.debug.hire(); } catch (e) { /* egal */ }
    s.gold = 250000 * f; G.setTime(0.45); s.day = Math.max(s.day, 8);
    progress(0.98, tx('t_pV')); await pause(); await pause();
    if (bench) return { full: s.b.length < wantB * 0.95 || s.people.length < wantP * 0.95, saved: false };   // BENCH: nichts speichern
    rDel(TSAVE); try { G.save(true); /* 32-SPEICHER */ } catch (e) { /* egal */ }
    return { full: s.b.length < wantB * 0.95 || s.people.length < wantP * 0.95, saved: rGet(TSAVE) !== null };
  }
  function zoomOut() { try { G.focus(SIM.MW * 8, SIM.MH * 8); G.zoom(-5); G.focus(SIM.MW * 8, SIM.MH * 8); } catch (e) { /* egal */ } }
  function restoreNormal() {
    rDel(K_TEST); if (!rGet(SAVE) && rGet(BACKUP)) rSet(SAVE, rGet(BACKUP));   // Test-Daten räumt der nächste Start weg (bis dahin speichert diese Sitzung weiter nur in den Test-Platz)
    toast(tx('t_restore')); setTimeout(() => location.reload(), 300);
  }

  function devOff() { if (saved) unlockAll(false); fpsShow(false); rDel(K_ON); close(); toast(tx('t_off')); if (testOn()) return restoreNormal(); backToMenu(); }

  // ---------- Entwickler-Menü ----------
  let cityAsk = 0, krAsk = 0;   /* 34-KREATIV: krAsk */
  let endAsk = 0;   // 29-DEVENDE: Sicherheitsabfrage (zweimal tippen)
  function open() {
    const fpsOn = rGet(K_FPS) === '1', gq = window.GRAFIK ? GRAFIK.choice : 'auto', test = testOn();
    const B = (id, label, cls) => '<button class="' + (cls || 'ghost') + '" data-a="' + id + '">' + esc(label) + '</button>';
    const H = k => '<h4>' + esc(tx(k)) + '</h4>';
    /* 34-KREATIV: eigener Abschnitt; in der Kreativstadt ohne Geld, Sperren, Geschichte, Teststadt und Belastungstest */
    const KR = window.KREATIV, kr = !!(KR && KR.an);
    const krH = !KR ? '' : H('s_kreativ') + (kr ? '<div class="dv-w">' + esc(tx('krJetzt')) + '</div><div class="dv-g">' + B('krRaus', tx('krRaus'), 'pri') + '</div>'
      : '<div class="dv-w">' + esc(tx('krW')) + '</div><div class="dv-g">' + (KR.vorhanden ? B('krWeiter', tx('krWeiter'), 'pri') : '') + B('krNeu', tx(krAsk ? 'krAsk' : 'krNeu'), krAsk || !KR.vorhanden ? 'pri' : 'ghost') + '</div>');
    const html = '<h3>' + esc(tx('title')) + '</h3><div class="dv-l">' + krH
      + (test ? '<div class="dv-t">' + esc(tx('testNow')) + '</div>' : '')
      + (kr ? '' : H('s_money') + '<div class="dv-g">' + B('g1', tx('gold', { n: fmt(1000) })) + B('g10', tx('gold', { n: fmt(10000) })) + B('g100', tx('gold', { n: fmt(100000) })) + B('fame', tx('fame')) + B('herz', tx('herz')) + '</div>')
      + (kr ? '' : H('s_land') + '<div class="dv-g">' + B('areas', tx('areas')) + (saved ? B('allOff', tx('allBOff'), 'ghost on') : B('all', tx('allB'))) + '</div>')
      + (kr ? '' : H('s_people') + '<div class="dv-g">' + B('p10', tx('pop', { n: 10 })) + B('p50', tx('pop', { n: 50 })) + '</div>')
      + (kr ? '' : H('s_time') + '<div class="dv-g">' + B('sp1', tx('sp1')) + B('sp10', tx('sp10')) + B('sp30', tx('sp30')) + B('night', tx('night')) + B('morning', tx('morning')) + B('month', tx('month')) + '</div>')
      + (kr ? '' : H('s_story') + '<div class="dv-g">' + B('skip1', tx('skip1')) + (window.K3 ? B('skip3', tx('skip3')) + B('k3next', tx('k3next')) + B('skipAll', endAsk ? tx('skipAllAsk') : tx('skipAll'), endAsk ? 'pri' : 'ghost') : '') /* K3-P1 */ /* 29-DEVENDE */ + B('wilma', tx('wilma')) + B('fund', tx('fund')) + '</div>')
      + H('s_view') + '<div class="dv-g">' + B('fps', tx('fps') + ': ' + tx(fpsOn ? 'on' : 'offW'), fpsOn ? 'ghost on' : 'ghost') + ['auto', 'low', 'mid', 'high', 'ultra'].map(k => B('q_' + k, tx('gfx') + ': ' + tx(k), gq === k ? 'ghost on' : 'ghost')).join('') + (window.AUFNAHME ? B('video', window.LANG === 'en' ? 'Video recording' : 'Video-Aufnahme') : '') + '</div>'   // AUFNAHME
      + (kr ? '' : H('s_city') + '<div class="dv-w">' + esc(tx('cityWarn')) + '</div><div class="dv-g">' + [1, 2, 3, 5, 10].map(k => B('c' + k, cityAsk === k ? tx('cityAsk') : tx('fac', { n: k }), cityAsk === k ? 'pri' : 'ghost')).join('') + (test || rGet(BACKUP) && test ? B('restore', tx('restore'), 'pri') : '') + '</div>')
      + (window.BENCH && !kr ? H('s_bench') + '<div class="dv-w">' + esc(tx('benchW')) + '</div><div class="dv-g">' + B('bench', tx('bench'), 'pri') + B('benchCmp', tx('benchCmp')) + '</div>' : '')   // BENCH
      + H('s_off') + '<div class="dv-g">' + B('off', tx('devOff')) + '</div>'
      + '</div><div class="dv-r"><button class="pri" id="dv-x">' + esc(tx('close')) + '</button></div>';
    const keep = document.querySelector('#dv-card .dv-l'), top = keep ? keep.scrollTop : 0;
    const c = card('dv-card', html); c.querySelector('.dv-l').scrollTop = top;
    c.querySelector('#dv-x').onclick = backToMenu;
    const act = {
      g1: () => addGold(1000), g10: () => addGold(10000), g100: () => addGold(100000), fame: addFame, herz: fullHerz,
      areas: allAreas, all: () => { unlockAll(true); toast(tx('t_allB')); }, allOff: () => { unlockAll(false); toast(tx('t_allBOff')); },
      p10: () => addPeople(10), p50: () => addPeople(50),
      sp1: () => speed(1), sp10: () => speed(10), sp30: () => speed(30), night: nextNight, morning: nextMorning, month: nextMonth,
      skip1: skipCh1, skip3: () => skipCh3(1), k3next: k3Next, /* K3-P1 */ wilma: wilmaNow, fund: fundNow,
      fps: () => { const on = rGet(K_FPS) !== '1'; fpsShow(on); toast(tx('t_fps', { s: tx(on ? 'on' : 'offW') })); },
      
      video: () => { close(); window.AUFNAHME && AUFNAHME.open(); },   // AUFNAHME
      restore: restoreNormal, off: () => { if (kr) { fpsShow(false); toast(tx('t_off')); close(); rDel(K_ON); return KR.raus(); } devOff(); },   /* 34-KREATIV: speichert die Kreativstadt, sperrt, zurück ins normale Spiel */
     
      krRaus: () => KR.raus(), krWeiter: () => KR.start(false), krNeu: () => { if (KR.vorhanden && !krAsk) { krAsk = 1; setTimeout(() => { if (krAsk) { krAsk = 0; if (document.getElementById('dv-card')) open(); } }, 6000); return; } krAsk = 0; KR.start(true); },   /* 34-KREATIV */
      bench: () => { close(); window.BENCH && BENCH.start({}); }, benchCmp: () => { close(); window.BENCH && BENCH.start({ cmp: true }); },   // BENCH
    };
    c.querySelectorAll('button[data-a]').forEach(el => {
      const a = el.dataset.a; el.onclick = () => {
        if (a.startsWith('q_')) return gfx(a.slice(2));
        if (/^c\d+$/.test(a)) { const k = +a.slice(1); if (cityAsk !== k) { cityAsk = k; setTimeout(() => { if (cityAsk === k) { cityAsk = 0; if (document.getElementById('dv-card')) open(); } }, 6000); return open(); } cityAsk = 0; return bigCity(k); }
        if (a === 'skipAll') { if (!endAsk) { endAsk = 1; setTimeout(() => { if (endAsk) { endAsk = 0; if (document.getElementById('dv-card')) open(); } }, 6000); return open(); } endAsk = 0; try { skipAll(); } catch (e) { console.error(e); } return; }   // 29-DEVENDE
        const f = act[a]; if (!f) return; try { f(); } catch (e) { console.error(e); }
        if (document.getElementById('dv-card') && ['skip1', 'skip3', 'wilma', 'fund', 'restore', 'off', 'video', 'bench', 'benchCmp'].indexOf(a) < 0) open();
      };
    });
  }

  // ---------- Haken im Spielmenü (ui.menu umhüllen) ----------
  function menuHook() {
    const snd = document.getElementById('snd'); if (!snd || document.getElementById('kdev')) return;
    const b = document.createElement('button'); b.id = 'kdev'; b.className = 'ghost';
    b.textContent = isOn() ? (testOn() ? tx('devTest') : tx('dev')) : tx('code');
    b.onclick = () => { if (isOn()) open(); else codeDlg(); };
    const after = document.getElementById('kgfx') || snd; after.insertAdjacentElement('afterend', b);
  }
  function wrap() {
    const u = window.ui; if (!u || typeof u.menu !== 'function' || u.menu._dev) return !!(u && u.menu && u.menu._dev);
    const om = u.menu; u.menu = function () { close(); const r = om.apply(this, arguments); try { menuHook(); } catch (e) { /* egal */ } return r; }; u.menu._dev = 1; return true;
  }
  if (!wrap()) { let n = 0; const iv = setInterval(() => { if (wrap() || ++n > 40) clearInterval(iv); }, 250); }

  // ---------- Start: gemerkte Einstellungen, Test-Spielstand ----------
  function init() {
    if (!testOn() || !isOn()) { rDel(K_TEST); TM = false; rDel(TSAVE); rDel(TOLD); }
    if (!isOn()) return;
    if (rGet(K_ALL) === '1') unlockAll(true);
    if (rGet(K_FPS) === '1') fpsShow(true);
    if (testOn()) {
      const raw = rGet(TSAVE);
      if (raw && window.SIM && window.G && G.started) { try { const st = window.FWSPEICHER ? FWSPEICHER.lesen(raw) : JSON.parse(raw); /* 32-SPEICHER */ st.speed = 1; G.boot(st, false); } catch (e) { console.error(e); } }
      setTimeout(() => toast(tx('t_test')), 2500);
    }
  }
  init();
  window.DEV = { open, codeDlg, close, menuHook, get on() { return isOn(); }, get test() { return testOn(); }, restoreNormal, addGold, addPeople, allAreas, unlockAll, bigCity, get busy() { return cityBusy; }, putB, findSpot, quietly, nextNight, nextMorning, nextMonth, skipCh1, skipCh3, k3Next, skipAll /* 29-DEVENDE */, wilmaNow, fundNow, fpsShow, speed };
})();
