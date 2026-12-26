// festkalender-ui.js – FKUI (Etappe H2, 25.12.2026): Reiter „Jahr“ im Fest-Planer (Rathaus → Fest planen), erster Reiter. Kein eigenes neues Fenster.
// · Wandkalender aus Papier: 12 Monate × 4 Tage (hochkant 3 Monate je Zeile, quer 6), heute rot eingekreist, Kalender-Feste als gezeichnete Marken,
//   eigene Feste als Reißzwecken-Zettel, Wochenmarkt-Tage als blasser Punkt. Darunter „Nächstes Fest: … in n Tagen – Wahl“.
// · Tipp auf eine Marke → Karte (Zeitraum, Schmuck-Bild der eigenen Platz-Stufe, klein/mittel/groß, Buden mit echten Betriebsnamen, Mehrumsatz, „Jedes Jahr so“).
// · Tipp auf einen freien Tag → Planer-Feste mit Dauer −/+ und Kosten, „Eintragen“ (Anzahlung, Absagen bis zum Morgen = volles Geld zurück).
// · Reiter „Heute“ = bisheriger Fest-Planer (festort.js, Haken // HPLATZ).
(function () {
'use strict';
const S = () => window.G && G.S, safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const tx = o => { const v = o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de || ''); return window.pName ? window.pName(v) : v; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fill = (s, p) => { if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]); return s; };
const en = () => window.LANG === 'en', U = k => tx(((window.FKTXT || {}).ui || {})[k]), N = id => (window.FHERBST && FHERBST.DEF[id] && FHERBST.DEF[id].nameFn ? FHERBST.name(id) : '') || tx(((window.FKTXT || {}).name || {})[id]) || id;   /* HPLATZ5: Centennial */
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
let TAB = 'jahr', VIEW = null; const DUR = {}, JM = {} /* 33-KRAFT */;
// ---------- Bilder (einmal gebacken) ----------
const IMG = {};
function modelBild(id, v) { const k = id + ':' + v; if (IMG[k] !== undefined) return IMG[k]; IMG[k] = ''; try { const c = ART2.lit(WART.model(id, v), 0); IMG[k] = c && c.toDataURL ? c.toDataURL() : ''; } catch (e) { IMG[k] = ''; } return IMG[k]; }
const ic = n => window.KALART ? KALART.icon(n) : '';
// ---------- Tage ----------
function tagText(abs) { const dj = FKAL.dJ(abs), m = Math.floor(dj / 4), d = (dj % 4) + 1, M = tx((window.FKTXT || {}).monatLang)[m] || ''; return fill(U('tag'), { d, m: M }); }
function naechsterAbs(dj) { const s = S(), y0 = s.day - FKAL.dJ(s.day); let a = y0 + dj; if (a <= s.day) a += 48; return a; }
const festAm = dj => FKAL.KAL.find(k => k.aktiv && k.tage.includes(dj));
const marktTag = abs => [1, 3, 5].includes(((abs % 7) + 7) % 7);
// ---------- Kopf mit Reitern ----------
function tabs(akt) { return '<div class="fk-tabs"><button class="' + (akt === 'jahr' ? 'pri' : 'ghost') + '" data-fktab="jahr">' + esc(U('jahr')) + '</button><button class="' + (akt === 'jetzt' ? 'pri' : 'ghost') + '" data-fktab="jetzt">' + esc(U('jetzt')) + '</button></div>'; }
function bindTabs(el) { el.querySelectorAll('[data-fktab]').forEach(b => b.onclick = () => { const t = b.dataset.fktab; if (t === TAB && t === 'jahr' && !VIEW) return; TAB = t; VIEW = null; if (t === 'jahr') render(); else safe(() => FESTORT.planer()); }); }
// ---------- Kalender ----------
function wahlText(id) { const W = FKAL.wahlAnzeige(id); if (window.FHERBST && FHERBST.DEF[id]) { const lab = tx(((window.FHTXT || {}).wahl || {})[id]); return lab ? lab[Math.max(0, W.w)] : (en() ? 'quiet evening' : 'stiller Abend'); }   /* H3 */ return W.w <= 0 ? U('klein') : W.w === 1 ? L3()[1] : L3()[2]; }
const PZ = a => window.FREIZIEL ? a.map(FREIZIEL.pz) : a;   /* 33-ZIEL: Fest-Rabatt in den Preis-Texten */
const L3 = () => PZ(en() ? ['small (free)', 'medium · 200\u00a0G', 'large · 400\u00a0G'] : ['klein (gratis)', 'mittel · 200\u00a0G', 'groß · 400\u00a0G']);
const L3F = () => PZ(en() ? ['sparklers (free)', 'small · 150\u00a0G', 'grand · 400\u00a0G'] : ['Wunderkerzen (gratis)', 'klein · 150\u00a0G', 'groß · 400\u00a0G']);
function kalender() { const s = S(), dj0 = FKAL.dJ(s.day), y0 = s.day - dj0, M = tx((window.FKTXT || {}).monat), F = window.FLAECHE, markt = !!(F && F.liste && F.liste('markt').length), eig = FKAL.state.eig;
  let h = '<div class="fk-wand"><div class="fk-ring"></div><div class="fk-kopf">' + esc(fill(U('kopf'), { j: FKAL.fj(s.day) })) + '</div><div class="fk-grid">';
  for (let m = 0; m < 12; m++) { h += '<div class="fk-m"><i>' + esc(M[m]) + '</i><div class="fk-w">';
    for (let d = 0; d < 4; d++) { const dj = m * 4 + d, abs = y0 + dj, vor = abs < s.day, heute = abs === s.day, fe = festAm(dj), e = eig.find(q => FKAL.dJ(q.tag) === dj && q.tag >= s.day - 3);
      let inner = '<span class="fk-n">' + (d + 1) + '</span>';
      if (fe) inner += '<img class="fk-i" alt="" src="' + ic(dj === 39 && fe.id === 'frostlight' ? 'stern' : fe.marke) + '">';
      else if (e) inner += '<img class="fk-i" alt="" src="' + ic('zettel') + '">';
      else if (markt && marktTag(vor ? abs + 48 : abs)) inner += '<img class="fk-i fk-p" alt="" src="' + ic('punkt') + '">';
      if (heute) inner += '<img class="fk-k" alt="" src="' + (window.KALART ? KALART.kreis() : '') + '">';
      h += '<button class="fk-t' + (vor ? ' vor' : '') + (fe ? ' f' : '') + (e ? ' e' : '') + (heute ? ' h' : '') + '" data-dj="' + dj + '"' + (fe ? ' data-fest="' + fe.id + '"' : '') + ' aria-label="' + esc(tagText(abs)) + '">' + inner + '</button>'; }
    h += '</div></div>'; }
  h += '</div></div>';
  const nx = FKAL.naechstes(); if (nx) { const name = nx.id === 'eig' ? tx(safe(() => FESTORT.ARTEN[nx.art].name, '')) : N(nx.id), w = nx.id === 'eig' ? (en() ? 'booked' : 'eingetragen') : wahlText(nx.id);
    h += '<p class="fk-next">' + esc(nx.n === 0 ? fill(U('heute'), { fest: name }) : fill(U('naechstes'), { fest: name, n: nx.n, w })) + '</p>'; }
  return h + '<p class="fk-leg">' + esc(U('legende')) + '</p>'; }
// ---------- Karte: Kalender-Fest ----------
function budeBild(art, zu) { const sn = 1; return modelBild('hp_bude', (art & 7) | (zu ? 8 : 0) | (sn << 4) | 32); }
function karteFest(id) { const s = S(), Z = FKAL.zuordnung(), pid = FKAL.platzId(), I = pid && window.HPLATZ ? HPLATZ.info(pid) : null, W = FKAL.wahlAnzeige('frostlight'), WF = FKAL.wahlAnzeige('lastnight'), offen = FKAL.wahlOffen('frostlight'), offenF = FKAL.wahlOffen('lastnight');
  const halb = W.w < 1 ? 0.5 : 1, trad = (FKAL.state.trad.frostlight || {});
  let h = '<div class="fk-karte"><div class="fk-l"><div class="fk-kk"><img alt="" src="' + ic('tanne') + '"><div><b>' + esc(N('frostlight')) + '</b>' + (en() ? '' : ' <small>(' + esc(tx(FKTXT.zusatz.frostlight)) + ')</small>') + '<small>' + esc(tx(FKTXT.datum.frostlight)) + '</small></div><button class="ghost fk-zu" data-fkback="1">' + esc(U('zurueck')) + '</button></div>';
  // Schmuck-Bild der eigenen Stufe: Tanne + die ersten Buden
  const quer = safe(() => matchMedia('(orientation:landscape)').matches, false);
  const bild = '<div class="fk-bild"><img alt="" src="' + modelBild('fest_tanne', Math.max(0, W.w) | 4 | 8) + '">' + Z.slice(0, 3).map(z => '<img alt="" src="' + budeBild(z.art, 0) + '">').join('') + '</div>'
    + '<small class="fk-ort">' + esc(I && I.kern ? fill(U('ortPlatz'), { p: I.name, n: Z.length }) + ' · ' + U('aufbau') : U('ortKlein')) + '</small>';
  if (!quer) h += bild;
  const reihe = (fid, Wx, lab, labs, off) => '<div class="fk-wahl"><small>' + esc(lab) + '</small><div class="fk-b3">' + [0, 1, 2].map(i => { const kost = FKAL.KOSTEN[fid][i], bez = safe(() => s.feste.bez[fid + FKAL.fj(s.day)], 0) | 0, arm = off && s.gold + bez < kost;
    return '<button class="' + (Wx.w === i || (Wx.w < 0 && i === 0) ? 'pri' : 'ghost') + '" data-fkw="' + fid + ':' + i + '"' + (arm ? ' disabled' : '') + '>' + esc(labs[i]) + '</button>'; }).join('') + '</div></div>';
  h += reihe('frostlight', W, U('tanne'), L3(), offen) + reihe('lastnight', WF, U('feuerwerk'), L3F(), offenF);
  h += '<small class="fk-hin">' + esc(offen ? U('offenHin') : U('planHin')) + '</small>';
  const pl = FKAL.state.plan.frostlight, jj = '<label class="fk-jj"><input type="checkbox" data-fkjj="1"' + (pl && pl.jedes ? ' checked' : '') + '> ' + esc(U('jedes')) + '</label>'; if (!quer) h += jj;
  if (trad.ok) h += '<small class="fk-hin">' + esc(fill(U('tradition'), { n: trad.n })) + '</small>';
  h += '</div><div class="fk-r">' + (quer ? bild + jj : '') + '<b class="fk-bk">' + esc(fill(U('buden'), { n: Z.length })) + '</b><ul class="fk-buden">';
  for (const z of Z) { const b = z.bid ? SIM.bOf(z.bid) : null, wer = b ? FKAL.bName(b) : fill(U('gast'), { o: z.gast }), pz = b ? '+' + Math.round(z.p * halb * 100) + '\u00a0%' : '15\u00a0G';
    h += '<li><img alt="" src="' + budeBild(z.art, 0) + '"><span><b>' + esc(wer) + '</b><small>' + esc(tx(z.ware)) + '</small></span><em>' + esc(pz) + '</em></li>'; }
  h += '</ul>'; if (Z.some(z => !z.bid)) h += '<small class="fk-hin">' + esc(U('gastTip')) + '</small>';
  const [a, b] = FKAL.schaetzung(); h += '<small class="fk-mehr">' + esc(fill(U('mehr'), { a: fmt(a), b: fmt(b) })) + '</small></div></div>'; void id;
  return h; }
// ---------- Karte: Herbst-Fest (H3) ----------
function karteHerbst(id) { const s = S(), FH = window.FHERBST, D = FH.DEF[id], H = window.FHTXT || {}, pid = FKAL.platzId(), I = pid && window.HPLATZ ? HPLATZ.info(pid) : null, W = FH.wahlAnzeige(id), bud = FH.hatBuden(id), Z = bud ? FH.zuordnung(id) : [], halb = W.w < 1 ? 0.5 : 1;
  const quer = safe(() => matchMedia('(orientation:landscape)').matches, false), marke = (FKAL.KAL.find(k => k.id === id) || {}).marke;
  let h = '<div class="fk-karte"><div class="fk-l"><div class="fk-kk"><img alt="" src="' + ic(marke) + '"><div><b>' + esc(FH.name(id)) + '</b>' + (en() ? '' : ' <small>(' + esc(tx(H.zusatz[id])) + ')</small>') + '<small>' + esc(tx(H.datum[id])) + '</small></div><button class="ghost fk-zu" data-fkback="1">' + esc(U('zurueck')) + '</button></div>';
  const K = D.kernFn ? safe(() => D.kernFn(Math.max(0, W.w), I ? I.stufe : 0, FKAL.fj(s.day)), {}) || {} : null, kern = K ? K.kern : id === 'harvest' ? (W.w >= 2 ? 1 : 0) : id === 'hollow' ? ((I && I.stufe >= 3) ? 3 : 2) : 4;   /* HPLATZ5 */
  const bild = '<div class="fk-bild fk-herbst">' + (kern != null ? '<img alt="" src="' + modelBild(K && K.kernM || 'hp_hkern', kern | 8) + '">' : K && K.deko ? '<img alt="" src="' + modelBild(K.deko.m, K.deko.ks[0] | 8) + '">' : '') + Z.slice(0, 2).map(z => '<img alt="" src="' + modelBild('hp_bude', (z.art & 7) | 32 | (D.th << 6)) + '">').join('') + '</div>'
    + '<small class="fk-ort">' + esc(id === 'bell' ? tx(H.still) : bud ? fill(U('ortPlatz'), { p: I.name, n: Z.length }) : tx((H.ohneBuden || {})[id] || '')) + '</small>';
  if (!quer) h += bild;
  if (D.kosten) { const lab = tx(H.wahl[id]); h += '<div class="fk-wahl"><small>' + esc(tx(H.wahlKopf[id])) + '</small><div class="fk-b3"' + (lab.length === 2 ? ' style="grid-template-columns:repeat(2,minmax(0,1fr))"' : '') + '>' + lab.map((t0, i) => '<button class="' + (W.w === i || (W.w < 0 && i === 0) ? 'pri' : 'ghost') + '" data-fkw="' + id + ':' + i + '"' + (W.bezahlt ? ' disabled' : '') + '>' + esc(lab[i]) + '</button>').join('') + '</div></div>';
    h += '<small class="fk-hin">' + esc(W.bezahlt ? (en() ? 'Set for this year.' : 'Für dieses Jahr festgelegt.') : (en() ? 'Paid on the morning of the first day. Change it any time until then.' : 'Wird am Morgen des ersten Festtags bezahlt. Bis dahin jederzeit änderbar.')) + '</small>'; }
  if (id === 'hollow') h += '<small class="fk-hin">' + esc(tx(H.gruselHin)) + '</small>';
  const pl = FKAL.state.plan[id], jj = D.kosten ? '<label class="fk-jj"><input type="checkbox" data-fkjj="' + id + '"' + (pl && pl.jedes ? ' checked' : '') + '> ' + esc(U('jedes')) + '</label>' : ''; if (!quer) h += jj;
  h += '</div><div class="fk-r">' + (quer ? bild + jj : '');
  if (Z.length) { h += '<b class="fk-bk">' + esc(fill(U('buden'), { n: Z.length })) + '</b><ul class="fk-buden">';
    for (const z of Z) { const b = z.bid ? SIM.bOf(z.bid) : null, wer = b ? FKAL.bName(b) : fill(U('gast'), { o: z.gast }), pz = b ? '+' + Math.round(z.p * halb * 100) + '\u00a0%' : '15\u00a0G';
      h += '<li><img alt="" src="' + modelBild('hp_bude', (z.art & 7) | 32 | (D.th << 6)) + '"><span><b>' + esc(wer) + '</b><small>' + esc(tx(z.ware)) + '</small></span><em>' + esc(pz) + '</em></li>'; }
    h += '</ul>'; if (Z.some(z => !z.bid)) h += '<small class="fk-hin">' + esc(U('gastTip')) + '</small>'; const [a, b] = FKAL.schaetzung(Z); h += '<small class="fk-mehr">' + esc(fill(U('mehr'), { a: fmt(a), b: fmt(b) })) + '</small>'; }
  return h + '</div></div>'; }
// ---------- Karte: freier Tag ----------
function karteTag(abs) { const s = S(), dj = FKAL.dJ(abs), drin = FKAL.belegtAm(abs), vor = abs <= s.day;
  let h = '<div class="fk-karte fk-tag"><div class="fk-l"><div class="fk-kk"><img alt="" src="' + ic('zettel') + '"><div><b>' + esc(fill(U('freiTag'), { t: tagText(abs) })) + '</b><small>' + esc(abs - s.day === 1 ? (en() ? 'tomorrow' : 'morgen') : fill(en() ? 'in {n} days' : 'in {n} Tagen', { n: abs - s.day })) + '</small></div><button class="ghost fk-zu" data-fkback="1">' + esc(U('zurueck')) + '</button></div>';
  for (const e of drin) { const A = safe(() => FESTORT.ARTEN[e.art], null), ok = s.day < e.tag || (s.day === e.tag && s.time * 24 < 9);
    h += '<div class="fk-gebucht"><span>' + esc(fill(U('eingetragen'), { fest: A ? tx(A.name) : e.art })) + (e.jm ? ' · Lantern Fair' : '') /* 33-KRAFT */ + ' · ' + esc(e.dauer === 1 ? U('einTag') : fill(U('tage'), { n: e.dauer })) + '</span>' + (ok ? '<button class="ghost" data-fkab="' + e.id + '">' + esc(fill(U('absagen'), { g: fmt(e.g) })) + '</button>' : '') + '</div>'; }
  if (FKAL.satt(abs)) h += '<small class="fk-hin">' + esc(U('satt')) + '</small>';
  h += '<small class="fk-hin">' + esc(U('anzahlung')) + '</small></div><div class="fk-r"><ul class="fk-arten">';
  const AR = safe(() => FESTORT.ARTEN, {}); let n = 0;
  for (const art in AR) { const A = AR[art]; if (A.ohne && !A.hp && safe(() => FESTORT.ortVon(A.ohne), null)) continue; const ort = (JM[art] && safe(() => FESTORT.jmGeht(art) && FESTORT.ortVon('jahrmarkt'), null)) || safe(() => FESTORT.ortVon(A.ort), null) || (A.ort === 'markt' ? safe(() => FESTORT.ortVon('platz'), null) : null);
    const jmOk = !!(safe(() => FESTORT.jmGeht(art), 0) && safe(() => FESTORT.ortVon('jahrmarkt'), null)), jm = jmOk && !!JM[art];   /* 33-KRAFT: Ort üblich / Lantern Fair */
    const mx = FKAL.DAUER[art] || 1, d = Math.max(1, Math.min(mx, DUR[art] || 1)), g = FKAL.kosten(art, d); let grund = vor ? 'vorbei' : FKAL.state.eig.length >= FKAL.MAXEIG ? 'voll' : null; if (!grund) for (let i = 0; i < d && !grund; i++) grund = FKAL.kannTag(abs + i, art);
    if (!grund && s.gold < g) grund = 'geld'; n++;
    h += '<li class="fk-art' + (ort ? '' : ' aus') + '"><div><b>' + esc(tx(A.name)) + '</b><small>' + esc(ort ? safe(() => FESTORT.ortText(art, jm), '') + ' · ' + fmt(A.kosten) + '\u00a0G ' + (en() ? 'a day' : 'je Tag') : ((n0) => /^(braucht|needs)/i.test(n0) ? n0 : fill(U('braucht'), { x: n0 }))(tx((FESTORT.ORTE[A.ort] || {}).need))) + '</small>' + (jmOk ? '<button class="ghost fk-ortw' + (jm ? ' on' : '') + '" data-fkort="' + art + '" aria-pressed="' + (jm ? 'true' : 'false') + '">' + esc(window.t('k33_fo_wahl')) + '</button>' + (jm ? '<small>' + esc(window.t('k33_fo_wirk', { p: 25 })) + '</small>' : '') : '') + (ort && grund ? '<small class="fk-warn">' + esc(U(grund)) + '</small>' : '') + '</div>';
    if (ort) h += '<div class="fk-da">' + (mx > 1 ? '<button class="ghost" data-fkd="' + art + ':-1"' + (d <= 1 ? ' disabled' : '') + '>−</button><span>' + esc(d === 1 ? U('einTag') : fill(U('tage'), { n: d })) + '</span><button class="ghost" data-fkd="' + art + ':1"' + (d >= mx ? ' disabled' : '') + '>+</button>' : '<span>' + esc(U('einTag')) + '</span>') +
      '<button class="pri" data-fkein="' + art + ':' + d + (jm ? ':1' : '') + '"' + (grund ? ' disabled' : '') + '>' + esc(fill(U('eintragen'), { g: fmt(g) })) + '</button></div>';
    h += '</li>'; }
  if (!n) h += '<li>' + esc(U('keins')) + '</li>'; void dj;
  return h + '</ul></div></div>'; }
// ---------- Fenster ----------
function render() { const ui = window.ui; if (!ui || !ui._sheet) return false;
  const body = VIEW && VIEW.k === 'fest' ? (VIEW.id !== 'frostlight' && window.FHERBST && FHERBST.DEF[VIEW.id] ? karteHerbst(VIEW.id) : karteFest(VIEW.id)) : VIEW && VIEW.k === 'tag' ? karteTag(VIEW.tag) : kalender();
  const h = '<div class="fk-top"><h2>' + esc(en() ? 'Plan a festival' : 'Fest planen') + '</h2>' + tabs('jahr') + '</div><div class="body fkb">' + body + '</div>';
  const el = ui._sheet('festplan', h, null, 'kfit kpost kfkal'); bindTabs(el); bind(el); return true; }
function bind(el) {
  el.querySelectorAll('.fk-t').forEach(b => b.onclick = () => { const dj = +b.dataset.dj, s = S(); if (b.dataset.fest) { VIEW = { k: 'fest', id: b.dataset.fest }; return render(); }
    const abs0 = s.day - FKAL.dJ(s.day) + dj; if (abs0 === s.day) { TAB = 'jetzt'; VIEW = null; return safe(() => FESTORT.planer()); }
    const e = FKAL.state.eig.find(q => FKAL.dJ(q.tag) === dj && q.tag >= s.day); VIEW = { k: 'tag', tag: e ? e.tag : naechsterAbs(dj) }; render(); });
  el.querySelectorAll('[data-fkback]').forEach(b => b.onclick = () => { VIEW = null; render(); });
  el.querySelectorAll('[data-fkw]').forEach(b => b.onclick = () => { const [id, i] = b.dataset.fkw.split(':'); if (FKAL.waehle(id, +i)) render(); });
  el.querySelectorAll('[data-fkjj]').forEach(b => b.onchange = () => { const id = b.dataset.fkjj; if (id && id !== '1') FKAL.jedesJahr(id, b.checked); else { FKAL.jedesJahr('frostlight', b.checked); FKAL.jedesJahr('lastnight', b.checked); } render(); });
  el.querySelectorAll('[data-fkd]').forEach(b => b.onclick = () => { const [a, d] = b.dataset.fkd.split(':'); DUR[a] = Math.max(1, Math.min(FKAL.DAUER[a] || 1, (DUR[a] || 1) + +d)); render(); });
  el.querySelectorAll('[data-fkort]').forEach(b => b.onclick = () => { const a = b.dataset.fkort; JM[a] = JM[a] ? 0 : 1; render(); });   /* 33-KRAFT */
  el.querySelectorAll('[data-fkein]').forEach(b => b.onclick = () => { const [a, d, jm] = b.dataset.fkein.split(':'); const r = FKAL.eintragen(a, VIEW.tag, +d, jm); if (r && typeof r === 'object') { safe(() => ui.toast(fill(U('eingetragen'), { fest: tx(FESTORT.ARTEN[a].name) }) + ' · ' + tagText(r.tag), true)); VIEW = null; } else if (r) safe(() => ui.toast(U(r))); render(); });
  el.querySelectorAll('[data-fkab]').forEach(b => b.onclick = () => { if (FKAL.absagen(+b.dataset.fkab)) render(); }); }
// festort.js planer(): zuerst hierher (Haken // HPLATZ). false = Reiter „Heute“ zeigen.
function zeige() { if (!window.FKAL || !window.ui || !ui._sheet) return false; if (ui.open !== 'festplan') { TAB = 'jahr'; VIEW = null; } if (TAB !== 'jahr') return false; return render(); }
// „Heute“-Reiter: Haken in festort.js fügt die Reiter ein; nach dem Zeichnen binden
function nachJetzt(el) { if (el) bindTabs(el); }
// Ortsnamen im bisherigen Planer: Wochenmarkt-Fläche heißt jetzt Hauptplatz
setTimeout(function ortsnamen() { const O = window.FESTORT && FESTORT.ORTE; if (!O) return setTimeout(ortsnamen, 200); if (O.markt) { O.markt.name = { de: 'Hauptplatz', en: 'Main Square' }; O.markt.need = { de: 'braucht einen Hauptplatz (Bauen → Öffentlich)', en: 'needs a Main Square (Build → Public)' }; } }, 0);
// ---------- CSS ----------
{ const P = window.KALART ? KALART.papier() : '', R = window.KALART ? KALART.ringe() : '', c = document.createElement('style'); c.textContent =
  'html body #sheet.kfkal{width:min(96vw,620px)!important;max-width:calc(100vw - 12px)!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important}#sheet.kfkal .fk-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-right:40px}#sheet.kfkal .fk-top h2{margin:0;flex:1 1 auto}' +
  '.fk-tabs{display:flex;gap:6px;margin:2px 0 6px}.fk-tabs button{min-height:40px;min-width:84px;padding:2px 12px}#sheet.kfkal .fk-tabs{margin:0}' +
  '#sheet.kfkal .body.fkb{overflow:hidden;display:flex;flex-direction:column;gap:4px;min-height:0;flex:1 1 auto}' +
  '.fk-wand{position:relative;background:#f3e7c8 url(' + P + ');border:2px solid #8a6a40;border-radius:6px;box-shadow:0 3px 0 rgba(90,60,30,.35),inset 0 0 0 1px rgba(255,255,240,.5);padding:12px 6px 6px;margin-top:6px}' +
  '.fk-ring{position:absolute;left:10px;right:10px;top:-7px;height:14px;background:url(' + R + ') repeat-x;image-rendering:pixelated;background-size:22px 14px}' +
  '.fk-kopf{text-align:center;font-size:15px;color:#5a3418;letter-spacing:.5px;margin:0 0 3px}' +
  '.fk-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px 6px}' +
  '.fk-m i{display:block;font-style:normal;font-size:12px;line-height:14px;text-align:center;color:#7a4a20;border-bottom:1px solid rgba(120,80,40,.3);margin-bottom:2px}' +
  '.fk-w{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px}' +
  '.fk-t{position:relative;height:30px;min-height:0!important;min-width:0!important;padding:0!important;margin:0;background:rgba(255,252,240,.7);border:1px solid rgba(120,80,40,.35);border-radius:3px;box-shadow:none;color:#5a3a1a;cursor:pointer}' +
  '.fk-t .fk-n{position:absolute;left:2px;top:0;font-size:10px;line-height:11px;opacity:.75}.fk-t.vor{opacity:.42}.fk-t.f{background:#fff1c8;border-color:#b08040}.fk-t.e{background:#fff8e2}' +
  '.fk-t img.fk-i{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-44%);image-rendering:pixelated;pointer-events:none}.fk-t img.fk-p{opacity:.55}' +
  '.fk-t img.fk-k{position:absolute;left:-5px;top:-5px;width:calc(100% + 10px);height:calc(100% + 10px);image-rendering:pixelated;pointer-events:none}' +
  '.fk-next{margin:2px 0 0;font-size:15px;line-height:1.2}.fk-leg{margin:0;font-size:13px;opacity:.75}' +
  '.fk-karte{display:flex;flex-direction:column;gap:6px;min-height:0;flex:1 1 auto}.fk-l,.fk-r{display:flex;flex-direction:column;gap:4px;min-height:0}.fk-l{flex:0 0 auto}.fk-l>*,.fk-r>:not(ul){flex:0 0 auto}.fk-r{flex:1 1 auto;min-height:80px}' +
  '.fk-kk{display:flex;align-items:center;gap:8px}.fk-kk img{width:30px;height:30px;image-rendering:pixelated;flex:0 0 30px}.fk-kk>div{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}.fk-kk small{font-size:13px;line-height:1.2}.fk-zu{min-height:40px!important;flex:0 0 auto}' +
  '.fk-bild{display:flex;align-items:flex-end;justify-content:center;gap:4px;height:58px;background:linear-gradient(#2a3450,#4a5470);border:2px solid #4a2a12;border-radius:6px;padding:2px;overflow:hidden}.fk-bild img{max-height:54px;image-rendering:pixelated}' +
  '.fk-ort,.fk-hin,.fk-mehr{font-size:13px;line-height:1.25}.fk-hin{opacity:.8}.fk-warn{color:#a8321e;font-size:12px}' +
  '.fk-wahl small{font-size:13px}.fk-b3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.fk-b3 button{min-height:40px;font-size:13px;line-height:1.1;padding:2px 4px;white-space:normal}' +
  '.fk-jj{display:flex;align-items:center;gap:8px;min-height:36px;font-size:15px}.fk-jj input{width:22px;height:22px}' +
  '.fk-buden,.fk-arten{list-style:none;margin:0;padding:0;overflow-y:auto;min-height:0;flex:1 1 auto;display:flex;flex-direction:column;gap:3px;-webkit-overflow-scrolling:touch}' +
  '.fk-buden li{display:flex;align-items:center;gap:6px;padding:2px 4px;background:rgba(255,250,235,.7);border:1px solid rgba(120,80,40,.25);border-radius:4px}.fk-buden img{width:30px;height:28px;object-fit:contain;image-rendering:pixelated;flex:0 0 30px}' +
  '.fk-buden span{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}.fk-buden b{font-weight:400;font-size:14px;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fk-buden small{font-size:12px;opacity:.8}.fk-buden em{font-style:normal;color:#2f7a2a;font-size:14px;flex:0 0 auto}' +
  '.fk-arten li{display:flex;flex-direction:column;gap:3px;padding:4px 6px;border:1px solid rgba(120,80,40,.3);border-radius:5px;background:rgba(255,250,235,.6)}.fk-arten li.aus{opacity:.55}.fk-arten li>div:first-child{display:flex;flex-direction:column}.fk-arten small{font-size:12px;line-height:1.2}' +
  '.fk-da{display:flex;align-items:center;gap:6px}.fk-da>span{min-width:52px;text-align:center;font-size:14px}.fk-da button.ghost{min-width:40px;min-height:40px;padding:0}.fk-da button.pri{margin-left:auto;min-height:40px}' +
  '.fk-gebucht{display:flex;align-items:center;gap:6px;justify-content:space-between;font-size:14px}.fk-gebucht button{min-height:40px}' +
  '@media (orientation:landscape){.fk-grid{grid-template-columns:repeat(6,minmax(0,1fr))}.fk-karte{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}}' +
  '@media (orientation:landscape) and (max-height:500px){#sheet.kfkal{max-height:calc(100vh - 16px)!important;top:8px!important;bottom:auto!important}#sheet.kfkal .fk-top h2{font-size:17px}.fk-tabs button{min-height:36px}.fk-t{height:26px}.fk-wand{padding-top:10px}.fk-bild{height:44px}.fk-bild img{max-height:40px}.fk-leg{display:none}.fk-b3 button{min-height:36px}}' +
  '@media (orientation:portrait) and (max-height:700px){.fk-t{height:27px}.fk-karte .fk-bild,.fk-karte .fk-ort{display:none}.fk-b3 button{min-height:36px}.fk-jj{min-height:30px}.fk-karte{gap:4px}.fk-r{min-height:72px}}';
  document.head.appendChild(c); }
window.FKUI = { zeige, tabs, tagText /* 33-KRAFT */, nachJetzt, render, get tab() { return TAB; }, set tab(v) { TAB = v; }, get view() { return VIEW; }, set view(v) { VIEW = v; } };
})();
