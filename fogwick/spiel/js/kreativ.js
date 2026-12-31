// kreativ.js – 34-KREATIV: Kreativmodus für den Entwickler (eigene Stadt von Hand bauen, z. B. für Steam-Bilder).
// Läuft nur, wenn der Entwicklermodus freigeschaltet ist (localStorage fogwick_dev=1), nie in der Demo, und nur über die Adresse ?kreativ=1.
// Muss direkt nach slots.js geladen werden (vor allem anderen), denn hier wird der Speicher umgeleitet:
//   · Stadt liegt in „fogwick_kreativ_v1“, alles andere, was das Spiel schreibt, in „fogwick_kr_…“ – kein normaler Schlüssel wird
//     geschrieben oder gelöscht (Ausnahme: reine Geräte-Einstellungen wie Ton, Sprache, Grafik).
// Aufbau: 1 Start + Speicher · 2 Stille (Aufgaben, Briefe, Filme, Meldungen) · 3 Stadt offen und gratis · 4 Einwohner · 5 Zeit · 6 Foto-Licht · 7 Leiste.
// Haken in anderen Dateien sind mit 34-KREATIV markiert (sim.js, story.js, ui-skin.js, dev.js) und ohne Kreativmodus wirkungslos.
(() => {
'use strict';
const SP = Storage.prototype, SAVE = 'fogwick_v1',
  WELT = (() => { try { return window.FOGWICK_DEMO || window.ZGAST || !window.ZUSAMMEN ? 0 : +((/^[1-3]$/.exec(new URLSearchParams(location.search).get('welt') || '') || [0])[0]); } catch (e) { return 0; } })(),   // 63-ONLINETAB: gemeinsame Welt 1–3 (?kreativ=1&welt=N, Reiter „Online“): eigener Speicherplatz, läuft ohne Entwicklermodus
  KSAVE = WELT ? 'fogwick_zwelt_' + WELT : 'fogwick_kreativ_v1', VOR = WELT ? 'fogwick_zw' + WELT + '_' : 'fogwick_kr_';
let LS = null; try { LS = window.localStorage; } catch (e) { LS = null; }
const roh = { get: SP.getItem, set: SP.setItem, del: SP.removeItem };
const devAn = () => { if (window.ZGAST) return true; /* 58-ZUSAMMEN */ try { return !window.FOGWICK_DEMO && !!LS && roh.get.call(LS, 'fogwick_dev') === '1'; } catch (e) { return false; } };
const hatStadt = () => { if (window.ZGAST) return true; /* 58-ZUSAMMEN: legt beim Gast nie eine Stadt an */ try { return !!LS && roh.get.call(LS, KSAVE) !== null; } catch (e) { return false; } };
const url = neu => location.pathname + '?kreativ=' + (neu ? 'neu' : '1');
const K = window.KREATIV = { an: false, geld: false, /* 66-GELD: gemeinsame Welt „mit Geld“ (steht als S.zwArt im Spielstand) */ get selbst() { return !!E.selbst && !K.geld; } /* 50 */, get frei() { return devAn(); }, welt: WELT, /* 63-ONLINETAB */ get vorhanden() { return hatStadt(); }, SAVE: KSAVE,
  start(neu) { try { window.G && G.save && G.save(true); } catch (e) { /* egal */ } location.href = url(neu); } };

// Platz-Reserve: solange die Kreativstadt läuft, hält ein Füller Speicher frei, den sie selbst nicht belegen kann. Das normale Spiel und das Hauptmenü
// löschen ihn zuerst – normale Städte haben dadurch immer noch Luft, auch wenn die Kreativstadt den Browser-Speicher vollmacht.
const FUELL = 'fogwick_kr_platz' /* 63-ONLINETAB: ein Füller für alle, Menü und normales Spiel löschen genau diesen */, RESERVE = 600000, KNAPP = 300000;
try { if (LS) roh.del.call(LS, FUELL); } catch (e) { /* egal */ }

// ---------- 1. Start ----------
let q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
const NEU = q.get('kreativ') === 'neu' && !(WELT && hatStadt()) /* 63-ONLINETAB: eine vorhandene Welt wird nie ersetzt */; if (WELT && !NEU && q.get('kreativ') === 'neu') q.set('kreativ', '1'); q.delete('einladen'); if (NEU) q.set('kreativ', '1'); else if (q.get('kreativ') !== '1') return;   /* „neu“ statt new=1 in der Adresse: lädt diese Datei einmal nicht, wird nie eine normale Stadt ersetzt */
const setzeUrl = () => { const r = q.toString(); try { history.replaceState(null, '', location.pathname + (r ? '?' + r : '') + (window.ZGAST ? location.hash : '') /* 58-ZUSAMMEN */); } catch (e) { /* egal */ } };
if (WELT) q.delete('new');   /* 63-ONLINETAB: nur „neu“ auf einem freien Platz legt an */
if (!devAn() && !WELT /* 63-ONLINETAB */) { for (const k of ['kreativ', 'new', 'mode', 'diff', 'ok', 'welt']) q.delete(k); setzeUrl(); return; }   // nicht freigeschaltet: wie ein normaler Aufruf, löscht nie etwas
if (q.get('new') === '1' && hatStadt() && q.get('ok') !== '1') { q.delete('new'); q.delete('mode'); }   // vorhandene Kreativstadt nie ohne bestätigte Rückfrage ersetzen
if (NEU || !hatStadt()) { q.set('new', '1'); q.set('mode', 'free'); }
q.delete('ok'); setzeUrl();
K.an = true;

const GERAET = /^(fogwick_(dev|dev_fps|audio|settings|grafik|dynres|empf|hdz|fullscreen)|nebeltal_lang|monsterspa_lang)$/;   // Geräte-Einstellungen: gemeinsam
const NURLESEN = /^(fogwick_player|fogwick_slot|fogwick_wegSelbst|fogwick_pcwin|fogwick_winpos|fogwick_w32tool|fogwick_w32haus|fogwick_diff)$/;   // vom normalen Spiel lesen, Änderungen bleiben in der Kreativstadt
const eigen = k => k === SAVE ? KSAVE : VOR + k;
const gilt = (st, k) => st === LS && !GERAET.test(k) && k !== KSAVE && k.indexOf(VOR) !== 0;
SP.getItem = function (k) { k = String(k); if (!gilt(this, k)) return roh.get.call(this, k); const v = roh.get.call(this, eigen(k)); return v === null && NURLESEN.test(k) ? roh.get.call(this, k) : v; };
let platz = '';   // '' = genug, 'knapp' = bald voll, 'voll' = letztes Speichern ging nicht
const passt = n => { const k = VOR + 'probe'; try { roh.set.call(LS, k, 'x'.repeat(n)); roh.del.call(LS, k); return true; } catch (e) { try { roh.del.call(LS, k); } catch (e2) { /* egal */ } return false; } };
const reservieren = () => { if (roh.get.call(LS, FUELL) !== null) return true; try { roh.set.call(LS, FUELL, 'x'.repeat(RESERVE)); return true; } catch (e) { return false; } };
const pruefPlatz = () => { platz = reservieren() && passt(KNAPP) ? '' : 'knapp'; };
SP.setItem = function (k, v) { k = String(k); if (!gilt(this, k)) return roh.set.call(this, k, v); if (k !== SAVE) return roh.set.call(this, eigen(k), v);
  try { roh.set.call(this, KSAVE, v); } catch (e) { platz = 'voll'; throw e; } pruefPlatz(); };
pruefPlatz();
SP.removeItem = function (k) { k = String(k); return roh.del.call(this, gilt(this, k) ? eigen(k) : k); };
if (window.SLOTS) SLOTS.key = KSAVE;   // Foto-Album: eigener Bereich

// ---------- Texte ----------
const TX = {
  de: { kreativ: 'Kreativ', gold: 'Alles gratis', t_zeit: 'Zeit', t_foto: 'Foto', t_leute: 'Leute', t_stadt: 'Stadt',
    tag: '+1 Tag', monat: '+1 Monat', saison: '+1 Jahreszeit', tage: '{n} Tage', tag1: '24 Std.', stopp: 'Abbrechen', springt: 'Sprung {p} %', echt: 'erreicht {n}×', messe: 'misst …', pause: 'Pause', knapp: 'Speicher fast voll', volls: 'Speicher voll!', knappT: 'Der Browser-Speicher ist fast voll. Reiß ein paar Gebäude ab oder lösche eine Stadt im Hauptmenü. Deine normalen Städte haben eigenen Platz.', vollT: 'Speichern ging nicht: Browser-Speicher voll. Die letzten Änderungen sind noch nicht gesichert.',
    z_frei: 'Echt', z_morgen: 'Morgen', z_mittag: 'Mittag', z_abend: 'Abend', z_nacht: 'Nacht', j_frei: 'Echt', j_0: 'Frühling', j_1: 'Sommer', j_2: 'Herbst', j_3: 'Winter',
    w_frei: 'Echt', w_klar: 'Klar', w_nebel: 'Nebel', w_regen: 'Regen', w_schnee: 'Schnee', licht: 'Licht', jahr: 'Jahreszeit', wetter: 'Wetter', nurbild: 'Nur fürs Bild – das Leben läuft weiter.',
    p10: '+10', p50: '+50', einw: 'Einwohner', zuzug: 'Zuzug', an: 'an', aus: 'aus', wohn: '{n} Wohnungen frei', wohn1: '1 Wohnung frei', keine: 'Keine Wohnung frei – bau zuerst Häuser.', firmen: 'Firmen & Zahlen', pacht: 'Alle verpachten', selbst: 'Leute bauen selbst', selbstA: 'Der Ort wächst allein: Wohnhäuser, Läden, Straßen, Firmen. Was du selbst baust, bleibt immer stehen.', selbstZ: 'Bewohner stecken nur Plätze ab und warten auf dich.', ein: '{n} Personen sind eingezogen', ein1: '1 Person ist eingezogen', voll: 'Nur {n} eingezogen – jetzt ist alles voll.', niemand: 'Für die freien Wohnungen passt gerade niemand.', teils: '{n} eingezogen – für die übrigen Wohnungen passt gerade niemand.',
    stufe: 'Neue Gebäude gleich in Stufe', max: 'Voll', raus: WELT ? 'Hauptmenü' : 'Normales Spiel', speichern: 'Speichern', gespeichert: WELT ? 'Welt gespeichert' : 'Kreativstadt gespeichert', schlecht: 'Speichern ging nicht – der Browser-Speicher ist voll.', vollaus: 'Voll ausbauen', zu: 'Einklappen', auf: 'Ausklappen' },
  en: { kreativ: 'Creative', gold: 'Everything is free', t_zeit: 'Time', t_foto: 'Photo', t_leute: 'People', t_stadt: 'Town',
    tag: '+1 day', monat: '+1 month', saison: '+1 season', tage: '{n} days', tag1: '24 hrs', stopp: 'Cancel', springt: 'Skipping {p}%', echt: 'reaching {n}×', messe: 'measuring …', pause: 'Paused', knapp: 'Storage nearly full', volls: 'Storage full!', knappT: 'Browser storage is nearly full. Demolish a few buildings or delete a town in the main menu. Your normal towns have their own room.', vollT: 'Saving failed: browser storage is full. Your latest changes are not saved yet.',
    z_frei: 'Real', z_morgen: 'Morning', z_mittag: 'Noon', z_abend: 'Evening', z_nacht: 'Night', j_frei: 'Real', j_0: 'Spring', j_1: 'Summer', j_2: 'Autumn', j_3: 'Winter',
    w_frei: 'Real', w_klar: 'Clear', w_nebel: 'Fog', w_regen: 'Rain', w_schnee: 'Snow', licht: 'Light', jahr: 'Season', wetter: 'Weather', nurbild: 'Picture only – life goes on.',
    p10: '+10', p50: '+50', einw: 'residents', zuzug: 'Move-ins', an: 'on', aus: 'off', wohn: '{n} homes free', wohn1: '1 home free', keine: 'No home free – build houses first.', firmen: 'Companies & stats', pacht: 'Lease out all', selbst: 'People build on their own', selbstA: 'The town grows by itself: homes, shops, roads, companies. Whatever you build yourself always stays.', selbstZ: 'Residents only mark plots and wait for you.', ein: '{n} people moved in', ein1: '1 person moved in', voll: 'Only {n} moved in – everything is full now.', niemand: 'Nobody suits the free homes right now.', teils: '{n} moved in – nobody suits the remaining homes right now.',
    stufe: 'New buildings start at level', max: 'Full', raus: WELT ? 'Main menu' : 'Normal game', speichern: 'Save', gespeichert: WELT ? 'World saved' : 'Creative town saved', schlecht: 'Saving failed – the browser storage is full.', vollaus: 'Upgrade fully', zu: 'Collapse', auf: 'Expand' },
};
const tx = (k, o) => { let s = (TX[window.LANG === 'en' ? 'en' : 'de'] || TX.de)[k] || k; for (const p in o || {}) s = s.split('{' + p + '}').join(o[p]); return s; };
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const jetzt = () => performance.now();

// ---------- 2. Stille: diese Dateien bekommen im Kreativmodus keine Zeitgeber und keine Ereignisse ----------
const STUMM = /\/(eroeffnungsfilm|festfilm|spurfilm|nachbarorte|besuch|brett|entscheidungen|feste|freiziel|lern|ortsschild-auftrag|reparatur|story-k2|story-k3|k3-finale|k3-bau|k3-gaeste|k3-welt|ruf|festkalender|neuigkeiten|geschichten|hexe|randpfeil|fund)\.js/;
const vonStumm = () => { const c = document.currentScript; return !!(c && STUMM.test(c.src || '')); };
K.stumm = vonStumm;
const oSI = window.setInterval, oST = window.setTimeout;
window.setInterval = function (f, ms, ...a) { return vonStumm() ? 0 : oSI.call(window, f, ms, ...a); };
window.setTimeout = function (f, ms, ...a) { return vonStumm() ? 0 : oST.call(window, f, ms, ...a); };
// Meldungen nur als Antwort auf eine eigene Eingabe (z. B. „Hier fehlt eine Straße“), nie aus der laufenden Stadt
let tippT = -1e9, rechnet = 0;
for (const ev of ['pointerdown', 'pointerup', 'keydown']) addEventListener(ev, () => { tippT = jetzt(); }, true);
let still = null;   // Texte, die beim Bauen nur stören („… gebaut“)
function unnoetig(s) {
  if (!still || still.l !== window.LANG) { still = { l: window.LANG, r: [] }; for (const k of ['built', 's_builtHome', 's_builtLease', 's_up_done', 's_free_hello', 's_fl_neu', 's_fl_an']) { const t = safe(() => window.t(k), ''); if (!t || t === k) continue; still.r.push(new RegExp('^' + t.split(/\{\w+\}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$')); } }
  return still.r.some(r => r.test(s));
}

// ---------- 6. Foto-Licht: Anzeige-Werte gelten nur, während ein Bild gezeichnet wird (requestAnimationFrame), nie in der Rechnung ----------
let anzeige = 0, sprung = null;
const foto = { z: null, j: null, w: null };   // null = echt
const ZEIT = { morgen: 0.3, mittag: 0.5, abend: 0.775, nacht: 0.93 };
const oRAF = window.requestAnimationFrame.bind(window);
/* Beim Sprung gehört die Rechenzeit der Stadt: das Spielbild wird nur etwa 2× je Sekunde gezeichnet (langsame Geräte seltener), nach einer Eingabe (Karte schieben, Zoom) sofort wieder jedes Mal */
let bildT = 0, handT = -1e9, zeichnen = 1, tsAlt = -1, malMs = 0; for (const ev of ['pointermove', 'wheel']) addEventListener(ev, e => { if (ev === 'wheel' || e.buttons) handT = performance.now(); }, { capture: true, passive: true });
const einBild = (f, ts) => { const v = anzeige; anzeige = 1; try { return f(ts); } finally { anzeige = v; } };
K.bild = f => einBild(f);   // für den Foto-Modus (foto.js): f läuft mit Foto-Licht und Foto-Wetter; nur für sofortige Arbeit (nichts mit await)
const fotoAn = () => !!(window.FOTO && (FOTO.on || FOTO.rechnet));   // solange fotografiert wird, rechnet kein Sprung
window.requestAnimationFrame = f => { if (vonStumm()) return 0; const los = ts => {
    if (!sprung) return einBild(f, ts); const t = performance.now();
    if (ts !== tsAlt) { tsAlt = ts; zeichnen = t - bildT > (t - handT < 250 ? 0 : Math.max(450, Math.min(1500, malMs * 6))) ? 1 : 0; if (zeichnen) malMs = 0; }
    if (!zeichnen) return void oRAF(los); einBild(f, ts); bildT = performance.now(); malMs += bildT - t; }; return oRAF(los); };
K.echt = f => { const v = anzeige; anzeige = 0; try { return f(); } finally { anzeige = v; } };
const winter = () => foto.j === 3 || foto.w === 'schnee';
K.jz = () => anzeige ? (foto.w === 'schnee' ? 3 : foto.j) : null;
K.nebel = () => !anzeige || !foto.w ? null : foto.w === 'nebel' ? 1.4 : foto.w === 'klar' ? 0.2 : null;
const BILD = {   // Feld → Anzeige-Wert oder undefined (= echter Wert)
  time: () => foto.z ? ZEIT[foto.z] : undefined,
  rainT: () => foto.w ? (foto.w === 'regen' ? 30 : 0) : foto.j === 3 ? 0 : undefined,
  wet: () => foto.w === 'regen' ? 0.85 : foto.w ? 0 : undefined,
  snowT: () => foto.w ? (foto.w === 'schnee' ? 60 : 0) : foto.j != null && foto.j !== 3 ? 0 : undefined,
  snow: () => foto.w === 'regen' ? 0 : winter() ? 0.95 : foto.j != null ? 0 : undefined,
  thaw: () => winter() ? 0 : undefined,
};
const GOLD = 1e9;
/* js/momente.js rechnet im Bild-Takt (Schneemänner bauen, tauen …). Mit Foto-Licht arbeitet es auf einer Kopie von S.mom: Schneemänner sind im Bild zu sehen, kommen aber nie in den Stand */
let momKopie = null; const fotoLicht = () => !!(foto.z || foto.w || foto.j != null);
function momente(S) { let v = S.mom; const k = () => momKopie || (momKopie = v ? structuredClone(v) : undefined);
  Object.defineProperty(S, 'mom', { configurable: true, enumerable: true, get: () => anzeige && fotoLicht() ? k() : v, set: x => { if (anzeige && fotoLicht()) momKopie = x; else v = x; } }); momKopie = null; }
function felder(S) {
  for (const k in BILD) { let v = S[k]; const f = BILD[k]; Object.defineProperty(S, k, { configurable: true, enumerable: true, get: () => { if (anzeige) { const a = f(); if (a !== undefined) return a; } return v; }, set: x => { v = x; } }); }
  momente(S); if (K.geld) { if (!Number.isFinite(S.gold)) S.gold = 0; return; }   // 66-GELD: echte Kasse
  Object.defineProperty(S, 'gold', { configurable: true, enumerable: true, get: () => GOLD, set: () => { } });   // Kasse ohne Ende: jede Ausgabe und jede Einnahme verpufft
}

// ---------- 3. Stadt offen und gratis ----------
const E = Object.assign({ stufe: 1, zuzug: 1, zu: 0, tab: 'zeit' }, safe(() => JSON.parse(localStorage.getItem('leiste') || '{}'), {}));
const merke = () => safe(() => localStorage.setItem('leiste', JSON.stringify(E)));
K.unendlich = '<svg class="kr-unend" viewBox="0 0 17 9" width="34" height="18" shape-rendering="crispEdges" aria-hidden="true"><path fill="none" stroke="#7a4a10" stroke-width="2" stroke-linejoin="miter" d="M8.5 4.5L6 2H4L2 4v1l2 2h2l5-5h2l2 2v1l-2 2h-2z"/></svg>';
K.goldT = () => tx('gold');
let offen = 0;
function oeffnen() {   // Kosten, Stadtstufen, Baurechte und Bedingungen nur im Arbeitsspeicher dieser Sitzung
  if (offen || !window.SIM || !SIM.BDEF) return; offen = 1; const D = SIM.BDEF, set = (o, f, v) => { try { if (o[f] !== v) o[f] = v; } catch (e) { /* nur lesbar */ } };
  for (const k in D) { const d = D[k]; if (!K.geld /* 66-GELD */) set(d, 'cost', 0); set(d, 'tier', 0); set(d, 'rights', 0); delete d.need; delete d.req; delete d.nb; if (!K.geld) for (const e of d.lvs || []) { set(e, 'cost', 0); set(e, 'upCost', 0); } }
  const FL = safe(() => FLAECHE.FLDEF, null); if (FL && !K.geld /* 66-GELD */) for (const k in FL) { FL[k].kostenFeld = 0; if (FL[k].lvKosten) FL[k].lvKosten = FL[k].lvKosten.map(() => 0); }
  if (K.geld) for (const [k, c] of [['hotel', 9000], ['sternwarte', 7000], ['werk_t', 24000], ['werk_g', 24000], ['werk_k', 16000], ['talbaum', 500]]) { const d = D[k]; if (!d || d.cost) continue; set(d, 'cost', c); if (d.lvs && d.lvs[0] && !d.lvs[0].cost) set(d.lvs[0], 'cost', c); }   // 66-GELD: in der Geschichte ein Geschenk, hier mit Preis (sonst gäbe es Ertrag umsonst)
  // Bauten der Geschichte frei setzbar
  for (const [k, c] of [['hotel', 'fun'], ['sternwarte', 'public'], ['bahnsteig', 'public'], ['werk_t', 'industry'], ['werk_g', 'industry'], ['werk_k', 'fun']]) { const d = D[k], C = G.CATS.find(x => x.id === c); if (!d || !C) continue; d.hidden = 0; d.fixed = 0; if (!C.items.includes(k)) C.items.push(k); }
}
const STARTGELD = 30000, HILFE = 2500;   // 66-GELD
K.boot = (S, fresh) => {   // ganz am Anfang von sim.js boot(): vor Karte und Belegung
  /* 66-GELD: Art der gemeinsamen Welt. Neue Welt: Wahl aus dem Menü (fehlt sie: mit Geld). Welten von früher haben kein Feld und bleiben „frei bauen“ */
  if (fresh && WELT) { S.zwArt = window.ZUSAMMEN && ZUSAMMEN.wunschArt === 'frei' ? 'frei' : 'geld'; if (S.zwArt === 'geld') { S.gold = STARTGELD; S.diff = 'normal'; } }
  K.geld = !!(WELT || window.ZGAST) && S.zwArt === 'geld'; if (K.geld) E.stufe = 1;
  safe(oeffnen); sprung = null; faktor = 1;
  S.ring = 2; S.gebiete = safe(() => GEBIET.list().filter(a => !a.ring).map(a => a.id), S.gebiete || []);
  S.rights = 999; S.stage = Math.max(1, (window.G && G.STAGE ? G.STAGE.length : 2) - 1); S.speed = 1;
  if (fresh) S.ansehen = 400;
  felder(S);
};
K.nachBoot = (S, fresh) => {
  const F = S.flags, st = S.story; F.free = 1; F.reno_rathaus = 1; F.mieteOk = 1; F.kapEnd = 1; F.mtDone = 1; F.legende = 1; F.bil1 = 1; F.kreativ = 1; if (!(F.wm >= 4)) F.wm = 4; S.festN = Math.max(1, S.festN || 0); S.post = []; S.notF = 1;
  for (const o of safe(() => STORY.quests, [])) { st.done[o.id] = 1; st.intro[o.id] = 1; } st.done.platz = 1; st.i = safe(() => STORY.quests.length, 99);
  for (const b of S.b) if (b.closed && (b.t === 'rathaus' || b.t === 'baeckerei')) { b.closed = 0; safe(() => VIEW.changed('b', b)); }
  safe(() => G.releaseRosie()); for (const b of S.b) laden(b); safe(() => G.debug.hire());
  if (fresh) oST(() => safe(() => G.save(true)), 1500);
};
function laden(b) { if (b.betrieb === 'leer') b.betrieb = 'stadt'; }   // Läden sind sofort offen (kein Warten auf Pächter)
function gebaut(b) { const d = SIM.BDEF[b.t]; if (!d || d.paint) return; laden(b); if (d.lvs && E.stufe > 1) K.ausbau(b, E.stufe); safe(() => G.debug.hire()); }
K.ausbau = (b, ziel) => { let n = 0; rechnet++; try { while (n < 9 && (b.lv || 1) < ziel && SIM.upgrade(b)) n++; } finally { rechnet--; } return n; };

// ---------- 4. Einwohner ----------
const plaetze = () => safe(() => SIM.freieWohnungen(), []);
let holT = 0;
function hol(n) {   // +10 / +50: in Häppchen, damit nichts stockt
  if (holT) return; let da = 0; const frei = plaetze(); if (!frei.length) return sag(tx('keine'));
  let leer = 0; holT = 1; const los = () => { const t0 = jetzt(); rechnet++; try { while (da < n && frei.length && jetzt() - t0 < 14) { const k = SIM.setzeLeute(frei); if (k) { da += k; leer = 0; } else if (++leer > 3) break; } } finally { rechnet--; }
    if (da < n && frei.length && leer <= 3) return void oST(los, 0); holT = 0; safe(() => G.debug.hire()); safe(() => ui.update()); mal(true); sag(tx(da >= n || (da === 1 && !plaetze().length) ? (da === 1 ? 'ein1' : 'ein') : !plaetze().length ? 'voll' : da ? 'teils' : 'niemand', { n: da })); }; los();
}
let letzterTick = -1;
function kasse(S) {   // 66-GELD: nie pleite hängen bleiben – unter 500 G hilft das Land höchstens einmal am Spieltag aus
  if (!K.geld || S.gold >= 500 || S.zwHilf === S.day) return; S.zwHilf = S.day; const g = HILFE + Math.max(0, Math.round(-S.gold)); S.gold += g; const L = S.ledger; for (const k of ['today', 'month']) if (L && L[k]) L[k].s_l_hilfe = (L[k].s_l_hilfe || 0) + g; safe(() => ZUSAMMEN.hilfe(g)); }
function zuzug(S) {   // jede Spielstunde von 7 bis 20 Uhr ziehen ein paar Haushalte ein, solange Wohnungen frei sind
  if (S.tick === letzterTick) return; letzterTick = S.tick; kasse(S); if (!E.zuzug && !K.geld || holT || S.tick % 6) return; const h = S.time * 24; if (h < 7 || h > 20) return;
  const frei = plaetze(); if (!frei.length) return; const n = Math.max(1, Math.min(5, Math.round(frei.length * 0.08))); for (let i = 0; i < n; i++) if (!SIM.setzeLeute(frei)) break;
}

// ---------- 5. Zeit ----------
const TEMPO = [1, 10, 30], SPRUNG = { tag: 1, monat: 4, saison: 12 };   // 1 Monat im Spiel = 4 Tage, 1 Jahreszeit = 3 Monate (ein Jahr = 48 Tage dauert zu lange für einen Knopf)
let faktor = 1, schritt0 = null, setSpeed0 = null, schuld = 0, letzt = 0, bildNr = -1, mess = [], erreicht = 0, saveT = 0, simMs = 0;
const fein = () => sprung ? 0.4 : faktor >= 30 ? 0.2 : 0.1;   // Schrittweite (1 Takt der Bewohner = 2,08 s – bleibt weit darunter)
function rechne(ziel, budget) {   // höchstens „ziel“ Sekunden Spielzeit, höchstens „budget“ ms Rechenzeit → wirklich gelaufene Spielzeit
  const S = G.S, h = fein(), t0 = jetzt(); let lief = 0; const rahmen = SIM.inFrame; rechnet++; SIM.inFrame = true;
  try { K.echt(() => { while (lief < ziel - 1e-6) { const v = S.time, d = Math.min(h, ziel - lief); G._tick(0); schritt0.call(SIM, d); if (S.time !== v) { lief += d; zuzug(S); } else if (G.dialogOpen) break; if (jetzt() - t0 >= budget) break; } }); }
  finally { SIM.inFrame = rahmen; rechnet--; }
  return lief;
}
function schritt(d) {
  if (sprung || (window.FOTO && FOTO.rechnet)) return; const T = jetzt();
  if (!SIM.inFrame || faktor <= 3) { rechnet++; try { return K.echt(() => { const r = schritt0.call(SIM, d); zuzug(G.S); return r; }); } finally { rechnet--; } }
  const nr = document.timeline ? document.timeline.currentTime : Math.floor(T); if (nr === bildNr) return; bildNr = nr;   // einmal je Bild
  const real = Math.min(0.25, (T - letzt) / 1000 || 0); letzt = T; schuld = Math.min(schuld + real * faktor, faktor * 0.3);
  const l = rechne(schuld, Math.max(26, Math.min(60, (real * 1000 - simMs) * 0.9))); simMs = jetzt() - T; schuld -= l; mess.push([T, l]); while (mess.length && T - mess[0][0] > 4000) mess.shift();
  const w = (T - mess[0][0]) / 1000; erreicht = w > 0.7 ? mess.slice(1).reduce((a, x) => a + x[1], 0) / w : 0;
}
const neuMessen = () => { schuld = 0; letzt = jetzt(); mess = []; erreicht = 0; };
K.tempo = n => { if (window.ZUSAMMEN && ZUSAMMEN.zuzweit) return void ZUSAMMEN.tempo(n); /* 67-TEMPO */ if (n === 0) return void G.setSpeed(0); setSpeed0.call(G, Math.min(3, n)); faktor = n; neuMessen(); mal(true); };
const kanal = new MessageChannel();   // Takt ohne Warten auf das nächste Bild; Eingaben kommen dazwischen dran
K.sprung = tage => {   // echte Simulation im Zeitraffer; Bild bleibt bedienbar
  if (sprung || G.dialogOpen || fotoAn() || K.geld || (window.ZUSAMMEN && ZUSAMMEN.zuzweit) /* 67-TEMPO */) return Promise.resolve(false);
  return new Promise(ok => { sprung = { ziel: tage * SIM.DAY_SEC, lief: 0, t0: jetzt(), bilder: 0, max: 0, ok }; mal(true);
    const lauf = () => { const s = sprung; if (!s) return; if (fotoAn()) return void K.stopp(); if (s.lief >= s.ziel - 1e-6) return void ende(true);
      kanal.port2.postMessage(0); const t = jetzt(); s.lief += rechne(s.ziel - s.lief, 40); s.max = Math.max(s.max, jetzt() - t); s.bilder++; mal(); };
    kanal.port1.onmessage = lauf; kanal.port2.postMessage(0); });
};
function ende(ganz) { const s = sprung; if (!s) return false; sprung = null; kanal.port1.onmessage = null; neuMessen(); K.letzterSprung = { tage: s.lief / SIM.DAY_SEC, ms: Math.round(jetzt() - s.t0), bilder: s.bilder, max: Math.round(s.max) }; safe(() => G.save()); mal(true); s.ok(ganz); return true; }
K.stopp = () => ende(false);   // sofort und sauber: kein Schritt läuft danach noch, die Stadt steht dort, wo sie gerade war
Object.defineProperties(K, { faktor: { get: () => faktor }, erreicht: { get: () => erreicht }, laeuft: { get: () => !!sprung }, einst: { get: () => E }, foto: { get: () => foto } });
K.sparen = () => { if (sprung) return true; const T = jetzt(); if (faktor > 3 && T - saveT < 45000) return true; saveT = T; return false; };   // nur fürs automatische Speichern (sim.js saveSoon): beim Vorspulen nicht jeden Spieltag

// ---------- 7. Leiste ----------
const ICO = {   // gezeichnete Pixel-Symbole 11×11
  uhr: ['...ddddd...', '..dwwwwwd..', '.dwwwdwwwd.', 'dwwwwdwwwwd', 'dwwwwdwwwwd', 'dwwwwdddwwd', 'dwwwwwwwwwd', 'dwwwwwwwwwd', '.dwwwwwwwd.', '..dwwwwwd..', '...ddddd...'],
  foto: ['...........', '...dddd....', '.ddggggddd.', 'dgggggggryd', 'dggdddggggd', 'dgdbbwdgggd', 'dgdbbbdgggd', 'dgdbbbdgggd', 'dggdddggggd', '.ddddddddd.', '...........'],
  leute: ['...dd......', '..dhhd.dd..', '..dsssdhhd.', '..dssddssd.', '...ddrdssd.', '..drrrdddb.', '.drrrrrdbbd', '.drsrrsdbbd', '..dbbbddbbd', '..dbdbd.dd.', '..dd.dd....'],
  haus: ['.....r.....', '....rrr..d.', '...rrrrr.d.', '..rrrrrrrd.', '.rrrrrrrrr.', '..wwwwwww..', '..wbwwwbw..', '..wbwwwbw..', '..wwwdwww..', '..wwwdwww..', '.ggggggggg.'],
  frei: ['...........', '..dd.......', '..dyd......', '..dyyd.....', '..dyyyd....', '..dyyyyd...', '..dyyyd....', '..dyyd.....', '..dyd......', '..dd.......', '...........'],
  morgen: ['...........', '.....y.....', '..y..y..y..', '...y...y...', '.....o.....', '...ooooo...', 'yy.oyyyo.yy', '..ooyyyoo..', 'ggggggggggg', '.ggggggggg.', '...........'],
  mittag: ['.....y.....', '.y...y...y.', '..y.....y..', '....ooo....', '...oyyyo...', 'yy.oyyyo.yy', '...oyyyo...', '....ooo....', '..y.....y..', '.y...y...y.', '.....y.....'],
  abend: ['...........', '...........', '.....p.....', '..p.....p..', '...rrrrr...', '..rroooorr.', '..rooooor..', '..rooooor..', 'vvvvvvvvvvv', '.vvvvvvvvv.', '...vvvvv...'],
  nacht: ['...vvv...o.', '..vyyv.....', '.vyyv...o..', '.vyyv......', 'vyyyv......', 'vyyyv....o.', 'vyyyyv.....', '.vyyyyvvvv.', '.vyyyyyyyv.', '..vvyyyvv..', '....vvv....'],
  j0: ['...........', '...pp.pp...', '..ppppppp..', '..pppypppp.', '...ppppp...', '...pp.pp...', '.....g.....', '..gg.g.....', '...ggg.gg..', '.....ggg...', '.....g.....'],
  j1: ['....ggg....', '..ggggggg..', '.ggrgggrgg.', '.ggggggggg.', '.ggggrgggg.', '..ggggggg..', '....ddg....', '....dd.....', '....dd.....', '...dddd....', '...........'],
  j2: ['....ooo....', '..ooroooo..', '.oorooyooo.', '.ooooooroo.', '.oyooroooo.', '..ooooooo..', '....ddo....', '....dd..r..', '.o..dd.....', '...dddd.o..', '...........'],
  j3: ['.....b.....', '..b..b..b..', '...b.b.b...', '....bbb....', '.bbbbwbbbb.', '....bbb....', '...b.b.b...', '..b..b..b..', '.....b.....', '...........', '...........'],
  klar: ['...........', '...oo......', '..oyyo.....', '.oyyyyo....', '.oyyeeee...', '..oeewwee..', '..eewwwwee.', '.eewwwwwwe.', '..eeeeeee..', '...........', '...........'],
  nebel: ['...........', '..eeeeee...', '...........', '.eeeeeeeee.', '...........', 'eeeeeeeee..', '...........', '..eeeeeeeee', '...........', '.eeeeee....', '...........'],
  regen: ['...eeee....', '..eeeeeee..', '.eeeeeeeee.', '.eeeeeeeee.', '...........', '..b..b..b..', '.b..b..b...', '...........', '...b..b..b.', '..b..b..b..', '...........'],
  schnee: ['...eeee....', '..eeeeeee..', '.eeeeeeeee.', '.eeeeeeeee.', '...........', '..b...b....', '.....b...b.', '..b....b...', '....b....b.', '.b....b....', '...........'],
  zu: ['...........', '...........', '.....d.....', '....ddd....', '...ddddd...', '..ddd.ddd..', '.ddd...ddd.', '.dd.....dd.', '...........', '...........', '...........'],
  auf: ['...........', '...........', '...........', '.dd.....dd.', '.ddd...ddd.', '..ddd.ddd..', '...ddddd...', '....ddd....', '.....d.....', '...........', '...........'],
  raus: ['.dddddd....', '.dooood....', '.dooood..d.', '.dooood..dd', '.dooyddddd.', '.dooood..dd', '.dooood..d.', '.dooood....', '.dooood....', '.dddddd....', '...........'],
  disk: ['dddddddddd.', 'dbbwwwwbbdd', 'dbbwwdwbbbd', 'dbbwwdwbbbd', 'dbbwwwwbbbd', 'dbbbbbbbbbd', 'dbwwwwwwwbd', 'dbwddddwwbd', 'dbwwwwwwwbd', 'dbwwwwwwwbd', 'ddddddddddd'],
};
const PAL = { d: '#5a3010', w: '#fff6dc', g: '#6f9a45', b: '#5a8ac8', r: '#c2452f', y: '#ffd24a', o: '#e08a2a', s: '#f0c090', h: '#7a4a1c', p: '#e87aa0', v: '#4a4a8a', e: '#8f9aa0' };
const bild = {};
function ico(n) { if (!bild[n]) { const c = document.createElement('canvas'), M = ICO[n]; c.width = c.height = 11; const x = c.getContext('2d'); M.forEach((z, y) => { for (let i = 0; i < 11; i++) { const f = PAL[z[i]]; if (f) { x.fillStyle = f; x.fillRect(i, y, 1, 1); } } }); bild[n] = c.toDataURL(); } return '<img src="' + bild[n] + '" alt="">'; }
const CSS = '#kr{position:fixed;z-index:7;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 62px);font-family:inherit;color:#3a2410;pointer-events:none;-webkit-user-select:none;user-select:none}'
  + '#kr .kr-k,#kr .kr-b{pointer-events:auto;width:max-content;max-width:calc(100vw - 16px);box-sizing:border-box;background:linear-gradient(#f7e8c4,#f1dcab);border:3px solid #8a5228;border-radius:10px;box-shadow:0 0 0 2px #5a3010,inset 0 2px 0 #fff6dc,0 4px 0 1px rgba(45,22,6,.4)}'
  + '#kr .kr-k{display:flex;align-items:center;gap:3px;padding:3px}#kr .kr-b{margin:6px 0 0 62px;max-width:calc(100vw - 78px);padding:5px}'
  + '#kr button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:40px;min-height:40px;padding:2px 5px;border-radius:7px;border:2px solid #c9a46a;background:#fffaf0;font-family:inherit;font-size:15px;line-height:1;text-align:center;color:#3a2410;touch-action:manipulation}'
  + '#kr button:active{transform:translateY(1px)}#kr button.on{background:linear-gradient(#ffd98a,#eab04a);border-color:#8a5228}#kr button:focus-visible{outline:2px solid #3d7ac8}#kr button[disabled]{opacity:.45;cursor:default}'
  + '@media(hover:hover){#kr button:not(.on):not([disabled]):hover{background:#fff1cc}}'
  + '#kr button img{width:22px;height:22px;image-rendering:pixelated;display:block}#kr button small,#kr .kr-h{font-size:12px;line-height:1.05}#kr .kr-kl{min-width:34px}'
  + '#kr .kr-m{min-width:74px;max-width:96px;font-size:12px;line-height:1.1;text-align:center;padding:0 3px;color:#7a4a10}'
  + '#kr .kr-r{display:flex;flex-wrap:wrap;gap:4px;align-items:stretch}#kr .kr-r+.kr-r{margin-top:4px}#kr .kr-r>button{flex:1 1 0}#kr .kr-t button{flex-direction:row;gap:4px;min-height:34px;padding:1px 5px;font-size:14px}#kr .kr-t button img{width:16px;height:16px}'
  + '#kr .kr-t{border-bottom:2px dashed rgba(138,82,40,.35);padding-bottom:4px;margin-bottom:5px}#kr .kr-h{padding:2px;opacity:.85}#kr .kr-f button{min-height:38px;padding:1px 3px;min-width:46px}#kr .kr-f button img{width:18px;height:18px}#kr .kr-f button small{font-size:11px}'
  + '#kr .kr-p{height:16px;border:2px solid #8a5228;border-radius:6px;background:#fffaf0;overflow:hidden;flex:1 1 120px;align-self:center;min-width:110px}#kr .kr-p i{display:block;height:100%;width:0;background:linear-gradient(#ffd27a,#d99a2b)}'
  + '#kr .kr-warn{color:#b0301c;opacity:1}#kr .kr-lang{max-width:250px;line-height:1.2}'
  + '.kr-unend{vertical-align:middle;display:inline-block}'
  + 'body.kr-an #kpost,body.kr-an #kq,body.kr-an #kfirma,body.kr-an #goal,body.kr-an #nw-bell,body.kr-an:not(.kr-geld) #hrate,body.kr-an:not(.kr-geld) #hgold,body.kr-an #heroes,body.kr-an #bGoals,body.kr-an:not(.kr-geld) #bMoney{display:none!important}body.kr-geld #kr{display:none!important}' /* 66-GELD */
  + 'body.kr-welt #newg{display:none!important}' /* 63-ONLINETAB: Welten löscht man nur im Reiter „Online“ */ + 'body.kr-an:not(.kr-welt):not(.zb-gast):not(.zb-zwei) #htempo{display:none!important}' /* 67-TEMPO */ + 'body.kr-eng #kr .kr-b{display:none}body.kr-weg #kr,body.dlg-open #kr{display:none}'
  + '@media(max-width:560px){#kr button{min-width:36px;font-size:14px;padding:2px 4px}#kr .kr-m{min-width:58px;font-size:11px}#kr .kr-kl{min-width:32px}}'
  + '@media(max-height:460px){#kr{top:calc(env(safe-area-inset-top) + 58px)}#kr .kr-b{padding:4px}}';
let el = null, sig = '', malT = 0;
const knopf = (a, inh, an, extra) => { const c = [an ? 'on' : '', extra && extra.cls || ''].filter(Boolean).join(' '), t = extra && extra.t; return '<button type="button" data-k="' + a + '"' + (c ? ' class="' + c + '"' : '') + (an ? ' aria-pressed="true"' : '') + (t ? ' title="' + t + '" aria-label="' + t + '"' : '') + '>' + inh + '</button>'; };
function reihe(gr, werte, ist, pre) { return '<div class="kr-r kr-f" role="group" aria-label="' + tx(gr) + '">' + werte.map(([id, ic]) => { const n = tx(pre + '_' + (id == null ? 'frei' : id)); return knopf(pre + ':' + (id == null ? '' : id), ico(ic) + '<small>' + n + '</small>', ist === id, { t: tx(gr) + ': ' + n }); }).join('') + '</div>'; }
function koerper(frei) {
  let h = '<div class="kr-r kr-t">' + [...(window.ZUSAMMEN && ZUSAMMEN.zuzweit ? [] : [['zeit', 'uhr']]) /* 67-TEMPO */, ['foto', 'foto'], ['leute', 'leute'], ['stadt', 'haus']].map(([id, ic]) => knopf('tab:' + id, ico(ic) + '<span>' + tx('t_' + id) + '</span>', E.tab === id)).join('') + '</div>';
  if (E.tab === 'zeit') h += sprung ? '<div class="kr-r"><div class="kr-p"><i></i></div>' + knopf('stopp', tx('stopp')) + '</div>' : '<div class="kr-r">' + Object.keys(SPRUNG).map(k => knopf('sprung:' + k, '<span>' + tx(k) + '</span><small>' + (SPRUNG[k] > 1 ? tx('tage', { n: SPRUNG[k] }) : tx('tag1')) + '</small>')).join('') + '</div>';
  else if (E.tab === 'foto') h += reihe('licht', [[null, 'frei'], ['morgen', 'morgen'], ['mittag', 'mittag'], ['abend', 'abend'], ['nacht', 'nacht']], foto.z, 'z') + reihe('jahr', [[null, 'frei'], [0, 'j0'], [1, 'j1'], [2, 'j2'], [3, 'j3']], foto.j, 'j') + reihe('wetter', [[null, 'frei'], ['klar', 'klar'], ['nebel', 'nebel'], ['regen', 'regen'], ['schnee', 'schnee']], foto.w, 'w') + '<div class="kr-h">' + tx('nurbild') + '</div>';
  else if (E.tab === 'leute') h += '<div class="kr-r">' + knopf('hol:10', tx('p10') + '<small>' + tx('einw') + '</small>') + knopf('hol:50', tx('p50') + '<small>' + tx('einw') + '</small>') + knopf('zuzug', tx(E.zuzug ? 'an' : 'aus') + '<small>' + tx('zuzug') + '</small>', !!E.zuzug) + '</div><div class="kr-h">' + tx(frei === 1 ? 'wohn1' : 'wohn', { n: frei }) + '</div><div class="kr-r">' + knopf('selbst', tx(E.selbst ? 'an' : 'aus') + '<small>' + tx('selbst') + '</small>', !!E.selbst) + '</div><div class="kr-r">' + knopf('firmen', tx('firmen')) + knopf('pacht', tx('pacht')) + '</div><div class="kr-h kr-lang">' + tx(E.selbst ? 'selbstA' : 'selbstZ') + '</div>' + (window.ZUSAMMEN ? ZUSAMMEN.knopf(knopf) : '') /* 58-ZUSAMMEN */;   /* 50 */
  else h += '<div class="kr-h">' + tx('stufe') + '</div><div class="kr-r">' + [1, 2, 3, 9].map(n => knopf('stufe:' + n, n === 9 ? tx('max') : String(n), E.stufe === n)).join('') + '</div><div class="kr-r">' + knopf('speichern', ico('disk') + '<small>' + tx('speichern') + '</small>') + knopf('raus', ico('raus') + '<small>' + tx('raus') + '</small>') + '</div>' + (platz ? '<div class="kr-h kr-warn kr-lang">' + tx(platz === 'voll' ? 'vollT' : 'knappT') + '</div>' : '');
  return h;
}
let pT = 0; const PM = new MutationObserver(() => { if (pT) return; pT = 1; Promise.resolve().then(() => { pT = 0; for (const n of beob.values()) if (n.isConnected) safe(() => putzen(n)); }); }), beob = new Map();
function anbau() {   // Teile, die das Spiel erst später anlegt: „∞“ im oberen Band, Preis-Knöpfe
  if (K.geld) return;   // 66-GELD
  const h = document.getElementById('hgold'); if (h && !(h.nextElementSibling && h.nextElementSibling.classList.contains('kr-unend'))) { h.insertAdjacentHTML('afterend', K.unendlich); h.parentNode.title = tx('gold'); }
  for (const id of ['okb', 'sheet', 'tbar']) { const n = document.getElementById(id); if (n && beob.get(id) !== n) { beob.set(id, n); PM.observe(n, { childList: true, subtree: true, characterData: true }); } }
}
function mal(sofort) {
  if (!el || !window.G || !G.S) return; if (K.geld !== document.body.classList.contains('kr-geld')) document.body.classList.toggle('kr-geld', K.geld); /* 66-GELD: beim Gast steht die Art erst fest, wenn die Stadt da ist */ const T = jetzt(); if (!sofort && T - malT < 150) return; malT = T; anbau();
  const zz = !!(window.ZUSAMMEN && ZUSAMMEN.zuzweit); if (zz && E.tab === 'zeit') E.tab = 'foto'; const frei = E.tab === 'leute' && !E.zu ? plaetze().length : 0, pa = G.paused, s = [window.LANG, zz, E.zu, E.tab, E.stufe, E.zuzug, E.selbst, faktor, pa, !!sprung, foto.z, foto.j, foto.w, frei, platz].join('|');
  if (s !== sig) { sig = s; el.innerHTML = '<div class="kr-k">' + (zz ? [] : TEMPO) /* 67-TEMPO: zu zweit nur 1–3× (Tempo-Knopf oben rechts) */.map(n => knopf('tempo:' + n, n + '×', !pa && faktor === n)).join('') + '<div class="kr-m"></div>' + knopf('klapp', ico(E.zu ? 'auf' : 'zu'), false, { cls: 'kr-kl', t: tx(E.zu ? 'auf' : 'zu') }) + '</div>' + (E.zu ? '' : '<div class="kr-b">' + koerper(frei) + '</div>'); }
  const p = sprung ? Math.floor(sprung.lief / sprung.ziel * 100) : 0, m = sprung ? tx('springt', { p }) : platz ? tx(platz === 'voll' ? 'volls' : 'knapp') : pa ? tx('pause') : faktor <= 3 ? tx('kreativ') : erreicht ? tx('echt', { n: erreicht >= 9.5 ? Math.round(erreicht) : erreicht.toFixed(1) }) : tx('messe');
  { const e = el.querySelector('.kr-m'); if (e && e.textContent !== m) e.textContent = m; if (e) e.classList.toggle('kr-warn', !!platz && !sprung); } if (sprung) { const i = el.querySelector('.kr-p i'); if (i) i.style.width = p + '%'; }
  const breit = innerWidth >= 900 && innerHeight >= 600, w = window.ui;   // Handy: beim Bauen nur die Tempo-Zeile, unter Fenstern ganz weg
  document.body.classList.toggle('kr-eng', !breit && !!(G.ghost || G.tool)); document.body.classList.toggle('kr-weg', !!(w && w.open) && !breit);
}
let toast0 = () => { };
function sag(s) { safe(() => toast0.call(ui, s, false, true)); }
function klick(a, w) {
  safe(() => window.SND && SND.play('klick'));
  if (a === 'tempo') K.tempo(+w); else if (a === 'klapp') { E.zu = E.zu ? 0 : 1; merke(); }
  else if (a === 'tab') { E.tab = w; merke(); } else if (a === 'sprung') K.sprung(SPRUNG[w]); else if (a === 'stopp') K.stopp();
  else if (a === 'z') foto.z = w || null; else if (a === 'j') foto.j = w === '' ? null : +w; else if (a === 'w') foto.w = w || null;
  else if (a === 'hol') hol(+w); else if (a === 'zuzug') { E.zuzug = E.zuzug ? 0 : 1; merke(); } else if (a === 'firmen') safe(() => FIRMEN.menu({ r: 'betr' })); else if (a === 'pacht') safe(() => FIRMEN.alleP()); else if (a === 'selbst') { E.selbst = E.selbst ? 0 : 1; merke(); } else if (a === 'stufe') { E.stufe = +w; merke(); }
  else if (a === 'speichern') { G.save(true); const l = safe(() => FWSPEICHER.stat.last, null); sag(tx(l && !l.ok ? 'schlecht' : platz ? 'knappT' : 'gespeichert')); } else if (a === 'raus') K.raus(); else if (a === 'zusammen') ZUSAMMEN.open(); /* 58-ZUSAMMEN */
  mal(true);
}
K.raus = () => { K.stopp(); safe(() => G.save(true)); if (WELT) { /* 63-ONLINETAB: zurück zum Reiter „Online“ */ if (window.parent !== window) return void window.parent.postMessage({ fogwick: 'mainmenu', online: 1 }, '*'); return void (location.href = '../index.html?screen=online'); } location.href = location.pathname; };
// Kosten sind 0: leere Preise „(0 G)“ an Knöpfen weglassen
const NULLG = /\s*(?:\((?:\+\s*)?0\u00a0?\s?G\)|·\s*0\u00a0?\s?G(?![\w/]))/g;
function putzen(n) { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let k; while ((k = w.nextNode())) if (k.data.indexOf('0') >= 0) { const v = k.data.replace(NULLG, ''); if (v !== k.data) k.data = v; } }
function spaet() {   // alle Dateien sind geladen
  window.setInterval = oSI; window.setTimeout = oST;
  if (!window.G || !window.SIM || !window.ui) return; document.body.classList.add('kr-an'); if (WELT) document.body.classList.add('kr-welt'); /* 63-ONLINETAB */ if (K.geld) document.body.classList.add('kr-geld'); /* 66-GELD */
  schritt0 = SIM.step; SIM.step = function (d) { return schritt(d); }; for (const k in schritt0) SIM.step[k] = schritt0[k];
  setSpeed0 = G.setSpeed; G.setSpeed = function (n) { if (n === 0) setSpeed0.call(G, 0); else if (faktor > 3 && G.paused) { setSpeed0.call(G, 3); neuMessen(); } else { setSpeed0.call(G, Math.min(3, n)); faktor = n; neuMessen(); } mal(true); };   // Pause aus → weiter im gewählten Tempo
  toast0 = ui.toast; ui.toast = function (s, minor) { { const e = window.event; if (rechnet || !e || !e.isTrusted || jetzt() - tippT > 900 || unnoetig(String(s))) return; } return toast0.call(ui, s, minor, true); };
  ui.banner = () => { }; ui.fluester = () => { };
  safe(() => { REGIE.enabled = false; }); safe(() => { LERN.off = true; });
  if (window.NEWS) { NEWS.add = () => null; NEWS.toast = () => false; NEWS.card = () => null; }
  if (window.FUND) { FUND.reveal = () => null; FUND.cut = () => { }; }
  G.on('event', e => { if (e && e.type === 'built' && e.b) safe(() => gebaut(e.b)); });
  { const o = G.buildingInfo; G.buildingInfo = function (b) { const I = o.apply(this, arguments); safe(() => { const B = typeof b === 'object' && b.t ? b : SIM.bOf(b && b.id || b), D = B && SIM.BDEF[B.t]; if (!I || !D || K.geld /* 66-GELD */) return; for (const a of I.actions) { a.label = String(a.label).replace(NULLG, ''); a.cost = 0; }
      const i = I.actions.findIndex(a => a.id === 'up'); if (i >= 0 && D.lvs && (B.lv || 1) + 1 < D.lvs.length) I.actions.splice(i + 1, 0, { id: 'krvoll', cost: 0, label: tx('vollaus'), fn: () => K.ausbau(B, 9) }); }); return I; }; }
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'kr'; el.setAttribute('role', 'toolbar'); document.body.appendChild(el);
  for (const ev of ['pointerdown', 'pointerup', 'wheel', 'touchstart', 'dblclick']) el.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; e.stopPropagation(); const i = b.dataset.k.indexOf(':'); klick(i < 0 ? b.dataset.k : b.dataset.k.slice(0, i), i < 0 ? '' : b.dataset.k.slice(i + 1)); });
  oSI(() => safe(() => mal()), 250); mal(true); letzt = jetzt();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', spaet); else spaet();
})();
