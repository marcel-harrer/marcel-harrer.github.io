// NEUIGKEITEN: Glocken-Stapel (Grundkonzept 25, Stadtleben-Regie 1.3/1.6/1.8) – Agent STADTLEBEN.
// · Glocken-Knopf in der linken Knopf-Spalte (gleiche Lücken-Suche wie Lupe/Gazette/Fall-Tafel), Zahl = ungelesen.
// · Stapel (höchstens 30 Einträge): Szenen der Stadtleben-Regie mit „Zuschauen“ (läuft) bzw. „Hinspringen“ (vorbei) + Ergebnis-Zeile,
//   und alle Spiel-Meldungen, die nicht als Karte kommen müssen. Gleichartige werden gebündelt („3 Umzüge heute“).
// · Meldungs-Bremse: ui.toast läuft über NEWS.toast (Haken „// NEWS“ in ui.js). Antworten auf eigene Handlungen kommen sofort,
//   alles andere höchstens 1 Karte je 8 s, gleichartige zusammengefasst, Unwichtiges nur in den Stapel. Nie während Bauen/Fenster/Lektion.
// · Einstellung Ruhig / Normal / Alle + „nach dem Zuschauen: zurück / hier bleiben“ (im Stapel und im Menü), gespeichert im Browser.
// Spielstand: G.S.sl.feed (fehlt bei alten Ständen → wird still angelegt).
(function () {
  'use strict';
  const $ = id => document.getElementById(id), en = () => window.LANG === 'en', L2 = (de, e) => en() ? e : de;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tx = o => o == null ? '' : typeof o === 'string' ? o : (en() ? o.en : o.de) || o.de || '';
  const KEY = 'fogwick_news', MAX = 30, GAP = 8000;

  // ---------- Einstellungen ----------
  let set = { lv: 'normal', back: 1, f: 'alle' };   // MELD: f = gemerkter Filter (alle|wichtig|leute|stadt)
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && ['ruhig', 'normal', 'alle'].includes(s.lv)) set.lv = s.lv; if (s && s.back != null) set.back = s.back ? 1 : 0; if (s && ['alle', 'wichtig', 'leute', 'stadt'].includes(s.f)) set.f = s.f; } catch (e) { /* egal */ }
  const saveSet = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* egal */ } };
  const LV = { ruhig: ['Ruhig', 'Quiet'], normal: ['Normal', 'Normal'], alle: ['Alle', 'All'] };

  // ---------- Spielstand ----------
  function F() { const S = window.G && G.S; if (!S) return null; const sl = S.sl || (S.sl = {}); if (!Array.isArray(sl.feed)) sl.feed = []; if (sl.fv !== 26) mig(sl); return sl.feed; }
  const now = () => { const S = G.S; return (S.day || 0) + (S.time || 0); };

  // ---------- MELD: Stufen A/B/C, Faden, Tageskopf (Meldungen-Konzept 0.26) ----------
  // A = wichtig (Karte, „Offen“), B = interessant (eigene Zeile, Glocken-Zahl), C = Hintergrund (nur Zahl im Tageskopf)
  const QUIET = /^(s_rain|w_rain|s_dawn|s_lamp_|s_abend_spaet|s_festTime|s_q_done|heute$|x:)/;   // nie eine Zeile im Stapel (w_rain = gleicher Text wie s_rain!)
  const B_K = /^(sl\d|fam_|entm_|entn|s_pachtNeu$|s_fa_ok$|s_fa_bought$|s_wishDone$|s_wb_done$|nebelpost$|s_stageUp$|rep_neu_|bilanz$|leiter_gz$)/;   /* LW3-8: bilanz = Monatsbilanz-Zeile (story.js) */
  const PPL = /^(sl\d|fam_|tal_|wl_|s_n_verknallt|s_unfall|entm_|entn)/;
  const ROWS_A = 12, ROWS_C = 16, DAYS_ROWS = 3, DAYS_HEAD = 7;
  let pinC = [], pinT = -1e9, pinRe = null;
  function pinList() {   // angeheftete Personen (ui.js speichert sie im Browser) → [{id, f}]
    const t = performance.now(); if (t - pinT < 1500) return pinC; pinT = t; pinC = []; pinRe = null;
    try { const ids = JSON.parse(localStorage.getItem('nebeltal_pins') || '[]').map(Number), P = (G.S && G.S.people) || []; for (const id of ids) { const p = P.find(x => x.id === id); if (p) pinC.push({ id, f: p.first || p.name || '' }); } } catch (e) { /* egal */ }
    const ns = pinC.map(p => String(p.f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean); if (ns.length) try { pinRe = new RegExp('(^|[^\\p{L}])(' + ns.join('|') + ')(?![\\p{L}])', 'u'); } catch (e) { pinRe = null; }
    return pinC;
  }
  const tAll = o => typeof o === 'string' ? o : o ? (o.de || '') + ' ' + (o.en || '') : '';
  function pinHit(o) { const P = pinList(); if (!P.length || !o) return false; if (o.who && o.who.some(id => P.some(p => p.id === id))) return true; return !!(pinRe && pinRe.test(tAll(o.t))); }
  function pinWho(id) { const P = pinList(), p = P.find(x => x.id === id); if (!p) return []; const L = F() || [], td = Math.floor(now()); return L.filter(o => Math.floor(o.d) >= td - 1 && o.lv !== 'C' && ((o.who && o.who.includes(id)) || (p.f && new RegExp('(^|[^\\p{L}])' + String(p.f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'u').test(tAll(o.t))))); }
  function lvOf(o) { const c = o.cat, k = o.k || ''; if (c === 'antrag' || c === 'lage' || c === 'warn') return 'A'; if (B_K.test(k)) return 'B'; return pinHit(o) ? 'B' : 'C'; }
  const isPpl = o => pinHit(o) || PPL.test(o.k || '') || o.cat === 'familie' || !!(o.who && o.who.length);
  function HD(d) { const sl = G.S.sl || (G.S.sl = {}), H = sl.heads || (sl.heads = {}); d = d == null ? Math.floor(now()) : d; return H[d] || (H[d] = { r: null, u: null, rain: 0, n: {} }); }
  function cnt(k, cat, lv) { const n = HD().n, inc = x => { n[x] = (n[x] || 0) + 1; };
    if (/^sl\d/.test(k)) inc('sz'); else if (cat === 'antrag' && !/^(antr|entr)\d/.test(k)) inc('an'); else if (/^(s_movedIn|s_ar_|s_umzug|s_tp_neu|s_mieteUmzug|s_mieteWeg)/.test(k)) inc('zu');
    else if (/^(built$|s_up_done|s_ba_done|s_renovated|s_fixed|s_builtHome|s_builtLease)/.test(k)) inc('bau'); else if (/^rep_/.test(k)) inc('rep'); else if (lv === 'C') inc('c'); }
  function step(par, t) { const h = par.h || (par.h = []); h.push({ t, d: now() }); while (h.length > 4) h.shift(); par.u = 1; }
  function prune(L) {   // 3 Tage mit Zeilen (je Tag höchstens 12 A/B + 16 C), 7 Tage nur Tageskopf
    const td = Math.floor(now()), per = {};
    for (let i = 0; i < L.length; i++) { const o = L[i], dd = Math.floor(o.d); if (o.op && dd < td - 3) o.op = 0; const c = o.lv === 'C' ? 'c' : 'b', key = dd + c; per[key] = (per[key] || 0) + 1;
      if ((dd < td - DAYS_ROWS + 1 && !o.op) || per[key] > (c === 'c' ? ROWS_C : ROWS_A)) { L.splice(i--, 1); } }
    const H = G.S.sl.heads; if (H) for (const d in H) if (+d < td - DAYS_HEAD + 1) delete H[d];
  }
  // alter Spielstand: fehlende Felder still berechnen, Tagesabrechnung/Regen/„Heute in Fogwick“ in den Tageskopf, Entscheidungen an den Antrag hängen
  function mig(sl) {
    sl.fv = 26; const L = sl.feed; if (!G.S) return; const nums = s => (String(s).match(/[−-]?\d[\d.,\u00a0 ]*/g) || []).map(x => +x.replace(/[^\d]/g, ''));
    for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; if (!o || typeof o !== 'object') { L.splice(i, 1); continue; } const k = String(o.k || ''), dd = Math.floor(o.d || 0);
      if (k === 's_dawn') { const v = nums(tx(o.t)).slice(-2); if (v.length === 2) { const h = HD(dd); h.r = v[0]; h.u = v[1]; } L.splice(i, 1); continue; }
      if (/^(s_rain|w_rain)$/.test(k)) { HD(dd).rain = 1; L.splice(i, 1); continue; }
      { const tt = String(tx(o.t) || '').trim(); if (QUIET.test(k) || (!/\s/.test(tt) && /_/.test(tt))) { L.splice(i, 1); continue; } }   // auch rohe Schlüssel
      const fm = /^(antr|entr)(\d+)$/.exec(k); if (fm) { const par = L.find(x => x.k === (fm[1] === 'antr' ? 'ant' : 'ent') + fm[2]); if (par) { step(par, o.t); par.op = 0; par.u = o.u ? 1 : par.u; L.splice(i, 1); continue; } }
      if (o.lv == null) { o.lv = lvOf(o); o.op = o.lv === 'A' && /^(ant|ent)\d/.test(k) && !L.some(x => x.k === (k.startsWith('ant') ? 'antr' : 'entr') + k.replace(/^\D+/, '')) && dd >= Math.floor(now()) - 2 ? 1 : 0; }
    }
    prune(L);
  }

  // ---------- Einträge ----------
  // e = { k: Art (Bündeln), cat: familie|lage|antrag|szene|meldung|routine, ic: Bildchen, col, t: {de,en}|string, bun: {de,en} mit {n}, sid, x, y, res }
  let seq = 1, live = {};
  const allowed = cat => cat !== 'routine';   // MELD: alles wird gezählt/gespeichert, die Stufe „Ruhig“ filtert erst beim Zeigen
  function add(e) {
    const L = F(); if (!L || !e) return null; if (!allowed(e.cat || 'szene')) return null;
    const k0 = String(e.k || ''); if (QUIET.test(k0)) return null;   // MELD: Tagesabrechnung, Regen, „Heute in Fogwick“, Story-Karten nie als Zeile
    if (bad(e.t)) return null;   // nie einen Satz mit nicht ersetztem Platzhalter in den Stapel
    // MELD Faden: Entscheidung hängt sich an den Antrag (bzw. an die Szene, aus der er kam)
    const fm = /^(antr|entr)(\d+)$/.exec(k0); if (fm) { const pk = (fm[1] === 'antr' ? 'ant' : 'ent') + fm[2], par = L.find(x => x.k === pk || x.ak === pk); if (par) { step(par, e.t); par.op = 0; upd(); return par; } }
    if (e.nid) { const par = L.find(x => x.id === e.nid); if (par) { step(par, { de: 'Bitte ans Rathaus', en: 'Request to the town hall' }); par.ak = k0; par.op = 1; par.lv = 'A'; cnt(k0, 'antrag', 'A'); L.splice(L.indexOf(par), 1); L.unshift(par); upd(); return par; } }
    const d = Math.floor(now()); let o = e.k ? L.find(x => x.k === e.k && Math.floor(x.d) === d && !x.sid === !e.sid && x.bun) : null;
    const lv = lvOf({ k: k0, cat: e.cat || 'szene', t: e.t, who: e.who }); cnt(k0, e.cat || 'szene', lv);
    if (o && e.bun) { o.n = (o.n || 1) + 1; o.t = e.t; o.d = now(); o.u = 1; if (lv < o.lv) o.lv = lv; if (e.sid) { o.sid = e.sid; o.x = e.x; o.y = e.y; o.res = null; } L.splice(L.indexOf(o), 1); L.unshift(o); upd(); return o; }
    o = { id: (Date.now() % 1e9) * 10 + (seq++ % 10), k: k0, cat: e.cat || 'szene', ic: e.ic || 'info', col: e.col || 'blau', t: e.t, bun: e.bun || null, n: 1, d: now(), u: lv === 'C' ? 0 : 1, sid: e.sid || 0, x: e.x, y: e.y, res: e.res || null, lv };
    if (e.who) o.who = e.who; if (lv === 'A' && (e.cat === 'antrag')) o.op = 1;
    L.unshift(o); prune(L); upd(); return o;
  }
  function bad(t) { const v = [].concat(typeof t === 'string' ? [t] : t ? [t.de, t.en] : ['']); return v.some(x => !x || /\{|undefined|null|NaN|:\s*\.?$|:\s*\.$/.test(String(x))); }
  function patch(id, p) { if (p && p.res && bad(p.res)) p.res = null; const L = F(); const o = L && L.find(x => x.id === id); if (o) Object.assign(o, p); upd(); return o; }
  // MELD: Glocken-Zahl = nur B und A ohne eigenes Symbol (Anträge zählen am Postfach); bei „Ruhig“ nur A
  const counts = x => x.u && x.lv !== 'C' && !x.ak && x.cat !== 'antrag' && (set.lv !== 'ruhig' || x.lv === 'A' || pinHit(x));
  const unread = () => { const L = F(); return L ? L.filter(counts).length : 0; };

  // ---------- Meldungs-Bremse (ui.toast → NEWS.toast) ----------
  let lastIn = 0, lastShown = -1e9; const q = [];
  for (const ev of ['pointerdown', 'keydown', 'click']) addEventListener(ev, () => { lastIn = performance.now(); }, true);
  // Text → Schlüssel aus den Sprachtabellen ({x} = Platzhalter), damit „Familie Hale zieht ein!“ und „Ida zieht ein!“ gleich sind
  let TPL = null, TPLL = '';
  /* 31-PERF4: Vorlagen-Liste vorab in Häppchen (VIEW.idle) bauen – sonst kostet die erste Meldung je Sitzung 50–160 ms (gedrosselt), z. B. Welcome Week am Campus.
     Ergebnis gleich wie unten: gleiche Schlüssel-Reihenfolge, später dazugekommene Schlüssel werden angehängt, geänderte Texte → wie bisher ganz neu bauen. */
  let PRE = null;
  const tplAdd = (L, k, v) => { if (typeof v !== 'string' || v.length > 160) return; const lit = v.replace(/\{[a-z]+\}/g, '').length; if (lit < 7) return;
    try { const re = new RegExp('^' + v.split(/\{[a-z]+\}/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.{1,60}?)') + '$'); re.exec('#'); re.exec('#'); L.push([k, re, lit]); } catch (e) { /* egal */ } };   /* exec einmal: der Browser übersetzt den Ausdruck erst beim ersten Gebrauch – das war der eigentliche Hänger */
  function preTpl(ms) { const lang = en() ? 'en' : 'de', D = window.I18N && I18N[lang]; if (!D || (TPL && TPLL === lang)) return false; if (!PRE || PRE.lang !== lang) { const ks = Object.keys(D); PRE = { lang, ks, vs: ks.map(k => D[k]), i: 0, L: [] }; }
    const t0 = performance.now(); while (PRE.i < PRE.ks.length && performance.now() - t0 < ms) { const i = PRE.i++; tplAdd(PRE.L, PRE.ks[i], PRE.vs[i]); }
    return PRE.i < PRE.ks.length; }
  setTimeout(function preGo() { if (window.VIEW && VIEW.idle) VIEW.idle(preTpl, 'newsTpl'); else setTimeout(preGo, 2000); }, 6000);
  function preUse(lang) { const D = window.I18N && I18N[lang], P = PRE; PRE = null; if (!P || P.lang !== lang || P.i < P.ks.length || !D) return null; const ks = Object.keys(D); if (ks.length < P.ks.length) return null;
    for (let i = 0; i < P.ks.length; i++) if (ks[i] !== P.ks[i] || D[ks[i]] !== P.vs[i]) return null;
    for (let i = P.ks.length; i < ks.length; i++) tplAdd(P.L, ks[i], D[ks[i]]); P.L.sort((a, b) => b[2] - a[2]); return P.L; }
  function tpl() {
    const lang = en() ? 'en' : 'de'; if (TPL && TPLL === lang) return TPL;
    { const L = preUse(lang); if (L) { TPLL = lang; TPL = L; return TPL; } }   /* 31-PERF4 */
    TPLL = lang; TPL = [];
    const D = window.I18N && I18N[lang]; if (!D) return TPL;
    for (const k in D) { const v = D[k]; if (typeof v !== 'string' || v.length > 160) continue; const lit = v.replace(/\{[a-z]+\}/g, '').length; if (lit < 7) continue;
      try { TPL.push([k, new RegExp('^' + v.split(/\{[a-z]+\}/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.{1,60}?)') + '$'), lit]); } catch (e) { /* egal */ } }
    TPL.sort((a, b) => b[2] - a[2]); return TPL;
  }
  // MELD: gleicher Text unter zwei Schlüsseln (w_rain = s_rain) → feste Gleichsetzung, sonst gewinnt der zuerst geladene Schlüssel
  const ALIAS = { w_rain: 's_rain' };
  function keyM(s) { s = String(s || ''); for (const [k, re] of tpl()) { const m = re.exec(s); if (m) return [ALIAS[k] || k, m.slice(1), k]; } return null; }   /* LW3-9: [2] = Original-Schlüssel für zwei() */
  function zwei(km, s) { try { const k = km && km[2], D = window.I18N && I18N.de && I18N.de[k], E = window.I18N && I18N.en && I18N.en[k], C = en() ? E : D; if (typeof D !== 'string' || typeof E !== 'string' || typeof C !== 'string') return String(s); const v = {}; (C.match(/\{[a-z]+\}/g) || []).forEach((x, i) => { if (v[x] == null) v[x] = km[1][i]; }); const f = T => pN(T.replace(/\{[a-z]+\}/g, x => v[x] != null ? v[x] : x)); return { de: f(D), en: f(E) }; } catch (e) { return String(s); } }   /* LW3-9: Meldung aus i18n-Schlüssel in beiden Sprachen in den Stapel (folgt dem Sprachwechsel) */
  const pN = x => window.pName ? window.pName(x) : x;
  function keyOf(s) { const m = keyM(s); return m ? m[0] : null; }
  const WARN = /^(s_mieteWeg|s_mieteUmzug|s_unfall$|s_fa_weg|s_no_|s_druck|s_bk_)/;   // MELD: Unfall mit Arzt ist keine Warnung mehr
  const FAM = /^(s_movedIn|s_ar_moved|s_ar_moved1|s_ar_split|s_n_verknallt|s_umzug|s_mieteWeg|s_mieteUmzug)$/;
  const BUN = {
    s_movedIn: ['{n} Haushalte ziehen ein', '{n} households move in'], s_ar_moved: ['{n} Zuzüge heute', '{n} arrivals today'], s_ar_moved1: ['{n} Zuzüge heute', '{n} arrivals today'],
    s_umzug: ['{n} Umzüge heute', '{n} moves today'], s_mieteUmzug: ['{n} Umzüge wegen der Miete', '{n} moves because of the rent'], s_mieteWeg: ['{n} Wegzüge wegen der Miete', '{n} left because of the rent'],
    s_n_verknallt: ['{n} neue Schwärmereien', '{n} new crushes'], s_unfall: ['{n} kleine Unfälle', '{n} small accidents'], s_unfallArzt: ['{n} kleine Unfälle', '{n} small accidents'],
    s_wishDone: ['{n} Wünsche erfüllt', '{n} wishes granted'], s_wb_done: ['{n} Wünsche erfüllt', '{n} wishes granted'], s_pachtNeu: ['{n} neue Pächter', '{n} new tenants'],
    s_ba_done: ['{n} Häuser ausgebaut', '{n} homes extended'], s_ba_doneF: ['{n} Häuser ausgebaut', '{n} homes extended'], s_fa_ok: ['{n} Firmen gegründet', '{n} companies founded'], s_up_done: ['{n} Bauten ausgebaut', '{n} buildings upgraded'],
    built: ['{n} Bauten fertig', '{n} buildings done'], s_builtHome: ['{n} Bauten fertig', '{n} buildings done'], s_builtLease: ['{n} Bauten fertig', '{n} buildings done'],
  };
  const ICON = k => !k ? 'info' : /moved|movein|umzug|miete|ar_|tp_neu|builtHome/i.test(k) ? 'haus' : /verknallt/.test(k) ? 'herz' : /unfall/.test(k) ? 'pflaster' : /wish|wb_/.test(k) ? 'blume' : /dawn|geld|bk_/.test(k) ? 'brief' : 'info';
  const busy = () => { try { return !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!(window.STORY && STORY.showing) || !!(window.REGIE && REGIE.busy) || !!$('sfb-panel') || !!(window.LERN && LERN.current) || document.body.classList.contains('mo-foto'); } catch (e) { return false; } };
  const bellBusy = () => { try { return !!(window.ui && ui.open) || !!(G.ghost || G.tool) || !!(window.STORY && STORY.showing) || !!(window.REGIE && REGIE.busy) || !!$('sfb-panel') || document.body.classList.contains('mo-foto'); } catch (e) { return false; } };
  // true = übernommen (zeigt selbst später oder nur im Stapel), false = ui.toast zeigt sofort wie bisher
  function toast(s, minor) {
    try {
      if (!window.G || !G.S) return false;
      if (performance.now() - lastIn < 1500) return false;                                         // Antwort auf eine eigene Handlung
      if ((window.STORY && STORY.tutorial) || (G.S.flags && G.S.flags.arrival)) return false;        // Einführung: wie bisher
      const km = keyM(s), k = km ? km[0] : null, warn = !!(k && WARN.test(k)), story = !k, cat = warn ? 'warn' : k && FAM.test(k) ? 'familie' : 'meldung';
      // MELD: Tageskopf statt Zeile (Abrechnung, Wetter)
      if (k === 's_dawn' && km) { const v = km[1].slice(-2).map(x => +String(x).replace(/[^\d]/g, '')); if (v.length === 2 && v.every(isFinite)) { const h = HD(); h.r = v[0]; h.u = v[1]; } }
      if (k === 's_rain') HD().rain = 1;
      // MELD Faden: Unfall hängt sich an die Szene derselben Person von heute (kein zweiter Eintrag); mit Arzt nie eine Karte
      let quiet = k === 's_unfallArzt', done = false;
      if (km && (k === 's_unfall' || k === 's_unfallArzt')) { const nm = String(km[1][0] || ''), L = F() || [], td = Math.floor(now());
        const ids = nm ? ((G.S.people || []).filter(p => p.first === nm).map(p => p.id)) : [], par = nm && L.find(o => Math.floor(o.d) === td && /^sl\d/.test(o.k) && ((o.who && o.who.some(id => ids.includes(id))) || tAll(o.t).includes(nm))); if (par) { step(par, zwei(km, s)); done = true; upd(); } }   /* LW3-9 */
      if (!done) add({ k: k || ('x:' + s), cat, ic: ICON(k), col: warn ? 'orange' : 'blau', t: km ? zwei(km, s) : String(s), /* LW3-9 */ bun: k && BUN[k] ? { de: BUN[k][0], en: BUN[k][1] } : null });
      // MELD: Karten je Stufe (Konzept Tab. 6): A immer; kleine Karten (Morgen-Abrechnung, Lampen, Abend) ab „Normal“; B nur bei „Alle“; C nie
      const A = warn || story || k === 's_q_done' || k === 's_stageUp', small = !!(k && /^(s_dawn|s_lamp_|s_abend_spaet|s_festTime)/.test(k)), lv = k ? lvOf({ k, cat, t: String(s) }) : 'A';
      const show = !quiet && k !== 's_rain' && (A || (small && set.lv !== 'ruhig') || (lv === 'B' && set.lv === 'alle'));
      if (show) q.push({ s: String(s), minor: !!minor, k: k || ('x:' + s), t0: performance.now(), warn });
      pump(); return true;
    } catch (e) { return false; }
  }
  function pump() {
    const t = performance.now(); for (let i = q.length - 1; i >= 0; i--) if (t - q[i].t0 > 30000) q.splice(i, 1);   // zu alt: steht ja im Stapel
    if (!q.length || t - lastShown < GAP || busy()) return;
    // MELD: höchstens 1 fremde Karte zugleich sichtbar, Deckel je Minute nach Stufe (Ruhig 2, Normal 3, Alle 5)
    { const box = $('toasts'), vis = box && [...box.children].some(c => c.dataset.nw && !c.classList.contains('out')); if (vis) return;
      for (let i = minT.length - 1; i >= 0; i--) if (t - minT[i] > 60000) minT.splice(i, 1); if (minT.length >= ({ ruhig: 2, normal: 3, alle: 5 })[set.lv]) return; }
    const a = q.shift(), same = q.filter(x => x.k === a.k); for (const x of same) q.splice(q.indexOf(x), 1);
    let s = a.s; if (same.length && a.k === 's_dawn') s = same[same.length - 1].s; /* NA26: Tages-Meldung nur die neueste */ else if (same.length) { const b = BUN[a.k]; s = b ? (en() ? b[1] : b[0]).replace('{n}', same.length + 1) : a.s + ' ' + L2('(+' + same.length + ' weitere)', '(+' + same.length + ' more)'); }
    lastShown = t; minT.push(t); cards++; try { window.ui && ui.toast && ui.toast(s, a.minor && !a.warn, true); const box = $('toasts'), f = box && box.firstElementChild; if (f && f.textContent === s) f.dataset.nw = '1'; } catch (e) { /* egal */ }
  }
  const minT = []; let cards = 0;   // MELD: gezeigte fremde Karten (Deckel je Minute, Zählung für Tests)
  // für die Regie: eine wichtige Karte (Antrag, Gefahr) – geht durch dieselbe Bremse
  function card(s, warn) { q.push({ s, minor: false, k: 'sl:' + s, t0: performance.now(), warn: !!warn }); pump(); }
  setInterval(pump, 400);

  // ---------- Glocken-Knopf ----------
  const css = `
#nw-bell{position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:230px;z-index:6;width:50px;height:50px;min-height:0;padding:0;border-radius:50%;border:3px solid var(--wood,#8a5228);background:var(--pap,#f7e8c4);box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 2px 0 var(--papL,#fff6dc),inset 0 -4px 0 var(--papD,#e3c98f),0 4px 0 2px rgba(45,22,6,.45);display:none;align-items:center;justify-content:center}
#nw-bell.on{display:flex}#nw-bell canvas{width:30px;height:30px;image-rendering:pixelated;pointer-events:none}
#nw-bell:active{transform:translateY(3px) scale(.94)}
#nw-bell b{position:absolute;right:-6px;top:-6px;min-width:22px;height:22px;padding:0 4px;border-radius:11px;background:#d8402a;border:2px solid #5a1a0c;color:#fff6dc;font:700 13px/18px Px,monospace;text-align:center;box-shadow:inset 0 2px 0 #ff8a6a;display:none}
#nw-bell.n b{display:block}#nw-bell.ring{animation:nw-ring 1.2s ease-in-out 2}
#nw-bell.orange{border-color:#f08a2a}
@keyframes nw-ring{0%,100%{transform:rotate(0)}15%{transform:rotate(-14deg)}30%{transform:rotate(12deg)}45%{transform:rotate(-8deg)}60%{transform:rotate(5deg)}}
#sheet.knews{display:flex;flex-direction:column;width:min(96vw,560px)}
#sheet.knews .body{display:flex;flex-direction:column;min-height:0;flex:1}
#sheet.knews .nw-list{overflow-y:auto;overflow-x:hidden;min-height:0;flex:1;touch-action:pan-y;display:flex;flex-direction:column;gap:4px;padding-right:2px}
.nw-it{display:flex;align-items:center;gap:8px;padding:4px 6px;border:2px solid #c8a46a;background:#fbf1d8;color:#3b2414;border-radius:6px}
.nw-it.u{border-color:#e0a030;background:#fff6dc}.nw-it.live{border-color:#4a9a6a}
.nw-it canvas{flex:none;width:27px;height:27px;image-rendering:pixelated}
.nw-it span{flex:1;min-width:0;display:flex;flex-direction:column}.nw-it b{font-size:15px;line-height:1.12;font-weight:600;overflow-wrap:anywhere}
.nw-it small{font-size:13px;line-height:1.1;opacity:.8;overflow-wrap:anywhere}
.nw-it button{flex:none;min-height:36px;padding:2px 8px;font-size:14px}
.nw-set{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.nw-set button{flex:1 1 150px;min-height:36px;padding:2px 6px;font-size:14px}
.nw-empty{padding:10px 4px;opacity:.75}
/* MELD: Filter-Reihe + Zahnrad fest, nur die Liste scrollt; Tageskopf, „Offen“ */
.nw-set{flex:none;margin:0 0 6px}
.nw-flt{display:flex;gap:4px;flex:none;margin:0 0 6px}.nw-flt button{flex:1 1 0;min-width:0;min-height:36px;padding:2px 3px;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sheet.knews h2.nw-h{display:flex;align-items:center;gap:8px;padding-right:52px;min-height:44px;margin-bottom:4px}.nw-h span{flex:1;min-width:0}
#sheet.knews .nw-g{flex:none;width:44px;min-height:36px;height:36px;display:flex;align-items:center;justify-content:center;padding:0}.nw-g canvas{width:20px;height:20px;image-rendering:pixelated;pointer-events:none}
.nw-sec{flex:none;font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#a04e10;padding:2px 2px 0}
.nw-day{flex:none;display:flex;flex-direction:column;padding:4px 8px;margin-top:4px;border-radius:6px;background:#ecd6a6;border:2px solid #b8894a;color:#3b2414}
.nw-day[role=button]{cursor:pointer}.nw-dh{display:flex;align-items:center;gap:6px;min-height:22px}.nw-dh b{flex:1;min-width:0;font-size:15px;font-weight:700;text-transform:uppercase;letter-spacing:.03em}
.nw-dh canvas{flex:none;image-rendering:pixelated}.nw-dh .nw-rc{width:18px;height:18px}.nw-dh .nw-cv{width:14px;height:14px;transition:transform .15s}.nw-day.auf .nw-cv{transform:rotate(180deg)}
.nw-day small{font-size:13px;line-height:1.2;opacity:.85;overflow-wrap:anywhere}.nw-jr{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 2px}.nw-jr .nw-jp{flex:0 1 auto;min-height:40px;padding:2px 10px;font-size:14px;line-height:1.1;display:inline-flex;align-items:center;gap:8px}.nw-jp i{font-style:normal}.nw-jp i.p{color:#2e7a3c}.nw-jp i.m{color:#8e2010}.nw-jr .nw-jp.warn{border-color:#b0362a;color:#8e2010}.nw-jp::after{content:'›';opacity:.6;margin-left:2px}   /* KLEIN M4 */
.nw-geld i{font-style:normal;margin-right:8px}.nw-geld i+i{color:#8e2010}.nw-geld i:first-child{color:#2e7a3c}
.nw-it{flex:none}.nw-it.op{border-color:#f08a2a;background:#fff0d8}.nw-it.pp{box-shadow:inset 4px 0 0 #e0a030}.nw-it small.nw-st{font-size:12px;opacity:.7}
.nw-more{flex:none;min-height:36px;padding:2px 8px;font-size:14px;align-self:flex-start}
@media (max-height:430px){#sheet.knews .nw-it b{font-size:14px}#sheet.knews h2{margin-bottom:2px}}
`;
  let bell = null;
  function ensure() {
    if (!$('nw-css')) { const st = document.createElement('style'); st.id = 'nw-css'; st.textContent = css; document.head.appendChild(st); }
    if (bell && bell.isConnected) return bell; if (!document.body || !window.SLART) return null;
    bell = document.createElement('button'); bell.id = 'nw-bell'; bell.type = 'button';
    const c = document.createElement('canvas'), src = SLART.bell(); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); bell.appendChild(c); bell.appendChild(document.createElement('b'));
    bell.addEventListener('pointerdown', e => e.stopPropagation()); bell.onclick = e => { e.stopPropagation(); open(); }; document.body.appendChild(bell); return bell;
  }
  let lastN = 0, placeT = 0;
  function upd() {
    const b = ensure(); if (!b) return; const L = F(); const n = unread(), hide = !L || !L.length || (bellBusy() && !(window.LRKEEP && LRKEEP())) || document.body.classList.contains('kregie');   // 28-LINKS
    b.classList.toggle('on', !hide); b.classList.toggle('n', n > 0); b.querySelector('b').textContent = n > 99 ? '99' : String(n);
    b.setAttribute('aria-label', L2('Neuigkeiten', 'News') + (n ? ' (' + n + ')' : '')); b.title = L2('Neuigkeiten', 'News');
    b.classList.toggle('orange', !!(window.STADTLEBEN && STADTLEBEN.urgent));
    const nA = L ? L.filter(x => counts(x) && x.lv === 'A').length : 0;   // MELD: nur A lässt die Glocke wackeln (oranger Rand), B erhöht nur die Zahl
    b.classList.toggle('orange', !!(window.STADTLEBEN && STADTLEBEN.urgent) || nA > 0);
    if (nA > lastN && !hide) { b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); } lastN = nA;
    if (!hide) place();
  }
  // freie Lücke in der linken Spalte, unterhalb von Lupe und Gazette (dieselbe Hindernis-Suche wie finder.js / momente.js)
  function place() {
    if (window.LRAIL) { if (bell.style.top) bell.style.removeProperty('top'); return; }   // FEST: Glocke hat einen festen Platz (finder.js LRAIL), keine Lückensuche mehr
    const t = performance.now(); if (t - placeT < 700 && bell.style.top) return; placeT = t;
    const b = bell, skip = e => e === b || b.contains(e) || e.id === 'game' || e.tagName === 'CANVAS' || e === document.body || e === document.documentElement, iv = [];
    for (let y = 52; y < innerHeight - 56; y += 6) for (const xx of [20, 50]) { const hit = document.elementsFromPoint(xx, y).find(e => !skip(e) && e.getBoundingClientRect().height < 140 && getComputedStyle(e).pointerEvents !== 'none' && !(e.closest && e.closest('#toasts,#banner,#rot,#sl-bar'))); if (hit) { const r = hit.getBoundingClientRect(); iv.push([r.top, r.bottom]); y = Math.max(y, r.bottom - 4); break; } }
    let top = 60; for (const id of ['fi-btn', 'mo-gzb']) { const e = $(id); if (e && !e.hidden && getComputedStyle(e).display !== 'none') { const r = e.getBoundingClientRect(); if (r.height) top = Math.max(top, r.bottom + 10); } }
    for (let k = 0; k < 30; k++) { const c = iv.find(([a, b2]) => a < top + 58 && b2 > top - 8); if (!c) break; top = c[1] + 10; }
    if (top + 50 > innerHeight - 8) top = Math.max(60, innerHeight - 58);
    b.style.top = Math.round(top) + 'px';
  }
  setInterval(() => { try { upd(); } catch (e) { /* egal */ } }, 500);

  // ---------- Stapel-Fenster ----------
  function when(d) {
    const S = G.S, td = Math.floor(now()), dd = Math.floor(d), h = Math.floor((d - dd) * 24), m = Math.floor(((d - dd) * 24 - h) * 6) * 10, hm = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
    return dd === td ? hm : dd === td - 1 ? L2('gestern', 'yesterday') + ' ' + hm : L2('Tag ', 'day ') + (dd + 1);
  }
  function text(o) { return o.n > 1 && o.bun ? tx(o.bun).replace('{n}', o.n) : tx(o.t); }
  // ---------- MELD: Neuigkeiten-Liste (Tageskopf, „Offen“, Grenzen je Tag, Filter, Zahnrad) ----------
  let openSig = '', expD = {}, expC = {}, gearOn = false;
  const SPR = {}, SPAL = { k: '#3b2414', g: '#8a6a44', l: '#c8a46a', w: '#fff6dc' };
  const GEAR = ['....kk....', '.k.kggk.k.', 'kgkggggkgk', '.kggkkggk.', 'kggk..kggk', 'kggk..kggk', '.kggkkggk.', 'kgkggggkgk', '.k.kggk.k.', '....kk....'];
  const CHEV = ['.......', 'k.....k', 'kk...kk', '.kk.kk.', '..kkk..', '...k...', '.......'];
  function spr(id, rows, sc) { const k = id + sc; if (SPR[k]) return SPR[k]; const c = document.createElement('canvas'); c.width = rows[0].length * sc; c.height = rows.length * sc; const x = c.getContext('2d');
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const col = SPAL[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i * sc, j * sc, sc, sc); } } }); return (SPR[k] = c); }
  const put = (el, src) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); el.replaceWith(c); return c; };
  const fmtG = v => Math.round(v).toLocaleString(en() ? 'en-US' : 'de-DE');
  const cut = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };
  function dayLabel(dd) {
    const td = Math.floor(now()), S = G.S, o = S.day; let c = null; try { S.day = dd; c = G.calendar ? G.calendar() : null; } catch (e) { c = null; } finally { S.day = o; }
    const ds = c && c.short ? c.short : L2('Tag ', 'Day ') + (dd + 1), nm = dd === td ? L2('Heute', 'Today') : dd === td - 1 ? L2('Gestern', 'Yesterday') : '';
    return nm ? nm + ' · ' + ds : ds;
  }
  function headLine(h) {
    const n = h.n || {}, P = (v, de1, deN, en1, enN) => v ? v + ' ' + (v === 1 ? L2(de1, en1) : L2(deN, enN)) : '';
    const a = [P(n.sz, 'Szene', 'Szenen', 'scene', 'scenes'), P(n.an, 'Antrag', 'Anträge', 'request', 'requests'), P(n.zu, 'Zuzug/Umzug', 'Zu- und Umzüge', 'move', 'moves'), P(n.bau, 'Bau fertig', 'Bauten fertig', 'build done', 'builds done'), P(n.rep, 'Reparatur', 'Reparaturen', 'repair', 'repairs'), P(n.c, 'weitere', 'weitere', 'more', 'more')].filter(Boolean);
    return a.length ? a.join(' · ') : L2('ein ruhiger Tag', 'a quiet day');
  }
  // KLEIN M4: Sprünge aus dem Tageskopf von heute – Geld → Kasse, neue Wünsche → Wunschbrett, Läden mit Problem → Läden-Übersicht („Probleme zuerst“)
  function jumpN(hd) { const S = G.S, n = hd.n || (hd.n = {}); let wu = 0, lp = 0;
    try { wu = (S.wishes || []).filter(w => w.day === S.day).length; } catch (e) { wu = 0; }
    try { if (window.SIM && SIM.betriebe) lp = SIM.betriebe().filter(x => x.zu || (x.gruende || []).some(k => k !== 'werbung')).length; } catch (e) { lp = 0; }
    n.wu = Math.max(n.wu || 0, wu); n.lp = lp; return { wu: n.wu, lp }; }
  function jumps(hd) { const j = jumpN(hd), a = [];
    a.push('<button class="ghost nw-jp" data-jp="geld">' + (hd.r != null ? '<i class="p">+' + esc(fmtG(hd.r)) + '\u00a0G</i><i class="m">−' + esc(fmtG(hd.u || 0)) + '\u00a0G</i>' : esc(L2('Kasse', 'Coffers'))) + '</button>');
    if (j.wu) a.push('<button class="ghost nw-jp" data-jp="wunsch">' + esc(j.wu === 1 ? L2('1 neuer Wunsch', '1 new wish') : L2(j.wu + ' neue Wünsche', j.wu + ' new wishes')) + '</button>');
    if (j.lp) a.push('<button class="ghost nw-jp warn" data-jp="laeden">' + esc(j.lp === 1 ? L2('1 Laden mit Problem', '1 shop in trouble') : L2(j.lp + ' Läden mit Problem', j.lp + ' shops in trouble')) + '</button>');
    return '<div class="nw-jr">' + a.join('') + '</div>'; }
  function jump(k) { try { ui.close(); } catch (e) { /* egal */ } setTimeout(() => { try { if (k === 'geld') ui.geld ? ui.geld() : ui.finance('bal'); else if (k === 'wunsch') ui.post('wish'); else if (k === 'laeden') { if (ui.firmen) ui.firmen(); else ui.geld(); } } catch (e) { /* egal */ } }, 30); }
  // KLEIN M4: gemeinsames „gelesen“ – Akte einer Person geöffnet → ihre Zeilen in der Glocke sind gelesen (umgekehrt löscht das Öffnen der Liste den Chip-Punkt, beide lesen o.u)
  function readWho(id) { const L = F(); if (!L || id == null) return 0; let n = 0; const pw = pinWho(id); for (const o of L) if (o.u && ((o.who && o.who.includes(id)) || pw.includes(o))) { o.u = 0; n++; } if (n) upd(); return n; }
  function wrapFile() { const u = window.ui; if (!u || typeof u.file !== 'function') return false; if (u.file._nw) return true;
    const of = u.file, w = function (d) { const r = of.apply(this, arguments); try { const id = d && typeof d === 'object' ? d.id : d; if (id != null && !(window.BESUCH && BESUCH.visiting)) readWho(+id); } catch (e) { /* egal */ } return r; }; for (const k in of) w[k] = of[k]; w._nw = 1; u.file = w; return true; }
  { let n = 0; const iv = setInterval(() => { if (wrapFile() || ++n > 60) clearInterval(iv); }, 300); }
  function vis(o) {   // Stufe (Ruhig/Normal/Alle) + Filter
    const lvOk = set.lv === 'alle' ? true : set.lv === 'ruhig' ? (o.lv === 'A' || (o.lv === 'B' && pinHit(o))) : o.lv !== 'C';
    const fOk = set.f === 'wichtig' ? o.lv === 'A' : set.f === 'leute' ? isPpl(o) : set.f === 'stadt' ? !isPpl(o) : true;
    return { lvOk, fOk };
  }
  function rowH(o) {
    const SL = window.STADTLEBEN, lv = !!(o.sid && SL && SL.running(o.sid)), can = o.x != null && o.y != null;
    let btn = o.op ? '<button class="pri" data-nw="p" data-id="' + o.id + '">' + esc(L2('Öffnen', 'Open')) + '</button>'
      : lv ? '<button class="pri" data-nw="w" data-id="' + o.id + '">' + esc(L2('Zuschauen', 'Watch')) + '</button>' : can ? '<button class="ghost" data-nw="j" data-id="' + o.id + '">' + esc(L2('Hinspringen', 'Go there')) + '</button>' : '';
    if (o.bil && !o.op && !lv) btn = '<button class="ghost" data-nw="b" data-id="' + o.id + '">' + esc(L2('Ansehen', 'View')) + '</button>';   /* LW3-8: Monatsbilanz öffnen */
    let sm = when(o.d) + (o.res ? ' · ' + tx(o.res) : '');
    if (o.op && /^(ant|ent)\d/.test(o.ak || o.k)) { const ak = o.ak || o.k, rec = /^ant\d/.test(ak) && window.STADTLEBEN ? (STADTLEBEN.antraege || []).find(a => 'ant' + a.id === ak) : null, left = Math.max(1, Math.min(3, Math.ceil((rec ? rec.due : o.d + 3) - now() - 0.01))); if (left >= 1) sm += ' · ' + L2('noch ' + left + (left === 1 ? ' Tag' : ' Tage'), left + (left === 1 ? ' day left' : ' days left')); }
    const st = (o.h || []).map(x => cut(tx(x.t), 46)).join(' › ');
    return '<div class="nw-it' + (o.u ? ' u' : '') + (lv ? ' live' : '') + (o.op ? ' op' : '') + (pinHit(o) ? ' pp' : '') + '" data-ic="' + esc(o.ic) + '"><span class="nw-ic"></span><span><b>' + esc(text(o)) + '</b><small>' + esc(sm) + '</small>' + (st ? '<small class="nw-st">' + esc(st) + '</small>' : '') + '</span>' + btn + '</div>';
  }
  function open(re) {
    if (!window.ui || !ui._sheet || !G.S) return false; const L = F() || [], td = Math.floor(now()), H = (G.S.sl && G.S.sl.heads) || {};
    const keepTop = re === true && $('nw-list') ? $('nw-list').scrollTop : 0; if (re !== true) { expD = {}; expC = {}; }
    const ppSort = a => set.f === 'leute' ? a.slice().sort((x, y) => (pinHit(y) ? 1 : 0) - (pinHit(x) ? 1 : 0)) : a;
    // Offen (nur A mit offener Antwort, höchstens 3)
    const opn = L.filter(o => o.op && vis(o).fOk).slice(0, 3);
    let h = opn.length ? '<div class="nw-sec">' + esc(L2('Offen', 'Open')) + '</div>' + opn.map(rowH).join('') : '';
    // Tage (neuester oben): heute 6 Zeilen, gestern 4, davor nur Tageskopf
    const days = new Set(); for (const o of L) if (!o.op) days.add(Math.floor(o.d)); for (const d in H) days.add(+d); days.add(td);
    for (const dd of [...days].filter(d => d > td - DAYS_HEAD && d <= td).sort((a, b) => b - a)) {
      const age = td - dd, hd = H[dd] || { n: {} }, all = L.filter(o => Math.floor(o.d) === dd && !o.op && vis(o).fOk);
      const main = ppSort(all.filter(o => vis(o).lvOk)), rest = all.filter(o => !vis(o).lvOk), lim = age === 0 ? 6 : age === 1 ? 4 : 0;
      const showMain = expD[dd] ? main : main.slice(0, lim), more = main.length - showMain.length, openC = !!expC[dd], chev = rest.length || (lim === 0 && main.length);
      h += '<div class="nw-day' + (openC ? ' auf' : '') + '" data-day="' + dd + '"' + (chev ? ' role="button"' : '') + '><div class="nw-dh"><b>' + esc(dayLabel(dd)) + '</b>' + (hd.rain ? '<span class="nw-rain"></span>' : '') + (chev ? '<span class="nw-chev"></span>' : '') + '</div>' +
        (hd.r != null && age > 0 ? '<small class="nw-geld"><i>+' + esc(fmtG(hd.r)) + ' G</i> <i>−' + esc(fmtG(hd.u || 0)) + ' G</i></small>' : '') + '<small>' + esc(headLine(hd)) + '</small>' + (age === 0 ? jumps(hd) : '') + '</div>';   // KLEIN M4: heute sind Geld, Wünsche und Läden Sprung-Knöpfe
      h += showMain.map(rowH).join('');
      if (more > 0 && lim > 0) h += '<button class="ghost nw-more" data-more="' + dd + '">' + esc(L2('+ ' + more + ' weitere', '+ ' + more + ' more')) + '</button>';
      if (openC) h += (lim === 0 ? main.concat(rest) : rest).map(rowH).join('') || '<p class="nw-empty">' + esc(L2('Keine Einzelheiten mehr gespeichert.', 'No details kept for this day.')) + '</p>';
    }
    if (!L.length && !Object.keys(H).length) h = '<p class="nw-empty">' + esc(L2('Noch ist es ruhig in Fogwick.', 'All quiet in Fogwick so far.')) + '</p>';
    const FL = [['alle', 'Alle', 'All'], ['wichtig', 'Wichtig', 'Important'], ['leute', 'Leute', 'People'], ['stadt', 'Stadt', 'Town']];
    const html = '<h2 class="nw-h"><span>' + esc(L2('Neuigkeiten', 'News')) + '</span><button class="' + (gearOn ? 'pri' : 'ghost') + ' nw-g" id="nw-gear" aria-label="' + esc(L2('Einstellungen', 'Settings')) + '"><span class="nw-gi"></span></button></h2><div class="body"><div class="nw-flt">' + FL.map(f => '<button class="' + (set.f === f[0] ? 'pri' : 'ghost') + '" data-nf="' + f[0] + '">' + esc(L2(f[1], f[2])) + '</button>').join('') + '</div>' +
      (gearOn ? '<div class="nw-set"><button class="ghost" id="nw-lv">' + esc(L2('Meldungen: ', 'Notices: ') + (en() ? LV[set.lv][1] : LV[set.lv][0])) + '</button><button class="ghost" id="nw-bk">' + esc(L2('Nach dem Zuschauen: ', 'After watching: ') + (set.back ? L2('zurück', 'go back') : L2('hier bleiben', 'stay'))) + '</button></div>' : '') +
      '<div class="nw-list" id="nw-list">' + h + '</div></div>';
    const sh = ui._sheet('news', html, null, 'kfit knews');
    sh.querySelectorAll('.nw-it').forEach(el => put(el.querySelector('.nw-ic'), SLART.pict(el.dataset.ic, 3)));
    sh.querySelectorAll('.nw-rain').forEach(el => put(el, SLART.pict('regen', 2)).className = 'nw-rc');
    sh.querySelectorAll('.nw-chev').forEach(el => put(el, spr('chev', CHEV, 2)).className = 'nw-cv');
    { const gi = sh.querySelector('.nw-gi'); if (gi) put(gi, spr('gear', GEAR, 2)); }
    const t0 = performance.now(), early = ev => ev && ev.isTrusted && performance.now() - t0 < 350;
    sh.querySelectorAll('[data-nw]').forEach(b => { b.onclick = ev => { if (early(ev)) return; const o = L.find(x => x.id === +b.dataset.id); if (!o) return; ui.close(); const SL = window.STADTLEBEN;
      if (b.dataset.nw === 'p') { try { ui.post('post'); } catch (e) { /* egal */ } } else if (b.dataset.nw === 'b') { o.u = 0; setTimeout(() => { try { ui.finance('bal'); } catch (e) { /* egal */ } }, 30); } /* LW3-8 */ else if (b.dataset.nw === 'w' && SL) SL.watch(o.sid); else if (SL) SL.jump(o.x, o.y); }; });
    sh.querySelectorAll('[data-nf]').forEach(b => { b.onclick = ev => { if (early(ev)) return; set.f = b.dataset.nf; saveSet(); open(true); }; });
    sh.querySelectorAll('[data-jp]').forEach(b => { b.onclick = ev => { ev.stopPropagation(); if (early(ev)) return; jump(b.dataset.jp); }; });   // KLEIN M4
    sh.querySelectorAll('[data-day]').forEach(b => { b.onclick = ev => { if (early(ev) || !b.querySelector('.nw-cv')) return; const d = +b.dataset.day; expC[d] = !expC[d]; open(true); }; });
    sh.querySelectorAll('[data-more]').forEach(b => { b.onclick = ev => { if (early(ev)) return; expD[+b.dataset.more] = 1; open(true); }; });
    $('nw-gear').onclick = ev => { if (early(ev)) return; gearOn = !gearOn; open(true); };
    if ($('nw-lv')) $('nw-lv').onclick = () => { set.lv = set.lv === 'normal' ? 'alle' : set.lv === 'alle' ? 'ruhig' : 'normal'; saveSet(); open(true); };
    if ($('nw-bk')) $('nw-bk').onclick = () => { set.back = set.back ? 0 : 1; saveSet(); open(true); };
    if (keepTop && $('nw-list')) $('nw-list').scrollTop = keepTop;
    if (re !== true) { for (const o of L) o.u = 0; try { window.SND && SND.play('blase'); } catch (e) { /* egal */ } }
    upd(); return true;
  }
  // Menü: Zeile „Meldungen: …“ (Hülle wie momente.js, keine fremde Datei geändert)
  function menuHook() {
    if ($('nw-mlv')) return; const anchor = $('kreg'); if (!anchor) return;
    const b = document.createElement('button'); b.id = 'nw-mlv'; b.className = 'ghost'; b.textContent = L2('Meldungen: ', 'Notices: ') + (en() ? LV[set.lv][1] : LV[set.lv][0]);
    b.onclick = () => { set.lv = set.lv === 'normal' ? 'alle' : set.lv === 'alle' ? 'ruhig' : 'normal'; saveSet(); b.textContent = L2('Meldungen: ', 'Notices: ') + (en() ? LV[set.lv][1] : LV[set.lv][0]); };
    anchor.insertAdjacentElement('afterend', b);
  }
  function wrapMenu() {
    const u = window.ui; if (!u || typeof u.menu !== 'function') return false; if (u.menu._nw) return true;
    const om = u.menu, w = function () { const r = om.apply(this, arguments); try { menuHook(); } catch (e) { /* egal */ } return r; }; for (const k of ['_mom', '_dev']) if (om[k]) w[k] = om[k]; w._nw = 1; u.menu = w; return true;
  }
  { let n = 0; const iv = setInterval(() => { if (wrapMenu() || ++n > 60) clearInterval(iv); }, 300); }

  window.NEWS = {
    add, patch, open, toast, card, get list() { return (F() || []).slice(); }, get unread() { return unread(); }, keyOf,
    get level() { return set.lv; }, set level(v) { if (LV[v]) { set.lv = v; saveSet(); } }, get back() { return !!set.back; }, set back(v) { set.back = v ? 1 : 0; saveSet(); },
    allowed, get queue() { return q.length; }, _pump: pump, _reset() { lastShown = -1e9; q.length = 0; lastIn = 0; minT.length = 0; },
    readWho, _jumpN: () => jumpN(HD()),   // KLEIN M4
    pinHit, pinWho, pinList, lvOf, get cards() { return cards; }, get heads() { return (G.S && G.S.sl && G.S.sl.heads) || {}; },   // MELD: für Chips (ui.js), Blasen (render.js) und Tests
  };
})();
