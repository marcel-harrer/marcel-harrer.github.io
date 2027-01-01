// gruppen.js – Gruppen & Vereine, Stufe A „sichtbar machen“ (Konzept work60/Gruppen und Vereine.md, Grundkonzept Punkt 45)
// Daten: js/gruppen-katalog.js (window.GRUPPEN_KATALOG). Aktiv in Stufe A: die 5 Bestands-Cliquen (people.js p.group) + „The Fog Watchers /
// Die Nebelgucker“ (p.group2, gegründet nach Wilmas erstem Flackern) mit spoilerfreiem Sichtungsbuch (4 Kapitel-1-Einträge).
// Zeigt: Gruppen-Karte (Akte-Chip, Gebäude-Fenster, Hausansicht, Finder), Finder-Suchwort/Filter, Zeile „Treffpunkt von …“.
// Speichert nur S.grp (Register) und p.group2 – alte Spielstände ergänzen sich still. Kein neuer Knopf, kein HUD-Wert.
// Haken in fremden Dateien (markiert // GRUPPE bzw. /* GRUPPE */): ui.js (Akte-Chip, Gebäude-Fenster), finder.js (Suche), hausansicht.js (Zeile).
(() => {
  'use strict';
  const K = () => window.GRUPPEN_KATALOG;
  const LG = () => (window.LANG === 'en' ? 'en' : 'de');
  const S = () => (window.G && G.S) || null;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´]/g, '').replace(/[^a-z0-9 ]+/g, ' ');   // wie finder.js
  const TX = {
    de: { clique: 'Clique', verein: 'Verein', leute: '{n} Leute', leute1: '1 Person', treff: 'Treffpunkt', zeit: 'Meist', uhr: '{a}–{b} Uhr', fehlt: 'noch keiner – am liebsten {o}', mit: 'Mitglieder ({n})', book: 'Sichtungsbuch',
      bookLeer: 'Noch leer. Die Klappstühle stehen bereit.', back: 'Zurück', finder: 'Im Finder zeigen', treffVon: 'Treffpunkt von:', eintrag: 'Eintrag {n}', jemand: 'jemand', karte: 'Gruppe', worte: ['gruppe', 'gruppen', 'verein', 'vereine', 'clique', 'cliquen', 'club'],
      neuT: 'Neu im Tal: {g}', neuL: '{n} Leute, Treffpunkt {o}. Tippe in einer Akte auf den Gruppennamen.', est: 'Est. {n}' },
    en: { clique: 'Clique', verein: 'Club', leute: '{n} people', leute1: '1 person', treff: 'Meeting place', zeit: 'Usually', uhr: '{a}–{b}', fehlt: 'none yet – they would like {o}', mit: 'Members ({n})', book: 'Sightings log',
      bookLeer: 'Still empty. The folding chairs are ready.', back: 'Back', finder: 'Show in finder', treffVon: 'Meeting place of:', eintrag: 'Entry {n}', jemand: 'someone', karte: 'Group', worte: ['group', 'groups', 'club', 'clubs', 'clique', 'cliques', 'society'],
      neuT: 'New in the valley: {g}', neuL: '{n} people, meeting at {o}. Tap the group name in a resident file.', est: 'Est. {n}' },
  };
  const tx = (k, o) => { let s = TX[LG()][k]; if (s == null) s = TX.de[k] == null ? k : TX.de[k]; if (o) for (const q in o) s = String(s).split('{' + q + '}').join(o[q]); return s; };
  const KT = (k, o) => { const T = K() && K().TEXTE[k]; let s = T ? T[LG()] || T.de : ''; if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]); return s; };

  // ---------- Welche Gruppen gibt es (Stufe A) ----------
  const CLIQUEN = ['kegelrunde', 'angelfreunde', 'pixelbande', 'neonclique', 'nachtkreis'];
  const STUFE_A = CLIQUEN.concat(['nebelgucker']);
  const def = id => (K() && K().byId(id)) || null;
  function reg() {
    const s = S(); if (!s) return {}; if (!s.grp || typeof s.grp !== 'object') s.grp = {};
    for (const id of CLIQUEN) if (!s.grp[id]) { const g = def(id); if (g) s.grp[id] = { n: g.namen[(Math.random() * g.namen.length) | 0] || g.name.en }; }   // Schildname je Stadt (gespeichert, bleibt fest)
    return s.grp;
  }
  const isActive = id => STUFE_A.includes(id) && !!def(id) && !!reg()[id];
  const members = id => { const s = S(); return s ? s.people.filter(p => p.group === id || p.group2 === id).sort((a, b) => a.id - b.id) : []; };
  const groupsOf = p => p ? [p.group, p.group2].filter((id, i, a) => id && a.indexOf(id) === i && isActive(id)) : [];
  function name(id) { const g = def(id); if (!g) return id; return LG() === 'en' ? (reg()[id] && reg()[id].n) || g.name.en : g.name.de; }
  const sign = id => { const g = def(id), r = reg()[id]; return (r && r.n) || (g && g.name.en) || id; };
  const searchText = id => { const g = def(id); return g ? norm([g.name.de, g.name.en, sign(id)].concat(g.namen).join(' ')) : ''; };

  // ---------- Treffpunkt (echte Ziele aus people.js URGES zuerst, dann Katalog) ----------
  const BD = () => (window.SIM && SIM.BDEF) || (window.G && G.BDEF) || {};
  function treffTypes(id) {
    const g = def(id); if (!g) return []; const out = [], add = t => { if (t && BD()[t] && !out.includes(t)) out.push(t); };
    try { const A = PEOPLE.ARCH, U = PEOPLE.URGES; for (const k in A) if (A[k].group === id && A[k].urge && U[A[k].urge]) U[A[k].urge].types.forEach(add); } catch (e) { /* egal */ }
    (g.treff || []).forEach(add); return out;
  }
  function treffNow(id) {   // { t, bs: [Gebäude dieses Typs] } – erster Typ, der in der Stadt steht
    const s = S(); if (!s) return null; const ts = treffTypes(id);
    for (const t of ts) { const bs = s.b.filter(b => b.t === t && !b.closed); if (bs.length) return { t, bs }; }
    return ts.length ? { t: ts[0], bs: [] } : null;
  }
  const typeName = t => { try { return ui._bm.bName(t); } catch (e) { return t; } };
  const bName = b => { try { return SIM.bn(b); } catch (e) { return typeName(b.t); } };
  function hours(id) {
    const g = def(id); let w = null;
    try { const A = PEOPLE.ARCH, U = PEOPLE.URGES; for (const k in A) if (A[k].group === id && U[A[k].urge]) { w = U[A[k].urge].window; break; } } catch (e) { /* egal */ }
    w = w || (g && g.uhr); if (!w) return ''; const n = v => ((v % 24) + 24) % 24;
    if (LG() === 'en') { const e = v => (n(v) % 12 || 12) + (n(v) < 12 ? ' am' : ' pm'); return e(w[0]) + '–' + e(w[1]); }
    return tx('uhr', { a: n(w[0]), b: n(w[1]) || 24 });
  }
  // Gruppen, deren Treffpunkt dieses Gebäude ist (nur Gruppen mit Mitgliedern)
  function treffOf(b) { if (!b || !S()) return []; const out = []; for (const id of STUFE_A) { if (!isActive(id) || !members(id).length) continue; const tn = treffNow(id); if (tn && tn.bs.includes(b)) out.push(id); } return out; }

  // ---------- Nebelgucker: Gründung + Wachsen (still, höchstens 1 neues Mitglied je Spieltag) ----------
  const flags = () => (S() && S().flags) || {};
  const flickered = F => !!(F.flick || F.flickSeen || F.wilma === true || F.regie_wilma || F.wm >= 1);
  function nebelCands() {
    const s = S(), g = def('nebelgucker'); if (!s || !g) return [];
    return s.people.filter(p => !p.key && !p.group2 && p.group !== 'nebelgucker' && p.st !== 'away' && K().fitOf(p, g) >= K().CFG.fitMin)
      .sort((a, b) => K().fitOf(b, g) - K().fitOf(a, g) || ((b.stats && b.stats.gesellig) || 0) - ((a.stats && a.stats.gesellig) || 0) || a.id - b.id);
  }
  const nebelCap = () => { const n = (S() && S().people.length) || 0; return Math.max(3, Math.min(12, Math.floor(n * K().CFG.maxAnteil))); };
  function tick() {
    const s = S(); if (!s || !s.people || !s.b || !K()) return; reg();
    const g = def('nebelgucker'); if (!g || s.grp.nebelgucker) return;
    if (!flickered(s.flags || {}) || s.people.length < ((g.ab && g.ab.pop) || 12)) return;
    const c = nebelCands(); if (c.length < K().CFG.minClique) return;
    const take = c.slice(0, Math.min(c.length, Math.max(K().CFG.minClique, Math.min(6, nebelCap()))));
    for (const p of take) p.group2 = 'nebelgucker';
    let y = 1985; try { y = G.calendar().year; } catch (e) { /* egal */ }
    s.grp.nebelgucker = { n: g.namen[(Math.random() * g.namen.length) | 0] || g.name.en, est: y, d: s.day | 0 };
    const tn = treffNow('nebelgucker'), o = tn ? (tn.bs[0] ? bName(tn.bs[0]) : typeName(tn.t)) : '';
    const first = !s.grp._rosie; s.grp._rosie = 1;
    try { G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: tx('neuT', { g: name('nebelgucker') }), lines: (first ? [window.pName ? pName(KT('rosieErste')) : KT('rosieErste').replace(', {name}', '').replace('{name}', '')] : []).concat([tx('neuL', { n: take.length, o })]) }); } catch (e) { /* egal */ }
    try { ui.toast(tx('neuT', { g: name('nebelgucker') }), true); } catch (e) { /* egal */ }
  }
  function onDay() {
    const s = S(); if (!s || !s.grp || !s.grp.nebelgucker || !K()) return;
    if (members('nebelgucker').length >= nebelCap()) return; const c = nebelCands()[0]; if (c) c.group2 = 'nebelgucker';
  }
  setInterval(() => { try { tick(); } catch (e) { console.error(e); } }, 2500);
  (function hook() { if (!window.G || !G.on) return setTimeout(hook, 300); try { G.on('event', e => { if (e && e.type === 'day') try { onDay(); } catch (er) { console.error(er); } }); } catch (e) { /* egal */ } })();

  // ---------- Sichtungsbuch (nur Kapitel-1-Einträge, je an einen echten Story-Schalter gebunden) ----------
  const SICHT_OK = [F => flickered(F), F => F.wilma === true || !!F.regie_wilma || F.wm >= 1, F => F.wm >= 1, F => F.wm >= 4];
  function sightings() {
    const L = ((K() && K().SICHTUNGEN) || []).filter(x => /^k1/.test(x.ab)), F = flags(), ms = members('nebelgucker'), out = [];
    L.forEach((x, i) => { if (SICHT_OK[i] && SICHT_OK[i](F)) { const m = ms.length ? ms[(i * 3 + 1) % ms.length].first : tx('jemand'); out.push((x.t[LG()] || x.t.de).split('{m}').join(m)); } });
    return out;
  }

  // ---------- Stil ----------
  function css() {
    if (document.getElementById('gk-css')) return; const st = document.createElement('style'); st.id = 'gk-css';
    st.textContent = '#sheet.gk{width:min(96vw,560px)}#sheet.gk>.body{display:flex;flex-direction:column;gap:4px;overflow:hidden;min-height:0;flex:1 1 auto}'
      + '#sheet.gk h2{padding-right:56px;min-height:46px;box-sizing:border-box;flex:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#sheet.gk h2 small{font-size:16px}'
      + '.gk-sign{margin:0!important;font-size:15px;opacity:.85}.gk-kurz{margin:0!important;font-style:italic;font-size:16px;line-height:1.2}'
      + '.gk-kv{display:grid;grid-template-columns:auto 1fr;gap:1px 10px;font-size:15px;line-height:1.25}.gk-kv span{opacity:.75}.gk-kv b{font-weight:400;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '#sheet.gk h3{margin:4px 0 2px;flex:none}'
      + '.gk-list{display:flex;flex-wrap:wrap;gap:5px;align-content:flex-start;overflow-y:auto;min-height:48px;flex:1 1 auto;padding:1px 1px 2px;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}'
      + '.gk-list button{display:flex;align-items:center;gap:6px;min-height:42px;padding:2px 10px 2px 3px;font-size:16px;line-height:1.05;text-align:left}.gk-list button canvas{width:34px;height:34px;image-rendering:pixelated;border-radius:6px;background:#e6cd96;flex:none}.gk-list small{display:block;font-size:13px;opacity:.7}'
      + '.gk-row{display:flex;gap:6px;flex:none;flex-wrap:wrap}.gk-row button{flex:1 1 auto;min-height:40px}'
      + '.gk-log{list-style:none;margin:0;padding:4px 6px;overflow-y:auto;min-height:60px;flex:1 1 auto;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:repeating-linear-gradient(#fffaf0 0 25px,#d8e4f0 25px 26px);border:2px solid #c9a46a;border-radius:8px}'
      + '.gk-log li{padding:4px 2px 8px;font-size:16px;line-height:1.3;border-bottom:1px dashed #c9a46a}.gk-log li:last-child{border-bottom:0}.gk-log li b{display:block;font-weight:400;font-size:13px;color:#7a4a10}'
      + '.gk-leer{opacity:.75;font-style:italic}'
      + '.chips:has(.gk-chip){align-items:center}.chips:has(.gk-chip)>.chip{height:32px;box-sizing:border-box;display:flex;align-items:center}#sheet .chips button.gk-chip{height:32px;min-height:0!important;box-sizing:border-box;cursor:pointer;padding:0 9px;font-size:15px;line-height:17px;border:2px solid #b0608a;border-radius:9px;background:#fbe8f1;box-shadow:0 2px 0 #c9a0b4;color:#8a2a5a}'
      + '.gk-tz{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;min-width:0;overflow:hidden;white-space:nowrap}.gk-tz>span{flex:none;opacity:.8}.gk-tz button{flex:0 1 auto;min-width:0;min-height:32px;padding:1px 8px;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.gk-tz>span.gk-nz{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;opacity:.92}' /* LW3-5 */
      + 'p.gk-tz{margin:3px 0!important}#hv-info .gk-tz{flex:1 1 auto}#hv-info .gk-tz>span{flex:none}#hv-info .gk-tz>span.gk-nz{flex:0 1 auto}@media (min-width:900px) and (min-height:560px){#hv-info .gk-tz{flex-wrap:wrap;white-space:normal}#hv-info .gk-tz>span.gk-nz{white-space:normal}}'
      + '#fi-list .gk-fh{display:flex;flex-wrap:wrap;gap:5px;flex:none;margin:0 2px 4px}#fi-list .gk-fh button{min-height:34px;padding:1px 10px;font-size:14px;border:2px solid #c9a46a;border-radius:9px;background:#fff6da;color:#5a3010;box-shadow:none}#fi-list .gk-fh button em{font-style:normal;opacity:.7;margin-left:4px}#fi-list .gk-fh button.gk-on{background:linear-gradient(#ffe9a8,#f3cf74);border-color:#7a4a10}';
    document.head.appendChild(st);
  }

  // ---------- Gruppen-Karte ----------
  let view = { id: '', book: false };
  function face(p) {
    const c = document.createElement('canvas'); c.width = 48; c.height = 48;
    try { c.getContext('2d').drawImage(PEOPLEART.portrait(PEOPLE.lookNow ? PEOPLE.lookNow(p) : p.look, 'neutral', 48, { age: p.age, sex: p.sex }), 0, 0); } catch (e) { /* ohne Bild */ }
    return c;
  }
  function open(id, book) {
    if (!window.ui || !ui._sheet || !isActive(id)) return false; css(); const g = def(id), ms = members(id); view = { id, book: !!book };
    const verein = g.art === 'verein', r = reg()[id] || {};
    const head = '<h2>' + esc(book ? tx('book') : name(id)) + ' <small>· ' + esc(book ? name(id) : tx(verein ? 'verein' : 'clique')) + '</small></h2>';
    let body;
    if (book) {
      const L = sightings();
      body = '<ol class="gk-log">' + (L.length ? L.map((s, i) => '<li><b>' + esc(tx('eintrag', { n: i + 1 })) + '</b>' + esc(s) + '</li>').join('') : '<li class="gk-leer">' + esc(tx('bookLeer')) + '</li>') + '</ol>'
        + '<div class="gk-row"><button class="ghost" data-gback="1">‹ ' + esc(tx('back')) + '</button></div>';
    } else {
      const tn = treffNow(id), tz = tn ? (tn.bs.length ? bName(tn.bs[0]) + (tn.bs.length > 1 ? ' +' + (tn.bs.length - 1) : '') : tx('fehlt', { o: typeName(tn.t) })) : '–', hz = hours(id);
      const est = verein && r.est ? esc(tx('est', { n: r.est })) : '';
      body = (LG() === 'de' ? '<p class="gk-sign">„' + esc(sign(id)) + '“' + (est ? ' · ' + est : '') + '</p>' : est ? '<p class="gk-sign">' + est + '</p>' : '')   // DE: englischer Schildname als Original
        + '<p class="gk-kurz">' + esc(g.kurz[LG()] || g.kurz.de) + '</p>'
        + '<div class="gk-kv"><span>' + esc(tx('treff')) + '</span><b>' + esc(tz) + '</b>' + (hz ? '<span>' + esc(tx('zeit')) + '</span><b>' + esc(hz) + '</b>' : '') + '</div>'
        + '<h3>' + esc(tx('mit', { n: ms.length })) + '</h3><div class="gk-list"></div>'
        + '<div class="gk-row">' + (id === 'nebelgucker' ? '<button class="pri" data-gbook="1">' + esc(tx('book')) + ' (' + sightings().length + ')</button>' : '') + (window.FINDER ? '<button class="ghost" data-gfind="1">' + esc(tx('finder')) + '</button>' : '') + '</div>';
    }
    const sh = ui._sheet('grp', head + '<div class="body">' + body + '</div>', null, 'gk');
    const list = sh.querySelector('.gk-list');
    if (list) for (const p of ms) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost'; b.appendChild(face(p));
      const d = document.createElement('div'); d.innerHTML = esc(p.first || '?') + '<small>' + esc(Math.floor(p.age || 0)) + '</small>'; b.appendChild(d);
      b.onclick = () => { try { ui.file({ id: p.id }); } catch (e) { console.error(e); } }; list.appendChild(b);
    }
    const bk = sh.querySelector('[data-gbook]'); if (bk) bk.onclick = () => open(id, true);
    const ba = sh.querySelector('[data-gback]'); if (ba) ba.onclick = () => open(id, false);
    const fd = sh.querySelector('[data-gfind]'); if (fd) fd.onclick = () => finderFilter(name(id));
    try { window.SND && SND.play && SND.play('klick'); } catch (e) { /* egal */ }
    return true;
  }
  function finderFilter(q) {
    try { ui.close(); } catch (e) { /* egal */ }
    let n = 0; const go = () => { try { if (!FINDER.isOpen) FINDER.open(); if (!FINDER.isOpen) { if (++n < 12) setTimeout(go, 150); return; } FINDER.setMode('bew'); const i = document.getElementById('fiq'); if (i) { i.value = q; i.dispatchEvent(new Event('input')); } } catch (e) { console.error(e); } };
    setTimeout(go, 60);   // Fenster schließt erst; Finder öffnet, sobald nichts anderes offen ist
  }

  // ---------- Bausteine für die Haken ----------
  // Akte (ui.js, Reiter „Charakter“): Gruppen als antippbare Chips
  function chips(pid) { css(); const s = S(), p = s && s.people.find(x => x.id === pid); return groupsOf(p).map(id => '<button type="button" class="chip mk gk-chip" data-grp="' + id + '">' + esc(name(id)) + ' ›</button>').join(''); }
  // Gebäude-Fenster (ui.js, kind 'bi') und Hausansicht (hausansicht.js, kind 'hv'): „Treffpunkt von: …“
  function nzCl(b) { const s = S(); if (!b || !s || !s.el || !window.NETZ) return []; return (s.el.r || []).filter(r => r.typ === 'cl' && r.ort === b.id && r.m.length >= 3); }   /* LW3-5: lose Cliquen aus netz.js */
  function treffHtml(b, kind) {
    const ids = treffOf(b), cl = nzCl(b); if (!ids.length && !cl.length) return ''; css();
    const inner = '<span>' + esc(tx('treffVon')) + '</span>' + ids.map(id => '<button type="button" class="ghost" data-grp="' + id + '">' + esc(name(id)) + '</button>').join('') + cl.slice(0, 3).map(r => '<span class="gk-nz">' + esc(NETZ.TXT[LG()].cl[r.art] || '') + ' (' + esc(r.m.map(id => { const q = S().people.find(x => x.id === id); return q ? q.first : ''; }).filter(Boolean).slice(0, 4).join(', ')) + (r.m.length > 4 ? ' …' : '') + ')</span>').join('');   /* LW3-5 */
    return kind === 'hv' ? '<span class="gk-tz">' + inner + '</span>' : '<p class="gk-tz sm">' + inner + '</p>';
  }
  // Finder (finder.js): q ist schon mit norm() gekürzt
  const generic = q => TX.de.worte.concat(TX.en.worte).some(w => w === q || (q.length >= 4 && w.startsWith(q)));
  const matchIds = q => { if (!q || q.length < 3) return []; const act = STUFE_A.filter(id => isActive(id) && members(id).length); return generic(q) ? act : act.filter(id => searchText(id).includes(q)); };
  function hit(p, q) { const ids = matchIds(q); if (p && generic(q) && window.NETZ && S() && S().el && (S().el.r || []).some(r => r.typ === 'cl' && r.m.length >= 3 && r.m.includes(p.id))) return true; /* LW3-5: lose Cliquen im Finder */ return !!ids.length && groupsOf(p).some(id => ids.includes(id)); }
  function finderHint(q) {
    const ids = matchIds(q); if (!ids.length) return ''; css();
    const exact = ids.length === 1 && norm(name(ids[0])).trim() === q;
    return '<div class="gk-fh">' + ids.map(id => '<button type="button" class="' + (exact ? 'gk-on' : '') + '" data-gfq="' + esc(name(id)) + '"' + (exact ? ' data-grp="' + id + '"' : '') + '>' + esc(exact ? tx('karte') + ': ' + name(id) + ' ›' : name(id)) + '<em>' + members(id).length + '</em></button>').join('') + '</div>';
  }

  // ---------- Klicks (ein Fang für alle Haken: data-grp → Karte, data-gfq → Finder-Filter) ----------
  addEventListener('click', e => {
    const t = e.target && e.target.closest && e.target.closest('[data-grp],[data-gfq]'); if (!t) return;
    if (e.isTrusted && window.ui && performance.now() - (ui._bt0 || 0) < 450) return;   // der Tap, der das Gebäude-Fenster öffnet, zählt nicht
    e.preventDefault(); e.stopPropagation();
    if (t.dataset.grp) {
      const id = t.dataset.grp; try { if (window.HAUS && HAUS.isOpen) HAUS.close(); } catch (er) { /* egal */ } try { if (window.FINDER && FINDER.isOpen) FINDER.close(); } catch (er) { /* egal */ }
      setTimeout(() => open(id), 0); return;
    }
    const i = document.getElementById('fiq'); if (i) { i.value = t.dataset.gfq; i.dispatchEvent(new Event('input')); }
  }, true);

  window.GRUPPEN = { open, chips, treffHtml, treffOf, hit, finderHint, members, groupsOf, name, sightings, isActive, list: () => STUFE_A.filter(isActive), _tick: tick, get view() { return view; } };
})();
