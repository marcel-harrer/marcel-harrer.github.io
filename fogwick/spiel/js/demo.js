// Fogwick – Demo-Ausgabe (Schalter window.FOGWICK_DEMO aus js/edition.js). In der Vollversion tut diese Datei fast nichts. // DEMO
// Demo = Kapitel 1 komplett + frei weiterbauen bis 300 Einwohner (Entscheidung 22.12.2026; vorher 130).
// Ablauf am Ende: Kapitel 1 → Wilma-Nacht (Laterne) → Rosies Brief im Postfach (lesbar, Cliffhanger) → Karte „Fortsetzung in der Vollversion“.
// Haken (alle mit „// DEMO“ markiert): sim.js settle/acceptImmigrant/queueDay/reqLock, story.js readPost, brett.js Meilenstein.
// Spielstand: gleicher Speicherschlüssel und gleiches Format. Der Brief ist derselbe wie in der Vollversion (k2start) –
// dort startet Kapitel 2 beim Lesen ganz normal.
(() => {
  'use strict';
  const CAP = 300;   // Demo-Deckel (Entscheidung Haupt-Chat 22.12.: 300)
  const ON = () => !!window.FOGWICK_DEMO;
  const L = (de, en) => ({ de, en });
  const tx = o => window.pName(o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TX = {
    capRosie: [L('{name}, schau dich um: 300 Leute in Fogwick! Mehr Betten hat das Tal im Moment nicht.', '{name}, look around: 300 people in Fogwick! The valley has no more beds for now.'),
      L('Bau ruhig weiter, mach die Straßen schöner und die Leute glücklich. Wer jetzt noch an der Haltestelle wartet, fährt mit dem nächsten Bus weiter.', 'Keep building, make the streets prettier and the people happy. Anyone still waiting at the stop will ride on with the next bus.')],
    capToast: L('Demo: Fogwick ist bei 300 Einwohnern voll – in der Vollversion wächst die Stadt weiter.', 'Demo: Fogwick is full at 300 residents – in the full game the town keeps growing.'),
    lock: L('In der Vollversion', 'In the full game'),
    weiter: L('Wie geht es weiter?', 'What happens next?'),
    endH: L('Fortsetzung in der Vollversion', 'Continued in the full game'),
    endSub: L('Ende der Demo', 'End of the demo'),
    endP: L('Danke fürs Spielen, {name}! Was Rosie verschweigt und was in der Sternwarte leuchtet, erzählt die Vollversion.', 'Thank you for playing, {name}! What Rosie keeps to herself and what glows in the observatory is told in the full game.'),
    endP2: L('Du kannst hier frei weiterbauen, bis 300 Einwohner. Dein Spielstand zieht in die Vollversion mit.', 'You can keep building freely here, up to 300 residents. Your save carries over to the full game.'),
    wish: L('Auf die Wunschliste', 'Add to wishlist'),
    wishSoon: L('Wunschliste – die Steam-Seite folgt bald', 'Wishlist – the Steam page is coming soon'),
    bauen: L('Weiterbauen', 'Keep building'),
    einw: L('Einwohner', 'Residents'), ans: L('Ansehen', 'Renown'), herz: L('Herz des Tals', 'Heart of the Valley'), tage: L('Spieltage', 'Days played'),
  };
  try { Object.assign(window.I18N.de, { s_req_demo: TX.lock.de }); Object.assign(window.I18N.en, { s_req_demo: TX.lock.en }); } catch (e) { /* egal */ }
  const S = () => window.G && G.S;
  const busy = () => { try { return !!(window.STORY && STORY.showing) || !!(window.ui && ui.open) || !!(window.REGIE && REGIE.busy) || !!(G.ghost || G.tool) || !!document.getElementById('sfb-panel') || !!(G.S.flags && G.S.flags.arrival); } catch (e) { return true; } };
  let toastT = 0;
  const capToast = () => { if (performance.now() - toastT < 8000) return; toastT = performance.now(); window.ui && ui.toast && ui.toast(tx(TX.capToast)); };
  const ch1Done = s => { const st = s.story || {}, Q = (window.STORY && STORY.quests) || []; return !s.flags.free && ((st.done || {}).markt || (Q.length && st.i >= Q.length)) && !!s.flags.kapEnd; };   // K1 NEU (A19): erst nach der Kapitel-Karte

  // Rosies Kapitel-2-Brief (Text aus js/i18n-k2.js; in der Demo-Ausgabe steht dort nur dieser Brief)
  function postBrief() { const s = S(), F = s.flags, B = window.K2TXT && K2TXT.brief; if (!B || F.k2brief) return;
    const ok = ch1Done(s) ? (F.wm === 4 || F.mtNetz) && s.day > (F.kapEndDay == null ? -1 : F.kapEndDay) && s.time > 0.27 : (F.free && s.stage >= 1);   // K1 NEU: am Morgen nach der Karte (auch über das Sicherheitsnetz) if (!ok || busy() || (window.ui && ui.open === 'kend')) return;
    F.k2brief = 1; F.demoBrief = 1; window.SND && SND.play('brief');
    const w = window.STORY ? STORY.mains.find(m => m.key === 'rosi') : null, p = (window.PEOPLE && G.people || []).find(x => x.key === 'rosi');
    G.post.add({ kind: 'story', k2start: 1, who: p ? PEOPLE.name(p) : w ? w.first + ' ' + w.last : 'Rosie Crane', key: 'rosi', title: tx(B.subj), lines: B.lines.map(l => tx(l)), mood: 'nett' });
    window.ui && ui.toast && ui.toast(tx(B.subj)); }

  function endCard() { const s = S(); if (!s || !window.ui || !ui._sheet) return; s.flags.demoEnd = 1;
    const url = window.FOGWICK_WISHLIST_URL || '', row = (k, v) => '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
    ui._sheet('demoend', '<div class="body kend demoend"><h2>' + esc(tx(TX.endH)) + '<small style="display:block;font-size:calc(17px * var(--fzg, 1))">' + esc(tx(TX.endSub)) + '</small></h2>'
      + '<p class="mut">' + esc(tx(TX.endP)) + '</p><div class="kstats">' + row(tx(TX.einw), s.people.length) + row(tx(TX.ans), Math.round(s.ansehen)) + row(tx(TX.herz), Math.round(s.herz) + ' %') + row(tx(TX.tage), s.day + 1) + '</div>'
      + '<p class="mut" style="font-size:.9em">' + esc(tx(TX.endP2)) + '</p>'
      + '<div class="row" style="flex-wrap:wrap;justify-content:center;gap:8px"><button id="dmbau" class="ghost">' + esc(tx(TX.bauen)) + '</button><button id="dmwish" class="pri"' + (url ? '' : ' disabled') + '>' + esc(tx(url ? TX.wish : TX.wishSoon)) + '</button></div></div>', null, 'kfit kendc');
    window.SND && SND.jingle && SND.jingle('kapitel', 'aufgabe');
    const wb = document.getElementById('dmwish'), bb = document.getElementById('dmbau');
    if (wb) wb.onclick = () => { if (!url) return; try { window.open(url, '_blank', 'noopener'); } catch (e) { /* egal */ } };
    if (bb) bb.onclick = () => ui.close(); }

  // Postfach: Brief lesen → danach die Abschluss-Karte (story.js readPost ruft DEMO.read zuerst)
  function read(it) { if (!ON() || !it || !it.k2start || !window.STORY) return false; const s = S();
    const p = G.people.find(x => x.key === 'rosi');
    STORY.say({ who: it.who || 'Rosie Crane', portraitLook: p && window.PEOPLE ? PEOPLE.lookNow(p) : null, lines: it.lines, mood: 'nett', choices: [{ id: 'demo', label: tx(TX.weiter), run: () => setTimeout(endCard, 300) }] });
    if (s) s.flags.demoRead = 1; return true; }

  // Einwohner-Deckel: niemand zieht mehr ein, wenn es über CAP ginge; neue Zuzügler kommen ab CAP nicht mehr
  function room(n) { const s = S(); if (!ON() || !s) return true; if (s.people.length + (n || 1) <= CAP) return true; capToast(); return false; }
  const capped = () => { const s = S(); return ON() && !!s && s.people.length >= CAP; };
  const lock = tp => { if (!ON() || !window.G) return ''; const d = G.BDEF[tp], n = d && d.need; return n && n.pop > CAP ? 's_req_demo' : ''; };

  let lastDay = -1;
  function tick() { const s = S(); if (!s || !s.flags) return;
    if (!ON()) {   // Vollversion mit Demo-Spielstand: Rosies Brief wieder als ungelesen zeigen (dort startet dann Kapitel 2)
      if (s.flags.demoBrief && !s.flags.demoMig) { s.flags.demoMig = 1; const it = (s.post || []).find(x => x.k2start && !x.done); if (it && (+s.flags.kapitel || 1) < 2) it.read = 0; }
      return; }
    postBrief();
    if (capped()) {
      if (!s.flags.demoCap && !busy() && window.STORY) { s.flags.demoCap = 1; STORY.dialog('rosi', TX.capRosie, { mood: 'lachen' }); }
      if (s.day !== lastDay) { lastDay = s.day; for (const q of (s.queue || []).slice()) if (!q.members.some(m => m.main) && s.people.length + q.members.length > CAP) { try { G.rejectImmigrant(q.id, true); } catch (e) { /* egal */ } } }
    }
  }
  setInterval(() => { try { tick(); } catch (e) { if (!tick.w) { tick.w = 1; console.warn('demo', e); } } }, 1000);

  window.DEMO = { CAP, get on() { return ON(); }, room, capped, lock, read, endCard, postBrief };
})();
