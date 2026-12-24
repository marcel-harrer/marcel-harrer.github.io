// Fogwick – Notizzettel der „lebenden Antworten“: 5 gezeichnete Zeichen, Zettel-Zeilen aus echten Daten, Reichweiten-Ring   // 30-FRAGEN
// Konzept: Fragen und Kennenlernen Konzept.md C1–C6. Zettel werden nur beim Öffnen der Akte berechnet (fragen.js cacht kurz).
// Zeile = { ic: ok|zeit|kreis|fuss|frage, t: Text, sub: kleiner Vermerk, ring: {x,y,w,h,r,t} (antippbar), id, blass }
(function (root) {
'use strict';
const SIM = () => root.SIM, S = () => root.SIM && root.SIM.S, LW = () => root.LW;
const en = () => root.LANG === 'en';
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
const tx = (k, o, l) => { const T = root.FRTXT || { de: {}, en: {} }; return fill(((l || (en() ? 'en' : 'de')) === 'en' ? T.en : T.de)[k] || T.de[k] || k, o); };
const tt = (k, o) => { try { return root.t ? root.t(k, o) : k; } catch (e) { return k; } };
const bOf = id => { try { return id ? SIM().bOf(id) : null; } catch (e) { return null; } };
const DB = b => { try { return SIM().DB(b) || {}; } catch (e) { return {}; } };
const BD = tp => (SIM() && SIM().BDEF && SIM().BDEF[tp]) || null;
const nmT = tp => { try { return SIM().nm(tp); } catch (e) { return tp; } };
const bnB = b => { try { return SIM().bn(b); } catch (e) { return nmT(b.t); } };
const iName = i => { const v = tt('s_i_' + i); return en() ? v.toLowerCase() : v; };
const day = () => (S() ? S().day || 0 : 0);
const gap = (ax, ay, aw, ah, bx, by, bw, bh) => Math.max(0, bx - (ax + aw - 1), ax - (bx + bw - 1)) + Math.max(0, by - (ay + ah - 1), ay - (by + bh - 1));
const range = tp => { const d = BD(tp); return !d ? 10 : d.fl === 'park' ? 10 : d.decor ? 5 : 10; };
const offenB = b => !b.closed && b.betrieb !== 'leer' && !b.ohneWeg;
const gapB = (a, b) => { const da = DB(a), db = DB(b); return gap(a.x, a.y, da.w || 1, da.h || 1, b.x, b.y, db.w || 1, db.h || 1); };

// ------------------------------------------------------------------------------------------------ 5 Zeichen (16 px Pixel-Art) + 2 Chip-Zeichen (8 px)
const MAP = {
  ok: ['................', '................', '.............ab.', '............aab.', '...........aab..', '..........aab...', '.a.......aab....', '.aa.....aab.....', '.baa...aab......', '..baa.aab.......', '...baaaab.......', '....baab........', '.....bb.........', '................', '................', '................'],
  zeit: ['................', '..kkkkkkkkkkkk..', '..hhhhhhhhhhhh..', '...g........g...', '...gsssssssgg...', '....gsssssg.....', '.....gsssg......', '......gsg.......', '......g.g.......', '.....g..sg......', '....g...s.g.....', '...g...sss.g....', '...gsssssssg....', '..hhhhhhhhhhhh..', '..kkkkkkkkkkkk..', '................'],
  kreis: ['................', '.....aaaaaa.....', '...aab....baa...', '..ab........ba..', '..a..........a..', '.ab..........ba.', '.a............a.', '.a............a.', '.a............a.', '.a............a.', '.ab..........ba.', '..a..........a..', '..ab........ba..', '...aab....baa...', '.....aaaaaa.....', '................'],
  fuss: ['................', '..........f.f.f.', '.........f......', '..........fff...', '.........fffff..', '.........fffff..', '..f.f.f..fffff..', '.f.......ffff...', '..fff.....fff...', '.fffff..........', '.fffff....ff....', '.fffff....ff....', '.ffff...........', '..fff...........', '..ff............', '................'],
  frage: ['................', '.....aaaaa......', '....aabbbaa.....', '....aa...aa.....', '.........aa.....', '........aab.....', '.......aab......', '......aab.......', '......aa........', '......aa........', '................', '......aa........', '......aa........', '................', '................', '................'],
  neu: ['..aaaa..', '.abbbba.', 'abbccbba', 'abccccba', 'abccccba', 'abbccbba', '.abbbba.', '..aaaa..'],   // goldener Punkt = neue Frage
  stift: ['......aa', '.....abb', '....abba', '...abba.', '..abba..', '.cbba...', '.cca....', 'dd......'],   // kleiner Stift = Zettel hat sich getan
};
const PAL = { ok: { a: '#22305a', b: '#5d74b0' }, kreis: { a: '#6a4a2c', b: '#a8835a' }, frage: { a: '#6b5f86', b: '#a69ac2' }, fuss: { f: '#7a5234' }, zeit: { k: '#5a3414', h: '#9a6a3a', g: '#8fb4c0', s: '#e0a63c' },
  neu: { a: '#8a5a10', b: '#e8b23a', c: '#fff0a0' }, stift: { a: '#5a3414', b: '#d9a441', c: '#e8c9a0', d: '#2a2a3a' } };
const imgC = {};
function icon(k, blass) {
  const key = k + (blass ? 'b' : ''); if (imgC[key]) return imgC[key]; if (typeof document === 'undefined') return '';
  const m = MAP[k] || MAP.kreis, P = PAL[k] || PAL.kreis, n = m.length, c = document.createElement('canvas'); c.width = n; c.height = n; const g = c.getContext('2d');
  if (blass) g.globalAlpha = 0.42;
  m.forEach((r, y) => { for (let x = 0; x < n; x++) { const ch = r[x]; if (ch && ch !== '.' && P[ch]) { g.fillStyle = P[ch]; g.fillRect(x, y, 1, 1); } } });
  return (imgC[key] = c.toDataURL());
}

// ------------------------------------------------------------------------------------------------ Hilfen
function naechste(h, test) { const hd = DB(h), hw = hd.w || 1, hh = hd.h || 1; let best = 1e9, bb = null;
  for (const b of S().b) { if (b === h || !test(b)) continue; const d = DB(b), g = gap(h.x, h.y, hw, hh, b.x, b.y, d.w || 1, d.h || 1); if (g < best) { best = g; bb = b; } } return { g: best, b: bb }; }
const ringOf = (h, r, tb) => { const d = DB(h); return { x: h.x, y: h.y, w: d.w || 1, h: d.h || 1, r, t: tb ? { x: tb.x, y: tb.y, w: DB(tb).w || 1, h: DB(tb).h || 1 } : null }; };
function busNah(h, z) { try { const BL = window.BUSLINIEN; if (!BL || !BL.linienAm || !z) return false; const H = S().b.filter(b => (b.t === 'stadtbus' || b.t === 'bushalt') && BL.linienAm(b).length);   /* 32-NAH */
  const L1 = new Set(), L2 = new Set(); for (const b of H) { if (gapB(h, b) <= 5) for (const L of BL.linienAm(b)) L1.add(L); if (gapB(z, b) <= 5) for (const L of BL.linienAm(b)) L2.add(L); } for (const L of L1) if (L2.has(L)) return true; return false; } catch (e) { return false; } }
function naheZeile(h, test, r, txt, named) { const n = naechste(h, test); if (!n.b) return { ic: 'kreis', t: txt, ring: ringOf(h, r) };
  if (n.g <= r * 1.6 || busNah(h, n.b)) return { ic: 'ok', t: named ? bnB(n.b) : txt, ring: ringOf(h, r, n.b), sub: n.g > r * 1.6 ? tx('fr_zt_bus') : '' };   /* 32-NAH: „in der Nähe“ etwas weiter gefasst, Stadtbus verbindet */
  return { ic: 'fuss', t: named ? bnB(n.b) : txt, sub: tx('fr_zt_weit'), ring: ringOf(h, r, n.b) }; }
const wohnSit = p => { try { return SIM().wohnSit(p) || {}; } catch (e) { return {}; } };
const laerm = p => { const h = bOf(p.home); if (!h) return 0; try { return (SIM().effectsAt(h.x, h.y) || {}).laerm || 0; } catch (e) { return 0; } };
const satis = p => { try { return (root.G && G.person && (G.person(p.id) || {}).satis) || []; } catch (e) { return []; } };
const satV = (p, id, SA) => { const x = (SA || satis(p)).find(s => s.id === id); return x ? x.pct : null; };
const archJobs = p => { try { return ((root.PEOPLE && root.PEOPLE.ARCH[p.arch]) || {}).jobs || []; } catch (e) { return []; } };
function wunschTyp(p) { const L = p.lw; if (L && L.zf) return L.wf || ''; if (p.jobT && BD(p.jobT)) return p.jobT; return archJobs(p).find(BD) || ''; }
function jobPasst(p) { const j = bOf(p.job); if (!j) return false; const w = wunschTyp(p); if (w) return j.t === w; const tg = DB(j).tags || []; return tg.some(x => (p.interests || []).includes(x)); }
const jobTage = p => { const L = p.lw; return L && L.jd && L.jd.id === p.job ? day() - L.jd.s : 0; };
const betriebB = p => bOf(p.pacht) || (S().b.find(b => b.eigen === p.id && DB(b).cat !== 'living') || null);
const rel2 = p => { const o = []; for (const k in p.rel || {}) if (p.rel[k] > 25) { let q = null; try { q = SIM().personById(+k); } catch (e) { q = null; } if (q && !q.gone) o.push([p.rel[k], q]); } return o.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]); };

// ------------------------------------------------------------------------------------------------ 1 · Nähe
function nah(p, lv, offen) { const h = bOf(p.home), o = []; if (!h) return o; const named = lv >= 1 && offen;
  if (p.wish && BD(p.wish)) { const tp = p.wish; o.push(Object.assign(naheZeile(h, b => b.t === tp && !b.closed, range(tp), named ? nmT(tp) : tx('fr_zn_wunsch'), named), { id: 'w:' + tp })); }
  for (const i of (p.interests || []).slice(0, 3)) o.push(Object.assign(naheZeile(h, b => offenB(b) && (DB(b).tags || []).includes(i) && !DB(b).decor, 10, tx('fr_zn_int', { i: iName(i) }), named), { id: 'i:' + i }));
  o.push(Object.assign(naheZeile(h, b => !b.closed && ['park', 'bank', 'baum', 'brunnen'].includes(b.t), 5, tx('fr_zn_gruen'), false), { id: 'gruen' }));
  o.push(Object.assign(naheZeile(h, b => offenB(b) && ['kiosk', 'gemischt', 'supermarkt', 'baeckerei'].includes(b.t), 10, tx('fr_zn_laden'), named), { id: 'laden' }));
  return o; }

// ------------------------------------------------------------------------------------------------ 2 · Ziel (Schlösser in Alltagssprache) – Häkchen/Sanduhr/Kreis, „?“ bei Verschlossenen
const ZZ = (c, i, p, lv) => { if (c === 'traum') return tx('fr_zz_traum' + Math.min(2, i)); if (c === 'schule') return tx(p.role === 'schueler' || (p.age || 0) < 18 ? 'fr_zz_schule' : 'fr_zz_schuleA');
  if (c === 'wunsch') { const w = wunschTyp(p); return lv >= 3 && w && !(p.lw && p.lw.zf) ? tx('fr_zz_wunschX', { b: nmT(w) }) : tx('fr_zz_wunsch'); } return tx('fr_zz_' + c); };
function teil(p, c, i) {   // Sanduhr-Fälle: ist da/läuft, braucht nur noch Zeit
  const L = p.lw || {};
  if (c === 'freunde') return rel2(p).length === 1; if (c === 'fach') return !!bOf(p.job) && jobTage(p) > 0 && (archJobs(p).includes((bOf(p.job) || {}).t) || ['shops', 'food', 'services'].includes(DB(bOf(p.job)).cat));
  if (c === 'dabei') return jobPasst(p); if (c === 'stille') return (L.rt || 0) > 0; if (c === 'rund') return (L.pl || 0) > 0;
  if (c === 'traum') { const st = (p.traum && p.traum.st) || 0; return st > [1, 2, 3][i]; }
  return false; }
function ziel(p, lv, max, nz) {
  const W = LW(); if (!W || !W.hat(p)) return []; const L = W.init(p), set = W.curSet(p), K = W.KAP[set] || [], zf = !!L.zf && lv < 4, o = [];
  K.forEach((c, i) => { let r = null; try { r = W._cond(p, c, i); } catch (e) { r = { ok: false }; } const t = ZZ(c, i, p, lv);
    if (L.kap[i]) o.push({ ic: 'ok', t, sub: L.why[i] ? tx('fr_zt_seit', { b: nmT(L.why[i]) }) : '', id: 'z:' + c + i });
    else if (r && r.ok) o.push({ ic: 'zeit', t, sub: tx('fr_zt_zeit'), id: 'z:' + c + i });
    else o.push({ ic: teil(p, c, i) ? 'zeit' : 'kreis', t, sub: teil(p, c, i) ? tx('fr_zt_zeit') : '', id: 'z:' + c + i, c }); });
  if (zf) { const k = K.findIndex((c, i) => !L.kap[i]); if (k >= 0) { const c = K[k], h = (nz || []).find(x => x.c === c && !x.f);   // eine „?“-Zeile, bis Guter Freund – Nachbarn/Gazette/Beobachten decken sie auf
      o[k] = h ? Object.assign({}, o[k], { blass: 1, sub: quelle(h) }) : { ic: 'frage', t: tx('fr_zt_unklar', { n: p.first }), id: 'z:?' }; } }
  else for (const x of o) { const h = x.c && (nz || []).find(y => y.c === x.c && !y.f); if (h && x.ic === 'kreis' && lv < 1) { x.blass = 1; x.sub = quelle(h); } }
  return max ? sortiere(o).slice(0, max) : o; }
const quelle = h => h.src === 'g' ? tx('fr_zt_gazette') : h.src === 's' ? tx('fr_zt_gesehen') : tx('fr_zt_sagt', { a: h.a || '' });

// ------------------------------------------------------------------------------------------------ 3 · Wohnen
function wohn(p, lv) { const h = bOf(p.home), o = []; if (!h) return [{ ic: 'kreis', t: tx('fr_zw_platz'), id: 'wo:platz' }];
  const ws = wohnSit(p), SA = satis(p), why = ws.why || '';
  o.push({ ic: ws.id === 'eng' && (why === 's_ws_voll' || why === 's_ws_wagen') ? 'kreis' : 'ok', t: tx('fr_zw_platz'), id: 'wo:platz' });
  if (why === 's_ws_split') o.push({ ic: 'kreis', t: tx('fr_zw_dach'), id: 'wo:dach' });
  if (why === 's_ws_fremd') o.push({ ic: 'kreis', t: tx('fr_zw_eigen'), id: 'wo:eigen' });
  const mi = satV(p, 'miete', SA); o.push({ ic: why === 's_ws_teuer' || (mi != null && mi < 40) ? 'kreis' : 'ok', t: tx('fr_zw_miete'), id: 'wo:miete' });
  const wv = satV(p, 'wohnen', SA); o.push({ ic: wv != null && wv >= 55 ? 'ok' : 'kreis', t: tx('fr_zw_lage'), id: 'wo:lage' });
  o.push({ ic: laerm(p) < 1 ? 'ok' : 'kreis', t: tx('fr_zw_ruhig'), id: 'wo:ruhig' });
  if (LW() && LW().artOf(p) === 'haus') o.push({ ic: h.eigen === p.id || p.zielOk ? 'ok' : 'kreis', t: tx('fr_zw_uns'), id: 'wo:uns' });
  return o; }

// ------------------------------------------------------------------------------------------------ 4 · Arbeit
function arbeit(p, lv) { const h = bOf(p.home), o = [];
  if (p.role === 'schueler' || (p.age || 0) < 18) { let sc = null; try { sc = SIM().schoolFor ? SIM().schoolFor(p) : null; } catch (e) { sc = null; } return [{ ic: sc ? 'ok' : 'kreis', t: tx('fr_za_schule'), id: 'a:schule', ring: h && sc && sc.x != null ? ringOf(h, 10, sc) : h ? ringOf(h, 10) : null }]; }
  if (p.role === 'rentner') return h ? [Object.assign(naheZeile(h, b => offenB(b) && (DB(b).tags || []).some(t => (p.interests || []).includes(t)) && ['food', 'fun', 'public'].includes(DB(b).cat), 10, tx('fr_za_rente'), false), { id: 'a:rente' })] : [];
  const pa = bOf(p.pacht), j = bOf(p.job) || pa; o.push({ ic: j ? 'ok' : 'kreis', t: tx('fr_za_da'), sub: j && lv >= 1 ? bnB(j) : '', id: 'a:da' });
  if (j) { o.push({ ic: pa || jobPasst(p) ? 'ok' : 'kreis', t: tx('fr_za_passt'), id: 'a:passt' });
    if (h) { const g = gapB(h, j); o.push({ ic: g <= 10 ? 'ok' : 'fuss', t: tx('fr_za_weg'), sub: g > 10 ? tx('fr_zt_weit') : '', ring: ringOf(h, 10, j), id: 'a:weg' }); }
    const ein = pa || jobTage(p) >= 10; o.push({ ic: ein ? 'ok' : 'zeit', t: tx('fr_za_ein'), sub: ein ? '' : tx('fr_zt_zeit'), id: 'a:ein' }); }
  return o; }

// ------------------------------------------------------------------------------------------------ 5 · Betrieb (Pächter/Inhaber)
function betrieb(p, lv) { const b = betriebB(p); if (!b) return arbeit(p, lv); const d = DB(b), o = [];
  let n = 0; for (const q of S().people) { if (q.gone) continue; const hb = q.home && bOf(q.home); if (hb && gapB(hb, b) <= 10) n++; }
  o.push({ ic: n >= 12 ? 'ok' : 'kreis', t: tx('fr_zb_kund'), ring: ringOf(b, 10), id: 'b:kund' });
  o.push({ ic: !b.closed && b.betrieb !== 'leer' ? 'ok' : 'kreis', t: tx('fr_zb_ware'), id: 'b:ware' });
  if ((d.jobs || 0) > 1) o.push({ ic: (b.staff || 0) >= (d.jobs || 1) ? 'ok' : 'kreis', t: tx('fr_zb_haende'), id: 'b:haende' });
  const pl = (p.lw && p.lw.pl) || 0; o.push({ ic: pl >= 14 ? 'ok' : pl > 0 ? 'zeit' : 'kreis', t: tx('fr_zb_plus'), sub: pl > 0 && pl < 14 ? tx('fr_zt_zeit') : '', id: 'b:plus' });
  o.push({ ic: b.eigen === p.id ? 'ok' : 'kreis', t: tx('fr_zb_mir'), id: 'b:mir' });
  return o; }

// ------------------------------------------------------------------------------------------------ 6 · Leute
function leute(p, lv) { const h = bOf(p.home), o = [], F = rel2(p);
  for (let k = 0; k < 2; k++) o.push(F[k] ? { ic: 'ok', t: lv >= 1 ? F[k].first : tx('fr_zl_fr0'), id: 'l:f' + k } : { ic: 'kreis', t: tx('fr_zl_fr0'), id: 'l:f' + k });
  if (h) { const z = naheZeile(h, b => offenB(b) && ['cafe', 'wirtshaus', 'imbiss', 'park', 'bank', 'brunnen'].includes(b.t), 10, tx('fr_zl_treff'), false); if (z.ic === 'ok' && lv >= 1 && z.ring && z.ring.t) { const tb = S().b.find(b => b.x === z.ring.t.x && b.y === z.ring.t.y); if (tb) z.sub = bnB(tb); } o.push(Object.assign(z, { id: 'l:treff' })); }
  const fam = S().people.some(q => q !== p && !q.gone && (q.hh === p.hh || (q.last === p.last && q.home && q.home !== p.home && p.fam && q.fam)));
  o.push({ ic: fam ? 'ok' : 'kreis', t: tx('fr_zl_fam'), id: 'l:fam' });
  const nb = satV(p, 'nachbarn'); if (nb != null) o.push({ ic: nb >= 50 ? 'ok' : 'kreis', t: tx('fr_zl_nachb'), id: 'l:nachb' });
  return o; }

// ------------------------------------------------------------------------------------------------ 7 · Stört (nur Minus-Zeilen; verschwundene → Häkchen „ist besser geworden“)
function stoerSet(p) { const SA = satis(p), m = []; if (laerm(p) >= 1) m.push('laerm');
  for (const [id, k] of [['miete', 'miete'], ['steuern', 'steuer'], ['stress', 'stress'], ['wohnen', 'wohnen']]) { const v = satV(p, id, SA); if (v != null && v < 40) m.push(k); } return m; }
function stoer(p, lv, alt) { const m = stoerSet(p), o = m.map(k => ({ ic: 'kreis', t: tx('fr_zs_' + k), id: 's:' + k }));
  for (const k of alt || []) if (!m.includes(k)) o.push({ ic: 'ok', t: tx('fr_zs_' + k), sub: tx('fr_zt_besser'), id: 's:' + k });
  if (!o.length) o.push({ ic: 'ok', t: tx('fr_zs_nichts'), id: 's:0' }); return o; }

// Geld (Frage 12): Geld-Zeile des Ziels + Miete
function geld(p, lv) { const W = LW(); let r = { ok: false }; try { r = W._cond(p, 'geld', 0); } catch (e) { r = { ok: false }; } const o = [{ ic: r.ok ? 'ok' : (p.geld || 0) > 0 ? 'zeit' : 'kreis', t: tx('fr_zz_geld'), sub: !r.ok && (p.geld || 0) > 0 ? tx('fr_zt_zeit') : '', id: 'g:geld' }];
  const set = W.curSet(p), K = W.KAP[set] || []; if (K.includes('kaufgeld')) { const i = K.indexOf('kaufgeld'), ok = !!p.lw.kap[i]; let c = { ok: false }; try { c = W._cond(p, 'kaufgeld', i); } catch (e) { c = { ok: false }; } o.push({ ic: ok || c.ok ? 'ok' : 'kreis', t: tx('fr_zz_kaufgeld'), id: 'g:kauf' }); }
  const mi = wohn(p, lv).find(x => x.id === 'wo:miete'); if (mi) o.push(mi); return o; }

const RANG = { kreis: 0, fuss: 1, frage: 2, zeit: 3, ok: 4 };
const sortiere = o => o.map((x, i) => [x, i]).sort((a, b) => (RANG[a[0].ic] - RANG[b[0].ic]) || a[1] - b[1]).map(x => x[0]);   // offen vor erfüllt
function rows(kind, p, lv, opt) {
  opt = opt || {}; let o = [];
  try {
    if (kind === 'nah') o = nah(p, lv, !(p.lw && p.lw.zf)); else if (kind === 'wohn') o = wohn(p, lv); else if (kind === 'arbeit') o = arbeit(p, lv); else if (kind === 'betrieb') o = betrieb(p, lv);
    else if (kind === 'leute') o = leute(p, lv); else if (kind === 'stoer') o = stoer(p, lv, opt.alt); else if (kind === 'geld') o = geld(p, lv);
    else if (kind === 'ziel') return ziel(p, lv, opt.max || 0, opt.nz);
  } catch (e) { console.warn('ZETTEL', kind, e); o = []; }
  return sortiere(o);
}

// ------------------------------------------------------------------------------------------------ Reichweiten-Ring: eigene Bildschirm-Ebene über der Welt (auch in der Übersicht), nur auf Tipp, 4 s
let RING = null, CV = null, RAF = 0;
function ring(r) { RING = Object.assign({ t0: performance.now(), dur: 4200 }, r); if (!RAF && typeof requestAnimationFrame !== 'undefined') RAF = requestAnimationFrame(tick); }
function cv() { if (CV && CV.isConnected) return CV; CV = document.createElement('canvas'); CV.id = 'fr-ring'; CV.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:4'; document.body.appendChild(CV); return CV; }
function tick() {
  RAF = 0; const c = cv(), W = innerWidth, H = innerHeight; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
  if (!RING || !root.G || !G.clientOf) { RING = null; c.style.display = 'none'; return; } c.style.display = '';
  const R = RING, t = (performance.now() - R.t0) / R.dur; if (t >= 1) { RING = null; c.style.display = 'none'; return; }
  const a = Math.min(1, t * 6) * Math.min(1, (1 - t) * 4), P = (x, y) => { const q = G.clientOf(x * 16, y * 16, 0); return [Math.round(q[0]) + 0.5, Math.round(q[1]) + 0.5]; };
  const x0 = R.x, y0 = R.y, x1 = R.x + R.w, y1 = R.y + R.h, r = R.r, pu = 0.85 + 0.15 * Math.sin(t * 18);
  const poly = (pts, fill, stroke, lw, dash) => { g.beginPath(); pts.forEach((q, i) => { const s = P(q[0], q[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); g.setLineDash([]); } };
  const oct = [[x0 - r, y0], [x0, y0 - r], [x1, y0 - r], [x1 + r, y0], [x1 + r, y1], [x1, y1 + r], [x0, y1 + r], [x0 - r, y1]];
  poly(oct, 'rgba(255,214,120,' + (0.24 * a).toFixed(3) + ')', 'rgba(50,28,8,' + (0.8 * a).toFixed(3) + ')', 5);   // dunkler Rand für Kontrast
  poly(oct, null, 'rgba(255,232,150,' + (a * pu).toFixed(3) + ')', 3, [10, 6]);
  poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'rgba(255,240,190,' + (0.5 * a).toFixed(3) + ')', 'rgba(255,248,215,' + a.toFixed(3) + ')', 3);   // das Zuhause
  if (R.t) { const T = R.t, inR = gap(R.x, R.y, R.w, R.h, T.x, T.y, T.w, T.h) <= r; poly([[T.x, T.y], [T.x + T.w, T.y], [T.x + T.w, T.y + T.h], [T.x, T.y + T.h]], inR ? 'rgba(140,220,140,' + (0.35 * a).toFixed(3) + ')' : 'rgba(235,150,90,' + (0.35 * a).toFixed(3) + ')', inR ? 'rgba(200,255,200,' + a.toFixed(3) + ')' : 'rgba(255,196,150,' + a.toFixed(3) + ')', 2); }
  RAF = requestAnimationFrame(tick);
}
function draw() { /* alt: render.js-Haken – Ring zeichnet jetzt die eigene Ebene */ }
function zeigen(r) {   // Kamera fährt zum Haus und so weit heraus, dass der ganze Ring ins Bild passt; Ring 4 s
  if (!r) return; ring(r); try { const cx = (r.x + r.w / 2) * 16, cy = (r.y + r.h / 2) * 16, C = root.G && G.cine; if (!C || !C.get || !C.set) return;
    const F = C.get(), ext = (r.w + r.h + 2 * r.r) * 16, zt = Math.max(0.3, Math.min(F.z || 1, innerWidth * 0.86 / ext, innerHeight * 0.6 / (ext / 2))), t0 = performance.now();
    const dz = F.z && zt < F.z && G.zoom ? Math.log(zt / F.z) / Math.log(1.3) : 0; let e0 = 0;   // G.zoom darf bis in die Übersicht (cine.set nur bis zMin)
    const step = () => { const q = Math.min(1, (performance.now() - t0) / 900), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; if (dz) G.zoom(dz * (e - e0)); e0 = e; C.set(F.x + (cx - F.x) * e, F.y + (cy + 3 - F.y) * e, 0); if (q < 1 && RING) requestAnimationFrame(step); };
    requestAnimationFrame(step); } catch (e) { /* egal */ }
}
root.ZETTEL = { icon, ring, zeigen, draw, tx, rows, stoerSet, jobPasst, wunschTyp, rel2, betriebB, jobTage, _nah: nah, get ringAn() { return !!RING; }, get _ring() { return RING; } };
})(typeof window !== 'undefined' ? window : globalThis);
