// eigenes-leben.js – Paket „Eigenes Leben“ / “A Life of Their Own” (30-LEBEN), Bausteine A „Mein Ding“, B „Meine Leute“, C „Was mich freut“, D „Stille Tage“.
// Konzept: konzept/Brainstorm Menschlichkeit.md Abschnitt 4 + Entscheidungen. Arbeitet nur über Schnittstellen:
//  - aktivitaet.js fragt ELEBEN.hobbyF (festes Haupt-/Neben-Hobby) und ELEBEN.stamm (eigener Stamm-Ort) – Haken 29-LEBEN dort,
//  - Runden starten über AKT.gruppe (Anführer + Mitglieder role 'c'), Requisiten in eigenes-leben-art.js,
//  - PEOPLE.tick wird umhüllt (nur Tagesplan + Termine + höchstens 2 „Suchende“ je Tag → billig),
//  - G.person wird umhüllt (Akte-Zeilen d.elDing / d.elLeute / d.elFreut, Anzeige über Haken in ui.js).
// Spielstand: p.el (klein) und S.el (Runden). Alte Spielstände: alles still aus dem Personen-Seed nachgetragen, nichts auszugleichen.
(() => {
'use strict';
if (!window.SIM || !window.PEOPLE || !window.AKT || !window.G || !AKT.gruppe) return;
const PE = window.PEOPLE, A = window.AKT, L = A.LIST;
const S = () => SIM.S, hour = () => S().time * 24, day = () => S().day, now = () => S().tick, en = () => window.LANG === 'en';
const R = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, T = 16;
const byId = id => SIM.personById(id);
const tx = (de, e) => en() ? e : de;
const wdN = wd => { try { return window.t('s_wd' + wd); } catch (e) { return ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][wd]; } };
const hTxt = h => { const H = Math.floor(h), M = Math.round((h - H) * 12) * 5 % 60; return en() ? (H > 12 ? H - 12 : H) + (M ? ':' + String(M).padStart(2, '0') : '') + (H >= 12 ? ' pm' : ' am') : H + (M ? ':' + String(M).padStart(2, '0') : '') + ' Uhr'; };
// fester Zufall je Person (Seed): gleiche Person → gleiche Werte, auch in alten Spielständen
function hs(a, b) { let h = (2166136261 ^ (a | 0)) >>> 0; h = Math.imul(h ^ (b | 0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; h = Math.imul(h ^ 0x9e37, 2246822507); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const seedOf = p => { if (p._els != null) return p._els; let h = p.id * 7919; const s = (p.first || '') + (p.last || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; Object.defineProperty(p, '_els', { value: h, enumerable: false, writable: true }); return h; };
const U = (p, k) => hs(seedOf(p), k);
function wpick(list, u) { let tot = 0; for (const e of list) tot += e[1]; let r = u * tot; for (const e of list) { r -= e[1]; if (r <= 0) return e[0]; } return list.length ? list[list.length - 1][0] : null; }

// ---------- Regie-Deckel: höchstens 2 Zeichen gleichzeitig im Bild, je Person 1 am Tag ----------
const SIGNS = [];
function sign(p, kind) {
  if (!p || !p.el) return false; const t0 = performance.now(); while (SIGNS.length && t0 - SIGNS[0] > 14000) SIGNS.shift();
  if (SIGNS.length >= 2 || p.el.zd === day()) return false; p.el.zd = day(); SIGNS.push(t0); try { SIM.bubble(p, kind); } catch (e) { /* egal */ } return true;
}

// ---------- A · Mein Ding: zwei feste Hobbys ----------
const NOHOB = { schirm: 1, laterne: 1, picknick: 1, grill: 1 };   // nur Wetter/Paar/Familie – kein „Hobby“
const POOL = Object.keys(L).filter(id => !L[id].runde && !L[id].snow && !L[id].hafen && !L[id].pair && !NOHOB[id] && !(L[id].rain === 'only'));
function hobScore(p, id) {
  const a = L[id]; let w = A.ageW(p, id); if (!w) return 0; w *= a.base || 1;
  for (const k of (p.interests || []).concat(p.traits || [])) if (a.like && a.like[k]) w *= 1 + a.like[k] * 0.45;
  if (a.arch && a.arch[p.arch]) w *= a.arch[p.arch]; if (a.male && p.sex === 'm') w *= a.male; if (a.female && p.sex === 'f') w *= a.female;
  return w;
}
function ensure(p) {
  let e = p.el; if (!e || typeof e !== 'object') e = p.el = { v: 1 };
  const h = e.h || (e.h = []);
  if (!h[0] || !L[h[0]] || !A.ageW(p, h[0])) {   // neu oder herausgewachsen (Kind → Jugendlicher): neu aus dem Seed, Alter zählt mit
    const c = POOL.map(id => [id, hobScore(p, id)]).filter(x => x[1] > 0 && x[0] !== h[1]); h[0] = wpick(c, U(p, 11 + (p.age >> 2))) || 'spazieren'; e.seit = 0; }
  if (!h[1] || !L[h[1]] || !A.ageW(p, h[1]) || h[1] === h[0]) {
    const c = POOL.map(id => [id, hobScore(p, id)]).filter(x => x[1] > 0 && x[0] !== h[0]); h[1] = wpick(c, U(p, 23 + (p.age >> 2))) || null; if (e.von && !e.vonH) e.von = 0; }
  if (!e.fr) { e.fr = freudenOf(p); e.lied = (U(p, 61) * LIEDER.length) | 0; e.rit = ritOf(p); }
  return e;
}
function hobbyF(p, id) {
  const e = p.el && p.el.h ? p.el : ensure(p); if (L[id] && L[id].runde) return 1;
  if (e.grau === day()) return id === e.h[0] ? 1.2 : 0.4;   // D: grauer Tag – kaum Lust auf etwas
  return id === e.h[0] ? 3.2 : id === e.h[1] ? 1.7 : 0.3;
}
// eigener Stamm-Ort: aus den 2–3 nächsten passenden Plätzen (vom Zuhause aus) einmal gewählt
const STT = { park: ['park'], spiel: ['spielplatz'] };
function stamm(p, kind) {
  const ty = STT[kind]; if (!ty) return null; const e = p.el || ensure(p), st = e.st || (e.st = {});
  const v = st[kind];
  if (typeof v === 'string' && v[0] === 'f') { const id = +v.slice(1), F = window.FLAECHE, f = F && F.get && F.get(id); if (f && f.typ === 'park' && f.n >= 4) { const sp = SIM.flSpot(id); if (sp) return sp; } }   // Park-Fläche
  else { const b = v ? SIM.bOf(v) : null; if (b && !b.closed && SIM.isOpen(b) && ty.includes(b.t)) return b; }
  const hb = p.home ? SIM.bOf(p.home) : null, q = hb ? SIM.doorOf(hb) : PE.posTile(p); if (!q) return null;
  const c = []; for (const o of S().b) { if (!ty.includes(o.t) || o.closed || !SIM.isOpen(o)) continue; const d = SIM.doorOf(o), dd = Math.abs(d[0] - q[0]) + Math.abs(d[1] - q[1]); if (dd < 34) c.push(['b', o, dd]); }
  if (kind === 'park' && window.FLAECHE && FLAECHE.liste) for (const id of FLAECHE.liste('park')) { const f = FLAECHE.get(id); if (!f || f.n < 4) continue; const m = (FLAECHE.mittelpunkt && FLAECHE.mittelpunkt(id)) || [f.cx, f.cy]; if (!m) continue; const dd = Math.abs(m[0] - q[0]) + Math.abs(m[1] - q[1]); if (dd < 34) c.push(['f', id, dd]); }
  if (!c.length) return null; c.sort((x, y) => x[2] - y[2]); const n = c.length >= 3 && c[2][2] - c[0][2] < 14 ? 3 : Math.min(2, c.length);
  const ch = c[(U(p, 31 + kind.length) * n) | 0];
  if (ch[0] === 'f') { st[kind] = 'f' + ch[1]; return SIM.flSpot(ch[1]); }
  st[kind] = ch[1].id; return ch[1];
}

// ---------- B · Meine Leute: Runden mit festen Treffen ----------
const RT = {   // 5 neue Runden (aktivitaet.js 29-LEBEN) + gemeinsames Hobby
  lampe: { n: [3, 4], vw: 2, dur: 9, line: 1, wald: 1, hh: [[19, 21]], tag: 'abenteuerlustig' },
  band: { n: [3, 4], vw: 4, dur: 12, host: 'garage', props: ['trommel', 'keyboard', 'egit'], hh: [[16, 19.5]], like: 'musik' },
  radtour: { n: [2, 4], vw: 0.3, dur: 10, line: 1, hh: [[10, 17]], like: 'sport' },
  brett: { n: [3, 4], vw: 3.5, dur: 14, host: 'wohn', props: [null, null, null], hh: [[17.5, 20]], like: 'lesen' },
  kassette: { n: [2, 2], vw: 0.3, dur: 5, laden: 1, hh: [[15, 18.5]], like: 'musik' },
};
const GARAGE = { huette: 1, bungalow: 1, reihenhaus: 1, hof: 1, villa: 1 }, KLEIN = { wohnwagen: 1, studentenheim: 1, seniorenheim: 1, motel: 1 };
const LADEN = ['records', 'videothek', 'kiosk', 'comics'];
const E = () => { const s = S(); if (!s.el || typeof s.el !== 'object') s.el = { v: 1, r: [], n: 1, d: -1 }; if (!Array.isArray(s.el.r)) s.el.r = []; return s.el; };
const homeB = p => p && p.home ? SIM.bOf(p.home) : null;
const canHost = (p, typ) => { const h = homeB(p); if (!h) return false; const c = RT[typ] && RT[typ].host; return c === 'garage' ? !!GARAGE[h.t] : c === 'wohn' ? !KLEIN[h.t] : true; };
const weit = (a, b) => { const x = homeB(a), y = homeB(b); if (!x || !y) return 99; const d = SIM.doorOf(x), e = SIM.doorOf(y); return Math.abs(d[0] - e[0]) + Math.abs(d[1] - e[1]); };
const rundenOf = pid => E().r.filter(r => r.m.includes(pid));
const relM = (a, b) => Math.min((a.rel && a.rel[b.id]) || 0, (b.rel && b.rel[a.id]) || 0);
const ageOk = (a, b) => { const lo = Math.min(a.age, b.age), d = Math.abs(a.age - b.age); return lo < 13 ? d <= 2 : lo < 20 ? d <= 3 : lo < 30 ? d <= 8 : d <= 18; };
// Wald: begehbare Stelle mit vielen Nadelbäumen ringsum (einmal je Tag/Gelände berechnet). Ohne Wald keine Taschenlampen-Runde.
let waldK = '', waldV = null;
function wald() {
  const k = day() + ':' + (SIM.terVer || 0) + ':' + S().b.length; if (k === waldK) return waldV; waldK = k; waldV = null;
  const O = SIM.objs || [], MW = SIM.MW || 60, occ = new Set(), pine = new Map();
  for (const o of O) { occ.add(o.x + ',' + o.y); if (o.kind === 'pine' || o.kind === 'dead') pine.set(o.x + ',' + o.y, 1); }
  if (pine.size < 8) return null; const bs = SIM.busStop && SIM.busStop(), c0 = bs ? SIM.doorOf(bs) : [MW >> 1, 20]; let best = null, bd = 1e9;
  const seen = new Set();
  for (const key of pine.keys()) { const [px, py] = key.split(',').map(Number);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = px + dx, y = py + dy, kk = x + ',' + y; if (seen.has(kk)) continue; seen.add(kk);
      if (occ.has(kk) || (SIM.unlocked && !SIM.unlocked(x, y))) continue; const t = SIM.ter(x, y); if (t !== 0) continue;   // nur Waldboden/Gras, keine Straße
      let n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (pine.has((x + u) + ',' + (y + v))) n++; if (n < 6) continue;
      const d = Math.abs(x - c0[0]) + Math.abs(y - c0[1]) - n * 2; if (d < bd && SIM.findPath(c0[0], c0[1], x, y)) { bd = d; best = { see: 1, x, y, t: 'wald' }; } } }
  return waldV = best;
}
const laden = near => { let best = null, bd = 1e9; const q = near ? SIM.doorOf(near) : null; for (const b of S().b) { if (!LADEN.includes(b.t) || b.closed || !SIM.isOpen(b)) continue; const d = q ? SIM.doorOf(b) : null, dd = q ? Math.abs(d[0] - q[0]) + Math.abs(d[1] - q[1]) : 0; if (dd < bd) { bd = dd; best = b; } } return best; };
function typOk(typ, ms) {
  const rt = RT[typ];
  if (rt) { if (ms.length < rt.n[0] || ms.length > rt.n[1]) return false; if (ms.some(m => !A.ageW(m, typ))) return false;
    if (rt.wald && !wald()) return false; if (rt.laden && !laden(null)) return false; if (rt.host && !ms.some(m => canHost(m, typ))) return false; return true; }
  return !!L[typ] && ms.every(m => A.ageW(m, typ) > 0);   // gemeinsames Hobby
}
// Runde bilden (Tageswürfel): Freunde mit echter Zuneigung, ähnliches Alter, höchstens 2 Treffen je Person und Woche
function bilden(p, budget) {
  if (!p.home || p.age < 9 || p.st === 'away' && p.act && p.act.type === 'bus' && false) return null;
  if (rundenOf(p.id).length >= 2) return null;
  const fr = []; for (const k in p.rel) { if (p.rel[k] <= 60) continue; const o = byId(+k); if (!o || !o.home || o.age < 9 || !ageOk(p, o) || relM(p, o) <= 50 || rundenOf(o.id).length >= 2 || weit(p, o) > 26) continue; fr.push(o); }
  if (!fr.length) return null; fr.sort((a, b) => (p.rel[b.id] || 0) - (p.rel[a.id] || 0));
  const ms = [p]; for (const o of fr) { if (ms.length >= 4) break; if (ms.every(m => m === p || (relM(m, o) > -10 && ageOk(m, o)))) ms.push(o); }   // Freundesrunde: alle mögen p, untereinander keine Feinde
  const opts = [];
  for (const typ in RT) { for (let n = ms.length; n >= 2; n--) { const sub = ms.slice(0, n); if (!typOk(typ, sub)) continue; let w = 1; const lk = RT[typ].like, tg = RT[typ].tag;
      for (const m of sub) { if (lk && (m.interests || []).includes(lk)) w += 0.8; if (tg && (m.traits || []).includes(tg)) w += 0.6; }
      if (typ === 'lampe' && E().r.some(r => r.typ === 'lampe')) w *= 0.25; w *= RT[typ].vw || 1; w /= 1 + E().r.filter(r => r.typ === typ).length / 4; w *= (n / ms.length) * (n / ms.length); opts.push([[typ, sub], w * (n >= 3 ? 1.6 : 0.6)]); break; } }   // 30-LEBEN: 3–4er-Runden bevorzugt
  { const h = ensure(p).h[0], sub = ms.filter(m => ensure(m).h[0] === h || m.el.h[1] === h); if (sub.length >= 2 && typOk(h, sub.slice(0, 3)) && L[h].mode !== 'boat' && L[h].mode !== 'swim') opts.push([[h, sub.slice(0, 3)], 2.2]); }
  for (const o of opts) { const ids = o[0][1].map(m => m.id).sort().join(); if (E().r.some(r => r.m.slice().sort().join() === ids)) o[1] *= 0.15; }   // dieselben Leute lieber nicht zweimal
  if (!opts.length) return null; const ch = wpick(opts, R()), typ = ch[0], sub = ch[1];
  if (sub.length === 2 && R() < 0.35) return null;   // 30-LEBEN: Zweier-Runden etwas seltener
  // fester Tag/Uhrzeit: Kinder/Jugendliche nach der Schule oder am Wochenende, Erwachsene abends oder am Wochenende
  const used = new Set(); for (const m of sub) for (const r of rundenOf(m.id)) used.add(r.wd);
  const kid = sub.every(m => m.age < 20), wds = [0, 1, 2, 3, 4, 5, 6].filter(w => !used.has(w)); if (!wds.length) return null;
  const wd = wds[(R() * wds.length) | 0], we = wd >= 5, hw = (RT[typ] && RT[typ].hh) || L[typ].h;
  let h = null; for (let i = 0; i < 12 && h == null; i++) { const w = hw[(R() * hw.length) | 0], a0 = w[0], b0 = w[1] < w[0] ? w[1] + 24 : w[1], x = Math.round((a0 + R() * Math.max(0, b0 - a0 - 1.2)) * 2) / 2 % 24;
    const ok = kid ? (we ? x >= 10 && x <= 18 : x >= 15 && x <= 18.5) || typ === 'lampe' : (we ? x >= 9.5 && x <= 18 : x >= 17.5 && x <= 20.5); if (ok && A.hourOk(typ, x) && A.hourOk(typ, x + 1)) h = x; }
  if (h == null) return null;
  const hosts = RT[typ] && RT[typ].host ? sub.filter(m => canHost(m, typ)) : sub;
  const s = E(), r = { id: s.n++, typ, m: sub.map(m => m.id), wd, h, host: hosts[0].id, last: day(), fehlt: 0, frei: 0, n: 0, seit: day() };
  s.r.push(r); return r;
}
// Mitglied fehlt für immer (weggezogen): Platz bleibt frei, bis jemand Neues dazukommt
function pflegen() {
  const s = E();
  if (window.NETZ) s.r = s.r.filter(r => r.typ !== 'cl' || NETZ.pflegeCl(r));   /* LW3-5: Cliquen (netz.js) */
  for (const r of s.r) { if (r.typ === 'cl') continue; const alive = r.m.filter(id => { const q = byId(id); return q && q.home; }); if (alive.length < r.m.length) { r.frei = (r.frei || 0) + r.m.length - alive.length; r.m = alive; }
    if (r.host && !r.m.includes(r.host)) { const h = r.m.map(byId).filter(q => q && canHost(q, r.typ)); r.host = h.length ? h[0].id : 0; } }
  s.r = s.r.filter(r => r.typ === 'cl' ? !!window.NETZ : r.m.length >= 2 && (!RT[r.typ] || !RT[r.typ].host || r.host) && L[r.typ]);   /* LW3-5 */
  for (const r of s.r) { if (r.typ === 'cl' || !r.frei) continue; const max = RT[r.typ] ? RT[r.typ].n[1] : 3; if (r.m.length >= max) { r.frei = 0; continue; }
    const ms = r.m.map(byId).filter(Boolean); let neu = null;
    for (const m of ms) { for (const k in m.rel) { if (m.rel[k] <= 60 || r.m.includes(+k)) continue; const o = byId(+k); if (o && o.home && rundenOf(o.id).length < 2 && ms.every(x => ageOk(x, o)) && A.ageW(o, r.typ) > 0 && !rundenOf(o.id).some(q => q.wd === r.wd)) { neu = o; break; } } if (neu) break; }
    if (neu && R() < 0.35) { for (const m of ms) { PE.relAdd(neu, m, 10); PE.relAdd(m, neu, 10); } /* LW3-5: Freund eines Freundes startet bei +10 */ r.m.push(neu.id); r.frei = 0; r.neu = neu.id; r.neuD = day(); } }
}
// Treffen: Abholen an der Haustür des Gastgebers, dann gemeinsam los
const RUN = new Map();   // rid → { ph, t0, ps, host } (nicht im Spielstand)
const frei = q => q && q.st !== 'away' && !(q.verletzt > 0) && A.frei(q) && !(q.el && q.el.grau === day());
function placeOf(r, host) {
  const rt = RT[r.typ], hb = homeB(host);
  if (r.typ === 'lampe') { const w = wald(); return w ? { kind: 'wald', target: w } : null; }
  if (r.typ === 'band' || r.typ === 'brett') return hb ? { kind: 'heim', target: hb, aussen: 1 } : null;
  if (r.typ === 'kassette') { const b = laden(hb); return b ? { kind: 'laden', target: b, aussen: 1 } : null; }
  if (r.typ === 'radtour') return hb ? { kind: 'strasse', target: hb, aussen: 1 } : null;   // Gänsemarsch durchs Viertel (am See würden alle einzeln fahren)
  for (const k of L[r.typ].at) { if (k === 'wasser' || k === 'eis') continue; const pl = A.placeFor(host, k); if (pl && pl.target) return Object.assign({ kind: k }, pl); }
  return null;
}
function treffen(r) {
  if (r.typ === 'cl') { if (window.NETZ) NETZ.treffen(r); return; }   /* LW3-5: Clique trifft sich am Stamm-Ort */
  const run = RUN.get(r.id), t = now(), wd = day() % 7;
  if (!run) {
    if (r.wd !== wd || r.last === day()) return; const h = hour(); if (h < r.h - 1.5 || h > r.h + 1) return;   // Gäste brechen früher auf (Fußweg)
    if (r.typ === 'lampe') for (const x of RUN.values()) if (x.typ === 'lampe') return;   // höchstens 1 Taschenlampen-Runde gleichzeitig
    r.last = day(); const ms = r.m.map(byId).filter(Boolean), hb0 = homeB(byId(r.host)), d0 = hb0 ? SIM.doorOf(hb0) : null;
    const nah = q => { if (!d0) return true; const c = PE.posTile(q); return c && Math.abs(c[0] - d0[0]) + Math.abs(c[1] - d0[1]) <= 22; };   // wer gerade weit weg ist, schafft es nicht
    const da = ms.filter(q => frei(q) && nah(q)), weg = ms.filter(q => !da.includes(q));
    r.fehlt = weg.length === 1 ? weg[0].id : 0;   // „einer fehlt in der Runde“ (Akte); mehr als einer → fällt aus
    if (da.length < 2 || weg.length > 1) { r.aus = day(); return; }
    const daheim = q => q.home && q.loc === q.home && q.st !== 'walk', need = RT[r.typ] && RT[r.typ].host;   // abgeholt wird, wer gerade zu Hause ist (sonst wartet man ewig an der Tür)
    let host = byId(r.host); if (!host || !da.includes(host) || !daheim(host)) host = da.find(q => daheim(q) && canHost(q, r.typ)) || (da.includes(host) ? host : null) || da.find(q => canHost(q, r.typ)) || (need ? null : da[0]); if (!host) { r.aus = day(); return; }
    const hb = homeB(host); if (!hb) { r.aus = day(); return; }
    if (r.typ === 'brett' && R() < 0.6) { const hs2 = r.m.map(byId).filter(q => q && canHost(q, 'brett')); if (hs2.length > 1) { const i = hs2.indexOf(byId(r.host)); r.host = hs2[(i + 1) % hs2.length].id; } }   // wechselt das Haus
    const ps = [host].concat(da.filter(q => q !== host));
    PE.go(host, hb, { type: 'freizeit', sub: null, dur: 18, elr: r.id });   // Gastgeber wartet drinnen …
    for (const q of ps.slice(1)) PE.go(q, hb, { type: 'freizeit', sub: null, dur: 18, aussen: 1, elr: r.id });   // … die anderen holen ab: zur Haustür
    RUN.set(r.id, { ph: 'sammeln', t0: t, ps: ps.map(q => q.id), host: host.id, typ: r.typ, an: 0 }); return;
  }
  const ps = run.ps.map(byId).filter(q => q && q.act && (q.act.elr === r.id || (q.act.type === 'weg' && q.act.then && q.act.then.elr === r.id)));
  if (run.ph === 'sammeln') {
    const host = byId(run.host), hb = homeB(host); if (!host || !hb || ps.length < 2 || !ps.includes(host)) { RUN.delete(r.id); return; }
    const gs = ps.filter(q => q !== host), an = gs.filter(q => q.st === 'out' && q.loc === hb.id && q.act.elr === r.id);
    if (an.length && !run.an) { run.an = t; if (host.act && host.act.elr === r.id && host.st === 'in') PE.go(host, hb, { type: 'freizeit', sub: null, dur: 12, aussen: 1, elr: r.id }); }   // es klingelt: Gastgeber kommt heraus
    const fertig = an.length === gs.length || (run.an && t - run.an >= 3) || t - run.t0 > 16;
    if (!fertig) return;
    if (host.st === 'in' && an.length) PE.go(host, hb, { type: 'freizeit', sub: null, dur: 12, aussen: 1, elr: r.id });
    const da = [host].concat(an);
    if (da.length < 2) { for (const q of ps) if (q.act) { if (q.act.type === 'weg' && q.act.then) q.act.then.until = t; q.act.until = t; } RUN.delete(r.id); r.aus = day(); return; }
    for (const q of ps) if (!da.includes(q) && q.act) { if (q.act.type === 'weg' && q.act.then) q.act.then.until = t; q.act.until = t; }   // zu spät: bleibt diesmal weg
    const pl = placeOf(r, host), rt = RT[r.typ] || {}; if (!pl) { RUN.delete(r.id); return; }
    const grp = [host].concat(da.filter(q => q !== host)).slice(0, 4);
    const ok = A.gruppe(grp, r.typ, pl, { dur: rt.dur || 9, rid: r.id, wald: !!rt.wald, line: !!rt.line, props: rt.props ? rt.props.slice(0, grp.length - 1) : undefined, solo: !RT[r.typ] && L[r.typ].mode === 'stand' && L[r.typ].prop && !L[r.typ].pair });
    RUN.delete(r.id); if (!ok) return; r.n = (r.n || 0) + 1; r.wo = day();
    for (const a of grp) { const e = ensure(a), m = e.mit || (e.mit = {}); for (const b of grp) if (b !== a) m[b.id] = Math.min(9, (m[b.id] || 0) + 1);
      const ks = Object.keys(m); if (ks.length > 6) delete m[ks.sort((x, y) => m[x] - m[y])[0]]; }
    if (R() < 0.5) sign(grp[(R() * grp.length) | 0], r.typ === 'band' ? 'nett' : 'lachen');
  }
}
// Hobby steckt an: wer oft mit einem Freund unterwegs ist, übernimmt dessen Hobby als Neben-Hobby
function anstecken(p) {
  const e = ensure(p); if (!e.mit || e.vonH) return;
  for (const k in e.mit) { if (e.mit[k] < 3) continue; const o = byId(+k); if (!o) continue; const oh = ensure(o).h[0]; if (!oh || oh === e.h[0] || oh === e.h[1] || !A.ageW(p, oh) || !POOL.includes(oh)) continue;
    const fam = o.last === p.last && o.home === p.home, q = (p.age < 18 ? 0.22 : 0.08) * (fam ? 1.6 : 1); if (R() > q) continue;
    e.h[1] = oh; e.von = o.id; e.vonH = oh; e.vonD = day(); return; }
}

// ---------- B · Zufallsbegegnungen: unterwegs, beim Einkaufen, an der Haltestelle (aus Sim-Zuständen, jede Stadt anders) ----------
let SUCH = [];   // höchstens 2 Suchende je Tag (Tageswürfel)
const nFr = p => { let n = 0; for (const k in p.rel) if (p.rel[k] > 30) n++; return n; };
const single = p => p.age >= 18 && (p.fam && window.FAM ? !p.fam.pa : p.single !== false) && !p.crush;
const ORTE = { gemischt: 'einkauf', supermarkt: 'einkauf', baeckerei: 'einkauf', kiosk: 'einkauf', metzgerei: 'einkauf', florist: 'einkauf', pharmacy: 'einkauf', records: 'einkauf', videothek: 'einkauf', comics: 'einkauf', waschsalon: 'einkauf', bushalt: 'halt', stadtbus: 'halt' };
function passt(a, b) {
  if (!b || b === a || b.queue || b.talkT > 0 || (a.rel[b.id] || 0) > 15 || (b.rel[a.id] || 0) > 15 || b.last === a.last) return false;
  const kid = Math.min(a.age, b.age); if (kid < 13 ? Math.abs(a.age - b.age) > 2 : kid < 18 ? Math.abs(a.age - b.age) > 3 : (a.age < 18) !== (b.age < 18)) return false;
  return true;
}
function begegnen() {
  if (!SUCH.length || now() % 2) return;
  for (const id of SUCH.slice()) {
    const a = byId(id); if (!a || a.talkT > 0 || a.queue) continue; let wo = null, cand = [];
    if (a.st === 'in' && a.loc) { const b = SIM.bOf(a.loc); wo = b && ORTE[b.t]; if (wo) cand = (b.inside || []).map(byId).filter(o => o && o.st === 'in' && passt(a, o)); }
    else if (a.st === 'walk' || a.st === 'out') { const lb = a.loc ? SIM.bOf(a.loc) : null; wo = lb && ORTE[lb.t] === 'halt' ? 'halt' : a.st === 'walk' ? 'weg' : null;
      if (wo) for (const o of S().people) if ((o.st === 'walk' || o.st === 'out') && Math.abs(o.x - a.x) + Math.abs(o.y - a.y) < 22 && passt(a, o)) cand.push(o); }
    if (!wo || !cand.length) continue;
    cand.sort((x, y) => (SUCH.includes(y.id) ? 2 : 0) + (single(a) && single(y) ? 1 : 0) - (SUCH.includes(x.id) ? 2 : 0) - (single(a) && single(x) ? 1 : 0));
    const b = cand[0]; treffenZufall(a, b, wo); SUCH = SUCH.filter(x => x !== a.id && x !== b.id);
  }
}
function treffenZufall(a, b, wo) {
  PE.relAdd(a, b, 22); PE.relAdd(b, a, 22);
  for (const [p, o] of [[a, b], [b, a]]) { const e = ensure(p), kb = e.kb || (e.kb = []); kb.push({ w: o.id, o: wo, d: day() }); if (kb.length > 3) kb.shift(); }
  const out = q => (q.st === 'walk' || q.st === 'out') && !q.loc;
  if (out(a) && out(b)) { a.talkT = b.talkT = 3.4; a.talkW = b.id; b.talkW = a.id; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 9) { b.x = a.x + dx / d * 10; b.y = a.y + dy / d * 10; } }
  try { PE.talk(a, b, wo === 'weg' ? null : SIM.bOf(a.loc)); } catch (e) { /* egal */ }   // Gespräch nach den normalen Regeln – Romanze nur ab 18 (ALTER in people.js)
  sign(a, a.crush === b.id || b.crush === a.id ? 'herz' : 'nett');
}

// ---------- C · Was mich freut / D · Stille Tage ----------
const FREUDEN = [
  ['der erste Kaffee am Morgen', 'the first coffee of the morning'], ['Regen auf dem Dach', 'rain on the roof'], ['frisches Brot vom Bäcker', 'fresh bread from the bakery'],
  ['wenn der Bus pünktlich kommt', 'when the bus is on time'], ['Nebel über dem See', 'mist over the lake'], ['eine neue Kassette', 'a brand-new tape'],
  ['Sonnenuntergang hinter den Bergen', 'sunset behind the hills'], ['Katzen auf der Fensterbank', 'cats on the windowsill'], ['ein Brief in der Post', 'a letter in the post'],
  ['der Geruch nach frisch gemähtem Gras', 'the smell of cut grass'], ['ein Kreuzworträtsel ohne Lücke', 'a finished crossword'], ['Kirschen aus Nachbars Garten', 'cherries from next door'],
  ['der Sonntagsbraten', 'Sunday roast'], ['Glühwürmchen im Juni', 'fireflies in June'], ['laute Musik im Auto', 'loud music in the car'], ['das Knistern im Ofen', 'a crackling stove'],
  ['wenn jemand den Namen behält', 'when someone remembers their name'], ['Schnee am Morgen', 'snow in the morning'], ['ein Highscore am Automaten', 'a high score at the arcade'], ['Erdbeeren mit Sahne', 'strawberries and cream'],
  ['die erste warme Nacht', 'the first warm night'], ['Lachen aus der Küche', 'laughter from the kitchen'], ['ein frisch bezogenes Bett', 'freshly made bed'], ['Pfannkuchen am Samstag', 'pancakes on Saturday'],
];
const LIEDER = [['Neon Rain', 'The Fogtones'], ['Hold the Line Tonight', 'Valley Static'], ['Midnight Diner', 'Rosa & the Radials'], ['Paper Hearts', 'Kenny Marlow'], ['Running on Cassette', 'Synth Harbour'],
  ['Lake Lights', 'The Driftwoods'], ['Don’t Stop the Weekend', 'Hot Chrome'], ['Satellite Summer', 'Nora Vale'], ['Foggy Mountain Waltz', 'The Pine Brothers'], ['Electric Postcard', 'Moonlit Avenue']];
const RITUALE = [['trinkt nach Feierabend Kakao auf der Bank vor dem Haus', 'has cocoa on the bench out front after work'], ['dreht abends eine Runde um den Block', 'walks once round the block every evening'],
  ['gießt um sechs die Blumen', 'waters the flowers at six'], ['legt nach dem Essen eine Platte auf', 'puts a record on after dinner'], ['liest vor dem Schlafen die Gazette', 'reads the Gazette before bed'],
  ['schaut jeden Abend nach dem Wetter', 'checks the sky every evening'], ['ruft sonntags die Familie an', 'phones the family on Sundays']];
function freudenOf(p) { const out = []; let k = 41; while (out.length < 3 && k < 80) { const i = (U(p, k++) * FREUDEN.length) | 0; if (!out.includes(i)) out.push(i); } return out; }
const ritOf = p => p.age >= 16 ? (U(p, 71) * RITUALE.length) | 0 : -1;
// Tageswürfel: 1–2 helle Tage, 0–1 grauer Tag (nie reparierbar, klingt von selbst ab). Trauer nach Wegzug eines engen Freundes, ein Nachbar tröstet (nur Verhalten).
function hellGrau() {
  const P = S().people; if (P.length < 6) return;
  for (let i = 0; i < 2; i++) { const p = P[(R() * P.length) | 0]; if (!p || p.el && p.el.grau === day()) continue; const e = ensure(p); if (R() < 0.7) { e.hell = day(); p.mood = clamp(p.mood + 1.5, -10, 10); } }
  if (R() < 0.6) { const p = P[(R() * P.length) | 0]; if (p && p.age >= 14 && !(p.el && p.el.hell === day())) { const e = ensure(p); e.grau = day(); e.grauN = (e.grauN || 0) + 1; p.mood = clamp(p.mood - 1.2, -10, 10); } }
}
function abschied(list) {   // D: wer einen engen Freund verliert, ist ein paar Tage still; ein Nachbar schaut vorbei
  for (const g of list || []) for (const p of S().people) { if (!p.rel || (p.rel[g.id] || 0) <= 60) continue; if (p.age < 13 && !(g.age < 18)) continue;   // Kinder trauern nur um weggezogene Freunde
    const e = ensure(p); e.trauer = { w: g.first, bis: day() + 4, d: day() }; }
}
function troesten() {   // ein Nachbar (gleiches Haus oder Freund) besucht den Traurigen an der Haustür – kein Chip, kein Zähler
  for (const p of S().people) { const e = p.el; if (!e || !e.trauer || e.trauer.bis < day() || e.trauer.tr === day() || !p.home || p.st !== 'in') continue;
    let best = null; for (const k in p.rel) { if (p.rel[k] < 35) continue; const o = byId(+k); if (o && o !== p && frei(o) && (o.home === p.home || p.rel[k] > 55)) { best = o; break; } }
    e.trauer.tr = day(); if (!best) continue; const hb = homeB(p); PE.go(best, hb, { type: 'freizeit', sub: 'helfen', wem: p.id, dur: 3, aussen: 1 }); e.trauer.von = best.first; return; }
}

// ---------- Tag + Takt ----------
let lastD = -1;
function tagesPlan() {
  const s = E(), P = S().people; s.d = day(); lastD = day();
  for (const p of P) ensure(p);
  pflegen();
  const neu = s.r.length === 0 && P.length > 8 ? 99 : Math.max(1, Math.round(P.length / 60));   // alter Spielstand: einmal still nachtragen, danach langsam
  const cap = Math.round(P.length / 3.5); let n = 0;
  const order = P.slice().sort(() => R() - 0.5);
  for (const p of order) { if (n >= neu || s.r.length >= cap) break; if (bilden(p)) n++; }
  for (const p of P) if (p.el && p.el.mit && R() < 0.3) anstecken(p);
  // Suchende: wenige Freunde oder (ab 18) allein – höchstens 2 je Tag
  SUCH = []; const lone = P.filter(p => p.home && p.age >= 9 && (nFr(p) < 2 || single(p) && R() < 0.3)); for (let i = 0; i < 2 && lone.length; i++) SUCH.push(lone.splice((R() * lone.length) | 0, 1)[0].id);
  hellGrau();
}
const PERF = { tick: 0, day: 0 };
const oTick = PE.tick;
PE.tick = function () {
  const r = oTick.apply(this, arguments), t0 = performance.now();
  try {
    if (day() !== lastD) { const d0 = performance.now(); tagesPlan(); PERF.day += performance.now() - d0; }
    for (const rr of E().r) treffen(rr);
    if (window.NETZ) NETZ.tick();   /* LW3-5: Cliquen gehen zusammen aufs Fest */
    begegnen();
    if (now() % 6 === 3) troesten();
  } catch (e) { if (window.__EL_DBG) console.error('eigenes-leben', e); }
  PERF.tick += performance.now() - t0; return r;
};
try { SIM.on && SIM.on('event', ev => { if (ev && ev.type === 'left') try { abschied(ev.people); } catch (e) { /* egal */ } }); } catch (e) { /* egal */ }

// ---------- Akte ----------
const ORT_T = { einkauf: ['beim Einkaufen', 'while shopping'], halt: ['an der Haltestelle', 'at the bus stop'], weg: ['unterwegs', 'out and about'] };
const RNAME = { lampe: ['Taschenlampen-Wald', 'torches in the woods'], band: ['Bandprobe', 'band practice'], radtour: ['Radtour', 'bike tour'], brett: ['Brettspielabend', 'board-game night'], kassette: ['Kassetten tauschen', 'swapping tapes'] };
const rname = (typ, r, p) => typ === 'cl' && r && window.NETZ ? NETZ.clName(r, p) : RNAME[typ] ? tx(RNAME[typ][0], RNAME[typ][1]) : (L[typ] ? tx(L[typ].wde, L[typ].wen) : typ);
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const names = ids => { const n = ids.map(byId).filter(Boolean).map(q => q.first); return n.length <= 1 ? n.join('') : n.slice(0, -1).join(', ') + tx(' und ', ' and ') + n[n.length - 1]; };
function ortName(p) { const st = p.el && p.el.st; for (const k of ['park', 'spiel']) { const v = st && st[k]; if (typeof v === 'string' && v[0] === 'f') { try { const f = FLAECHE.get(+v.slice(1)); if (f) return f.name || window.t('s_fl_park'); } catch (e) { /* egal */ } continue; } const b = v ? SIM.bOf(v) : null; if (b) { try { return SIM.bn ? SIM.bn(b) : (G.bName ? G.bName(b) : ''); } catch (e) { return ''; } } } return ''; }
function akte(p, d) {
  const e = ensure(p), h = e.h, ding = [], freut = [], leute = window.NETZ ? (() => { try { return NETZ.akte(p, d.lvK || 0); } catch (er) { return []; } })() : [];   /* LW3-5: Rang, Clique, aus dem Weg */
  ding.push([tx('Hobby', 'Hobby'), cap1(tx(L[h[0]].wde, L[h[0]].wen))]);
  if (h[1] && L[h[1]]) { const o = e.von && e.vonH === h[1] ? byId(e.von) : null;
    ding.push([tx('Manchmal', 'Sometimes'), cap1(tx(L[h[1]].wde, L[h[1]].wen)) + (o ? tx(' – seit ' + (p.sex === 'f' ? 'sie ' : 'er ') + o.first + ' kennt', ' – since meeting ' + o.first) : '')]); }
  { const at = L[h[0]].at || []; for (const k of ['park', 'spiel']) if (at.includes(k)) { stamm(p, k); break; } }
  const on = (L[h[0]].at || []).some(k => k === 'park' || k === 'spiel') ? ortName(p) : ''; if (on) ding.push([tx('Stamm-Ort', 'Usual spot'), on]);
  if (e.rit >= 0 && RITUALE[e.rit] && (d.lvK || 0) >= 1) ding.push([tx('Gewohnheit', 'Habit'), cap1(tx(RITUALE[e.rit][0], RITUALE[e.rit][1]))]);
  for (const r of rundenOf(p.id).sort((a, b) => a.wd - b.wd)) {
    const mit = r.m.filter(id => id !== p.id); let v = rname(r.typ, r, p) + tx(' mit ', ' with ') + names(mit);   /* LW3-5 */
    if (r.fehlt && r.wo === r.last && r.fehlt !== p.id && byId(r.fehlt)) v += tx(' (zuletzt ohne ' + byId(r.fehlt).first + ')', ' (last time without ' + byId(r.fehlt).first + ')');
    else if (r.frei) v += tx(' – ein Platz ist frei', ' – one place is free');
    else if (r.neu && byId(r.neu) && day() - (r.neuD || 0) < 14) v += tx(' – neu dabei: ' + byId(r.neu).first, ' – new: ' + byId(r.neu).first);
    leute.push([wdN(r.wd) + ' ' + hTxt(r.h), v]);
  }
  for (const k of (e.kb || []).slice().reverse()) { const o = byId(k.w); if (!o) continue; const ago = day() - k.d, wann = ago <= 0 ? tx('heute', 'today') : ago === 1 ? tx('gestern', 'yesterday') : tx('vor ' + ago + ' Tagen', ago + ' days ago');
    leute.push([tx('Kennt', 'Knows'), o.first + ' – ' + tx(ORT_T[k.o][0], ORT_T[k.o][1]) + ', ' + wann]); }
  if ((d.lvK || 0) >= 1) { freut.push([tx('Macht glücklich', 'Makes them happy'), e.fr.map(i => tx(FREUDEN[i][0], FREUDEN[i][1])).join(' · ')]); const li = LIEDER[e.lied]; if (li) freut.push([tx('Lieblingslied', 'Favourite song'), '„' + li[0] + '“ – ' + li[1]]); }
  if (e.hell === day()) freut.push([tx('Heute', 'Today'), tx('ein heller Tag', 'a bright day')]);
  else if (e.grau === day()) freut.push([tx('Heute', 'Today'), tx('ein stiller, grauer Tag', 'a quiet, grey day')]);
  if (e.trauer && e.trauer.bis >= day()) freut.push([tx('Vermisst', 'Misses'), e.trauer.w + (e.trauer.von ? tx(' – ' + e.trauer.von + ' war da', ' – ' + e.trauer.von + ' came by') : '')]);
  d.elDing = ding; d.elLeute = leute; d.elFreut = freut;
  d.elH = { ding: tx('Mein Ding', 'My Thing'), leute: tx('Meine Leute', 'My People'), freut: tx('Was mich freut', 'What Makes Me Happy') };
}
{ const gp = G.person; if (gp && !gp._el) { const w = function (id) { const d = gp.apply(this, arguments); if (!d) return d; try { const p = d.ref || SIM.personById(d.id); if (p) akte(p, d); } catch (e) { /* egal */ } return d; }; w._el = 1; G.person = w; } }

// ---------- Schnittstelle (aktivitaet.js-Haken + Tests) ----------
window.ELEBEN = {
  hobbyF, stamm, ensure, RT, perf: PERF, wald,
  get runden() { return E().r; }, get such() { return SUCH.slice(); }, get laeuft() { return [...RUN.entries()]; },
  // nur Test: Runde sofort treffen lassen (Uhrzeit/Wochentag auf jetzt)
  testTreffen(rid) { const r = E().r.find(x => x.id === rid) || E().r[0]; if (!r) return null; r.wd = day() % 7; r.h = hour() + 0.25; r.last = -1; RUN.delete(r.id); treffen(r); return r; },
  testBegegnung(a, b, wo) { const p = byId(a), o = byId(b); if (!p || !o) return false; treffenZufall(p, o, wo || 'weg'); return true; },
  testPlan: () => { lastD = -1; tagesPlan(); return E().r.length; },
};
})();
