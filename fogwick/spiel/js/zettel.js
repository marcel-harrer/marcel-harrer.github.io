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
const NAHF = 1.6, BUSF = ['#d8443a', '#2f6fd0', '#2f9a52', '#8a4ac0', '#e07a24', '#1fa0a8'];   // 32-NAH2: Nähe-Zone = r × 1,6; Linienfarben wie buslinien.js
const box4 = b => { const d = DB(b); return { x: b.x, y: b.y, w: d.w || 1, h: d.h || 1 }; };
function busLinien(h, Z) {   // 32-NAH2: Linien, deren Halt in der Nähe-Zone des Hauses liegt und die wirklich fahren (≥ 2 Halte, Bus da) → [{ L, von, halte }]
  try { const BL = root.BUSLINIEN; if (!BL || !BL.linienAm || !BL.rt || !S() || !S().b) return []; try { BL.sync && BL.sync(); } catch (e) { /* egal */ }
    const o = [], seen = new Set();
    for (const b of S().b) { if ((b.t !== 'stadtbus' && b.t !== 'bushalt') || b.closed || gapB(h, b) > Z) continue;
      for (const L of BL.linienAm(b)) { const R = BL.rt(L.id), H = R && R.halte || []; if (seen.has(L.id) || H.length < 2 || !(L.busse > 0) || !H.includes(b)) continue; seen.add(L.id); o.push({ L, von: b, halte: H }); } }
    return o; } catch (e) { return []; } }
function busZiel(h, test, Z, BLs) {   // 32-NAH2: nächstes passendes Gebäude in der vollen Nähe-Zone (Z) um eine andere Haltestelle einer erreichbaren Linie
  let best = null; for (const x of BLs || busLinien(h, Z)) for (const st of x.halte) { if (st === x.von) continue;
    for (const b of S().b) { if (b === h || !test(b)) continue; const g = gapB(st, b); if (g <= Z && (!best || g < best.g)) best = { b, g, st, L: x.L, von: x.von }; } }
  return best; }
function busRing(ring, BLs, hit) { if (!BLs || !BLs.length) return ring; ring.bus = BLs.map(x => ({ col: BUSF[(x.L.farbe || 0) % BUSF.length], von: box4(x.von), halte: x.halte.map(box4), use: hit && hit.L === x.L ? x.halte.indexOf(hit.st) : -1 }));   /* 32-NAH2 */
  if (hit) ring.via = box4(hit.st); return ring; }
function naheZeile(h, test, r, txt, named) { const Z = Math.round(r * NAHF), n = naechste(h, test), BLs = busLinien(h, Z);   // 32-NAH2: Bus-Regel (Marcel 25.12.): Halt in der Zone → um jeden anderen Halt der Linie gilt die volle Zone
  if (!n.b) return { ic: 'kreis', t: txt, ring: busRing(ringOf(h, Z), BLs) };
  if (n.g <= Z) return { ic: 'ok', t: named ? bnB(n.b) : txt, ring: Object.assign(busRing(ringOf(h, Z, n.b), BLs), { tOk: 1 }), sub: '' };
  const hit = busZiel(h, test, Z, BLs); if (hit) return { ic: 'ok', t: named ? bnB(hit.b) : txt, ring: Object.assign(busRing(ringOf(h, Z, hit.b), BLs, hit), { tOk: 1 }), sub: tx('fr_zt_bus') };
  return { ic: 'fuss', t: named ? bnB(n.b) : txt, sub: tx('fr_zt_weit'), ring: busRing(ringOf(h, Z, n.b), BLs) }; }
function nahPaar(h, b, r) {   // 32-NAH3: gemeinsame Regel für ein bestimmtes Ziel – Zone r × 1,6 ums Haus, sonst volle Zone um einen verbundenen Halt
  const Z = Math.round(r * NAHF), BLs = busLinien(h, Z); if (!b) return { ok: false, Z, BLs, hit: null };
  if (gapB(h, b) <= Z) return { ok: true, Z, BLs, hit: null };
  let hit = null; for (const x of BLs) for (const st of x.halte) { if (st === x.von) continue; const g = gapB(st, b); if (g <= Z && (!hit || g < hit.g)) hit = { b, g, st, L: x.L, von: x.von }; }
  return { ok: !!hit, Z, BLs, hit }; }
const ringPaar = (h, np, tb) => Object.assign(busRing(ringOf(h, np.Z, tb), np.BLs, np.hit), np.ok ? { tOk: 1 } : {});   // 32-NAH3: Haus-Ring + Bus-Ringe
function wegNah(p) { try { const h = bOf(p.home), j = bOf(p.job) || bOf(p.pacht); return !!(h && j && nahPaar(h, j, 10).ok); } catch (e) { return false; } }   // 32-NAH3: für wegzeit.js (Arbeitsweg-Laune)
function nahOk(h, test, r) { const Z = Math.round(r * NAHF); return naechste(h, test).g <= Z || !!busZiel(h, test, Z); }   // 32-NAH2: dieselbe Regel für sim.js (Wünsche)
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
  if (p.role === 'schueler' || (p.age || 0) < 18) { let sc = null; try { sc = SIM().schoolFor ? SIM().schoolFor(p) : null; } catch (e) { sc = null; } const np = h ? nahPaar(h, sc && sc.x != null ? sc : null, 10) : null; return [{ ic: sc ? 'ok' : 'kreis', t: tx('fr_za_schule'), sub: sc && np && np.hit ? tx('fr_zt_bus') : '', id: 'a:schule', ring: np ? Object.assign(ringPaar(h, np, sc && sc.x != null ? sc : null), sc ? { tOk: 1 } : {}) : null }]; }   /* 32-NAH3: Schule = Spiel-Zuteilung (schulen.js), Ring wie überall */
  if (p.role === 'rentner') return h ? [Object.assign(naheZeile(h, b => offenB(b) && (DB(b).tags || []).some(t => (p.interests || []).includes(t)) && ['food', 'fun', 'public'].includes(DB(b).cat), 10, tx('fr_za_rente'), false), { id: 'a:rente' })] : [];
  const pa = bOf(p.pacht), j = bOf(p.job) || pa; o.push({ ic: j ? 'ok' : 'kreis', t: tx('fr_za_da'), sub: j && lv >= 1 ? bnB(j) : '', id: 'a:da' });
  if (j) { o.push({ ic: pa || jobPasst(p) ? 'ok' : 'kreis', t: tx('fr_za_passt'), id: 'a:passt' });
    if (h) { const np = nahPaar(h, j, 10); let wm = null; try { wm = root.WEG && WEG.commute ? WEG.commute(p) : null; } catch (e) { wm = null; } const wOk = !!(wm && wm.min <= 10), ok = np.ok || wOk;   /* 32-NAH3: Zone/Bus-Regel oder echte Wegzeit ≤ 10 Min. (darunter keine Weg-Laune, wegzeit.js) */
      o.push({ ic: ok ? 'ok' : 'fuss', t: tx('fr_za_weg'), sub: !ok ? tx('fr_zt_weit') : (np.hit || (!np.ok && wm && wm.mode === 'bus')) ? tx('fr_zt_bus') : '', ring: Object.assign(ringPaar(h, np, j), ok ? { tOk: 1 } : {}), id: 'a:weg' }); }
    const ein = pa || jobTage(p) >= 10; o.push({ ic: ein ? 'ok' : 'zeit', t: tx('fr_za_ein'), sub: ein ? '' : tx('fr_zt_zeit'), id: 'a:ein' }); }
  return o; }

// ------------------------------------------------------------------------------------------------ 5 · Betrieb (Pächter/Inhaber)
function betrieb(p, lv) { const b = betriebB(p); if (!b) return arbeit(p, lv); const d = DB(b), o = [];
  let n = 0; const HC = new Map(); for (const q of S().people) { if (q.gone || !q.home) continue; if (!HC.has(q.home)) { const hb = bOf(q.home); HC.set(q.home, !!(hb && nahPaar(hb, b, 10).ok)); } if (HC.get(q.home)) n++; }   /* 32-NAH3: Kunden = Bewohner, für die der Laden nah ist (auch per Bus) */
  const nb = nahPaar(b, null, 10); o.push({ ic: n >= 12 ? 'ok' : 'kreis', t: tx('fr_zb_kund'), ring: ringPaar(b, nb, null), id: 'b:kund' });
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
function ring(r) { RING = Object.assign({ t0: performance.now(), dur: r && r.net ? Infinity : r && r.bus && r.bus.length ? 5600 : 4200 }, r); if (!RAF && typeof requestAnimationFrame !== 'undefined') RAF = requestAnimationFrame(tick); }   // 32-NAH2: mit Bus-Ringen länger, Busnetz bis „Weiter“
function cv() { if (CV && CV.isConnected) return CV; CV = document.createElement('canvas'); CV.id = 'fr-ring'; CV.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:4'; document.body.appendChild(CV); return CV; }
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, a).toFixed(3) + ')'; };
const same = (A, B) => A && B && A.x === B.x && A.y === B.y;
function busIco(g, X, Y, col, a, big) {   // 32-NAH2: kleines gezeichnetes Bus-Symbol (Pixel), Mitte X/Y
  const s = big ? 2 : 1.5, w = Math.round(10 * s), h = Math.round(8 * s), x = Math.round(X - w / 2), y = Math.round(Y - h - 3 * s);
  g.globalAlpha = a; g.fillStyle = '#1e140a'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillRect(Math.round(X) - 1, y + h, 2, Math.round(4 * s));   // Rand + Pfosten
  g.fillStyle = col; g.fillRect(x, y, w, h); g.fillStyle = '#fff6e0'; const ww = Math.max(2, Math.round(2 * s)); for (let i = 0; i < 3; i++) g.fillRect(x + Math.round(s) + i * Math.round(3 * s), y + Math.round(s), ww, ww + 1);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + h - Math.round(2 * s), w, Math.round(s)); g.fillStyle = '#1e140a'; g.fillRect(x + Math.round(s), y + h - Math.round(s), Math.round(2 * s), Math.round(2 * s)); g.fillRect(x + w - Math.round(3 * s), y + h - Math.round(s), Math.round(2 * s), Math.round(2 * s)); g.globalAlpha = 1; }
function tick() {
  RAF = 0; const c = cv(), W = innerWidth, H = innerHeight; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.clearRect(0, 0, W, H);
  if (!RING || !root.G || !G.clientOf) { RING = null; c.style.display = 'none'; zurueck(); return; } c.style.display = '';
  const R = RING, t = (performance.now() - R.t0) / R.dur; if (t >= 1) { RING = null; c.style.display = 'none'; zurueck(); return; }
  if (BACK && root.ui && ui.open) { BACK = null; knopf(false); }   /* 32-NAH2: anderes Fenster aufgemacht → Spieler ist weiter */
  if (R.net && root.ui && ui.open) { netZu(false); RAF = requestAnimationFrame(tick); return; }   // 32-NAH2: Busnetz – anderes Fenster → still beenden
  const tt = R.net ? (performance.now() - R.t0) / 1000 : t * R.dur / 1000, a = R.net ? Math.min(1, tt * 3) : Math.min(1, t * 6) * Math.min(1, (1 - t) * 4), P = (x, y) => { const q = G.clientOf(x * 16, y * 16, 0); return [Math.round(q[0]) + 0.5, Math.round(q[1]) + 0.5]; };
  const r = R.r, pu = 0.85 + 0.15 * Math.sin(tt * 4.3);
  const poly = (pts, fill, stroke, lw, dash) => { g.beginPath(); pts.forEach((q, i) => { const s = P(q[0], q[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); g.setLineDash([]); } };
  const octOf = (B, rr) => [[B.x - rr, B.y], [B.x, B.y - rr], [B.x + B.w, B.y - rr], [B.x + B.w + rr, B.y], [B.x + B.w + rr, B.y + B.h], [B.x + B.w, B.y + B.h + rr], [B.x, B.y + B.h + rr], [B.x - rr, B.y + B.h]];
  const mid = B => P(B.x + B.w / 2, B.y + B.h / 2), BUS = R.bus || [];
  for (const L of BUS) L.halte.forEach((B, i) => { if (!R.net && same(B, L.von)) return; const o = octOf(B, r), hi = i === L.use;   // 32-NAH2: volle Nähe-Zone um jeden Halt der Linie – Füllung + dicker Rand in Linienfarbe
    poly(o, rgba(L.col, (hi ? 0.3 : 0.2) * a), 'rgba(30,20,10,' + (0.6 * a).toFixed(3) + ')', 6); poly(o, null, rgba(L.col, a * (hi ? pu : 0.95)), 3.5, [10, 6]); });
  for (const L of BUS) { g.beginPath(); L.halte.forEach((B, i) => { const s = mid(B); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.lineJoin = 'round'; g.lineCap = 'round';   // Strecke
    g.strokeStyle = 'rgba(30,20,10,' + (0.75 * a).toFixed(3) + ')'; g.lineWidth = 9; g.stroke(); g.strokeStyle = rgba(L.col, a); g.lineWidth = 5; g.stroke(); g.setLineDash([2, 10]); g.strokeStyle = 'rgba(255,246,224,' + (0.8 * a).toFixed(3) + ')'; g.lineWidth = 2; g.stroke(); g.setLineDash([]); }
  if (!R.net) { const oct = octOf(R, r), x0 = R.x, y0 = R.y, x1 = R.x + R.w, y1 = R.y + R.h;
    poly(oct, 'rgba(255,214,120,' + (0.24 * a).toFixed(3) + ')', 'rgba(50,28,8,' + (0.8 * a).toFixed(3) + ')', 5);   // dunkler Rand für Kontrast
    poly(oct, null, 'rgba(255,232,150,' + (a * pu).toFixed(3) + ')', 3, [10, 6]);
    poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'rgba(255,240,190,' + (0.5 * a).toFixed(3) + ')', 'rgba(255,248,215,' + a.toFixed(3) + ')', 3); }   // das Zuhause
  for (const L of BUS) L.halte.forEach((B, i) => { const s = mid(B); busIco(g, s[0], s[1], L.col, a, same(B, L.von) || i === L.use || R.net && same(B, R.sel)); });
  if (R.t) { const T = R.t, inR = R.tOk || gap(R.x, R.y, R.w, R.h, T.x, T.y, T.w, T.h) <= r; poly([[T.x, T.y], [T.x + T.w, T.y], [T.x + T.w, T.y + T.h], [T.x, T.y + T.h]], inR ? 'rgba(140,220,140,' + (0.45 * a).toFixed(3) + ')' : 'rgba(235,150,90,' + (0.45 * a).toFixed(3) + ')', 'rgba(30,20,10,' + (0.8 * a).toFixed(3) + ')', 4);
    poly([[T.x, T.y], [T.x + T.w, T.y], [T.x + T.w, T.y + T.h], [T.x, T.y + T.h]], null, inR ? 'rgba(200,255,200,' + a.toFixed(3) + ')' : 'rgba(255,196,150,' + a.toFixed(3) + ')', 2); }
  RAF = requestAnimationFrame(tick);
}
function draw() { /* alt: render.js-Haken – Ring zeichnet jetzt die eigene Ebene */ }
// 32-NAH2: „Zurück zur Akte“ – nach dem Ring öffnet die Akte wieder genau dort (Person, Reiter, Scroll); Knopf für sofort; nie mitten in einer Aktion
let BACK = null, BTN = null, PDOWN = 0;
if (typeof addEventListener !== 'undefined') { addEventListener('pointerdown', () => { PDOWN++; }, true); addEventListener('pointerup', () => { PDOWN = Math.max(0, PDOWN - 1); }, true); addEventListener('pointercancel', () => { PDOWN = 0; }, true); }
const ruhig = () => { try { const u = root.ui; if (u && u.open) return false; if (root.G && (G.ghost || G.following)) return false; const tb = document.getElementById('tbar'); if (tb && !tb.hidden) return false; const pl = document.getElementById('place'); if (pl && !pl.hidden) return false;
  for (const id of ['dlg', 'dialog', 'kdlg']) { const e = document.getElementById(id); if (e && !e.hidden && e.offsetParent) return false; } return true; } catch (e) { return false; } };
const unten = () => 'bottom:calc(env(safe-area-inset-bottom,0px) + ' + (innerHeight <= 480 ? 64 : 92) + 'px)';
function platz(el) {   // 32-NAH2: freien Platz suchen (unten bevorzugt, Mitte zuerst) – nie über Knöpfen, Karten, Leisten
  try { el.style.left = '0px'; el.style.top = '0px'; el.style.bottom = 'auto'; el.style.transform = 'none'; el.style.visibility = 'hidden'; const w = Math.ceil(el.getBoundingClientRect().width), h = Math.ceil(el.getBoundingClientRect().height), W = innerWidth, H = innerHeight;
    const OB = []; for (const id of ['bMenu', 'bMoney', 'bGoals', 'bBuild', 'klern']) { const e = document.getElementById(id); if (!e || e.hidden || !e.offsetParent) continue; const r = e.getBoundingClientRect(); if (!r.width) continue; const cs = getComputedStyle(e, '::before'), bw = parseFloat(cs.width) || 0, bh = cs.content && cs.content !== 'none' ? parseFloat(cs.height) || 0 : 0;   // Kreis-Knöpfe sind ::before über dem Schild
      OB.push([Math.min(r.left, r.left + r.width / 2 - bw / 2) - 4, r.top - bh - 6, Math.max(r.right, r.left + r.width / 2 + bw / 2) + 4, r.bottom + 4]); }
    const frei = (x, y) => { for (const o of OB) if (x < o[2] && x + w > o[0] && y < o[3] && y + h > o[1]) return false; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 2; j++) { const e = document.elementFromPoint(x + 2 + (w - 4) * i / 4, y + 2 + (h - 4) * j / 2); if (e && e.tagName !== 'CANVAS' && e !== document.body && e !== document.documentElement && !(e.id === 'game' || e.id === 'stage')) return false; } return true; };
    let best = null; for (let y = H - h - 8; y >= 50 && !best; y -= 12) { const xs = [Math.round((W - w) / 2)]; for (let x = 8; x <= W - w - 8; x += 16) xs.push(x); xs.sort((p, q) => Math.abs(p - (W - w) / 2) - Math.abs(q - (W - w) / 2)); for (const x of xs) if (frei(x, y)) { best = [x, y]; break; } }
    if (!best) best = [Math.round((W - w) / 2), H - h - 100]; el.style.left = best[0] + 'px'; el.style.top = best[1] + 'px'; } catch (e) { /* egal */ } el.style.visibility = ''; }
function knopf(on) { if (typeof document === 'undefined') return; if (!on) { if (BTN) BTN.remove(); BTN = null; return; } if (BTN && BTN.isConnected) return;
  const T = en() ? 'Back to file' : 'Zurück zur Akte'; BTN = document.createElement('button'); BTN.id = 'fr-back'; BTN.type = 'button'; BTN.className = 'pri'; BTN.textContent = '‹ ' + T; BTN.setAttribute('aria-label', T);
  BTN.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);' + unten() + ';z-index:30;min-height:44px;padding:6px 16px;font-size:calc(16px * var(--fzg, 1));white-space:nowrap;box-shadow:0 2px 0 rgba(0,0,0,.35)';   /* 32-SCHRIFT2 */
  BTN.onclick = ev => { ev.stopPropagation(); RING = null; zurueck(true); }; document.body.appendChild(BTN); platz(BTN); }
function zurueck(sofort) { const m = BACK; if (!m) return knopf(false);
  if (!ruhig() && !(sofort && root.ui && !root.ui.open)) { BACK = null; return knopf(false); }   // Spieler macht gerade etwas anderes → nicht dazwischenfunken
  if (PDOWN && !sofort) { setTimeout(() => zurueck(), 400); return; }   // Finger noch auf der Karte → kurz warten
  BACK = null; knopf(false); try { root.ui && ui.akteZurueck ? ui.akteZurueck(m) : root.ui && ui.file({ id: m.id }); } catch (e) { /* egal */ } }
function fit(bx, hFrac) {   // 32-NAH2: Kamera so weit heraus, dass das Kästchen bx (Felder) ganz ins Bild passt – gemessen in Bildschirm-Pixeln
  try { const C = root.G && G.cine; if (!C || !C.get || !C.set || !G.clientOf) return; const F = C.get(), z0 = F.z || 1, cx = (bx[0] + bx[2]) / 2 * 16, cy = (bx[1] + bx[3]) / 2 * 16;
    const Q = [[bx[0], bx[1]], [bx[2], bx[1]], [bx[2], bx[3]], [bx[0], bx[3]]].map(q => G.clientOf(q[0] * 16, q[1] * 16, 0)), xs = Q.map(q => q[0]), ys = Q.map(q => q[1]);
    const w = Math.max(1, Math.max(...xs) - Math.min(...xs)), h = Math.max(1, Math.max(...ys) - Math.min(...ys)), zt = Math.max(0.3, Math.min(z0, z0 * innerWidth * 0.9 / w, z0 * innerHeight * (hFrac || 0.6) / h)), t0 = performance.now();
    const dz = zt < z0 && G.zoom ? Math.log(zt / z0) / Math.log(1.3) : 0; let e0 = 0;   // G.zoom darf bis in die Übersicht (cine.set nur bis zMin)
    const step = () => { const q = Math.min(1, (performance.now() - t0) / 900), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; if (dz) G.zoom(dz * (e - e0)); e0 = e; C.set(F.x + (cx - F.x) * e, F.y + (cy + 3 - F.y) * e, 0); if (q < 1 && RING) requestAnimationFrame(step); };
    requestAnimationFrame(step); } catch (e) { /* egal */ } }
const bxAdd = (bx, B, rr) => { rr = rr || 0; bx[0] = Math.min(bx[0], B.x - rr); bx[1] = Math.min(bx[1], B.y - rr); bx[2] = Math.max(bx[2], B.x + B.w + rr); bx[3] = Math.max(bx[3], B.y + B.h + rr); return bx; };
function zeigen(r, back) {   // Kamera fährt so weit heraus, dass Haus-Ring, Ziel und alle verbundenen Halte mit ihren vollen Ringen ins Bild passen
  if (!r) return; BACK = back && back.id != null ? back : null; netZu(false); ring(r); knopf(!!BACK);
  const bx = bxAdd([1e9, 1e9, -1e9, -1e9], r, r.r); if (r.t) bxAdd(bx, r.t); for (const L of r.bus || []) for (const B of L.halte) bxAdd(bx, B, r.r);   // 32-NAH2
  fit(bx, 0.6); }
// 32-NAH2: „Busnetz zeigen“ auf der Haltestellen-Karte – alle Halte der Linie(n) mit vollen Nähe-Ringen, Strecke, „Abgedeckt: X von Y Häusern“, bis „Weiter“
let NET = null;
if (typeof addEventListener !== 'undefined') addEventListener('resize', () => setTimeout(() => { if (BTN && BTN.isConnected) platz(BTN); if (NET && NET.el) platz(NET.el); }, 120));   // 32-NAH2: Drehen → neu einpassen
function netZu(zurKarte) { const n = NET; NET = null; if (n && n.el) n.el.remove(); if (RING && RING.net) RING = null; if (zurKarte && n && n.b && root.ui && !ui.open && S() && S().b.includes(n.b)) try { ui.binfo(n.b); } catch (e) { /* egal */ } }
function netz(b) { const BL = root.BUSLINIEN; if (!b || !BL || !BL.linienAm || !BL.rt) return false; try { BL.sync && BL.sync(); } catch (e) { /* egal */ }
  const Ls = BL.linienAm(b).map(L => ({ L, H: (BL.rt(L.id) || {}).halte || [] })).filter(x => x.H.length >= 2); if (!Ls.length) return false;
  const Z = Math.round(10 * NAHF), bus = Ls.map(x => ({ col: BUSF[(x.L.farbe || 0) % BUSF.length], von: null, halte: x.H.map(box4), use: -1 })), alle = [].concat(...Ls.map(x => x.H));
  const hs = S().b.filter(h => !h.closed && (DB(h).cap || 0) > 0 && DB(h).cat === 'living'), ab = hs.filter(h => alle.some(st => gapB(h, st) <= Z)).length;
  try { root.ui && ui.close(); } catch (e) { /* egal */ } BACK = null; knopf(false);
  ring({ net: 1, r: Z, bus, sel: box4(b) }); const bx = [1e9, 1e9, -1e9, -1e9]; for (const B of alle) bxAdd(bx, box4(B), Z); fit(bx, innerHeight <= 480 ? 0.5 : 0.58);
  const el = document.createElement('div'); el.id = 'fr-netz'; const T = en() ? { a: 'Covered: {x} of {y} homes', w: 'Continue', l: 'Line {n}' } : { a: 'Abgedeckt: {x} von {y} Häusern', w: 'Weiter', l: 'Linie {n}' };
  el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);' + unten() + ';z-index:30;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:6px 8px 6px 12px;background:#fbf4df;border:2px solid #5a3414;box-shadow:0 2px 0 rgba(0,0,0,.35);color:#3a2410;font-size:calc(15px * var(--fzg, 1));line-height:1.15';   /* 32-SCHRIFT2 */
  const sw = Ls.map(x => '<i style="display:inline-block;width:12px;height:12px;margin:0 4px -1px 0;background:' + BUSF[(x.L.farbe || 0) % BUSF.length] + ';border:2px solid #1e140a"></i>' + fill(T.l, { n: x.L.id })).join(' &nbsp;');
  el.innerHTML = '<span style="min-width:0"><b style="display:block">' + fill(T.a, { x: ab, y: hs.length }) + '</b><small style="opacity:.8">' + sw + '</small></span><button class="pri" type="button" style="min-height:44px;flex:none;padding:4px 16px;font-size:calc(16px * var(--fzg, 1))">' + T.w + '</button>';   /* 32-SCHRIFT2 */
  el.querySelector('button').onclick = ev => { ev.stopPropagation(); try { root.SND && SND.play('klick'); } catch (e) { /* egal */ } netZu(true); };
  document.body.appendChild(el); platz(el); NET = { b, el, ab, n: hs.length }; return true; }
{ const inst = () => { const bi0 = root.G && G.buildingInfo; if (!bi0 || bi0._nah2) return; const f = function (b) { const o = bi0.apply(this, arguments);   // 32-NAH2: Knopf „Busnetz zeigen“ auf der Haltestellen-Karte
    try { const BL = root.BUSLINIEN; if (o && b && (b.t === 'stadtbus' || b.t === 'bushalt') && BL && BL.linienAm && BL.linienAm(b).some(L => ((BL.rt(L.id) || {}).halte || []).length >= 2)) { o.actions = o.actions || []; if (!o.actions.some(a => a.id === 'busnetz')) o.actions.splice(Math.min(1, o.actions.length), 0, { id: 'busnetz', label: en() ? 'Show bus network' : 'Busnetz zeigen', fn: () => setTimeout(() => netz(b), 0) }); } } catch (e) { /* egal */ } return o; };
    for (const k of Object.keys(bi0)) f[k] = bi0[k]; f._nah2 = 1; try { G.buildingInfo = f; } catch (e) { /* egal */ } };
  if (typeof addEventListener !== 'undefined') { addEventListener('load', () => setTimeout(inst, 0)); setTimeout(inst, 1500); } }
root.ZETTEL = { icon, ring, zeigen, nahOk, nahPaar, wegNah, /* 32-NAH3 */ busLinien, netz, NAHF, get netzAn() { return !!NET; }, /* 32-NAH2 */ draw, tx, rows, stoerSet, jobPasst, wunschTyp, rel2, betriebB, jobTage, _nah: nah, get ringAn() { return !!RING; }, get _ring() { return RING; } };
})(typeof window !== 'undefined' ? window : globalThis);
