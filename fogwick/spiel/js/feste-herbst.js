// feste-herbst.js – FHERBST (Etappe H3, 25.12.2026). Konzept: /konzept/Hauptplatz und Festkalender.md (C1 Nr. 4–6).
// · Harvest Fair 1.–2. Sept. (Tag 24–25, Höhepunkt 2. Sept. 13–17 Uhr, ab 20 Einwohnern) · Hollow's Eve mit Kürbismarkt 2.–4. Okt. (Tag 29–31, Höhepunkt 4. Okt. 18–22 Uhr,
//   Kürbismarkt ab Platz-Stufe 2, Grusel-Gasse ab P3) · Remembrance Bell 2. Nov. (Tag 33, nur Abend 18–20 Uhr, ab 50 Einwohnern, keine Buden, keine Wahl).
// · Buden wie beim Frostlight Market (festkalender.js FKAL.zuordnen/rechne): eigener Betrieb +X %, sonst Gasthändler mit Standgeld, „klein“ = halb.
// · Wahl klein/mittel/groß im Festkalender; bezahlt wird erst am Morgen des ersten Festtags (reicht es nicht: still klein + Brief). Nicht-Planen = klein, nie Strafe.
// · Höhepunkt: Leute kommen zum Platz (nicht modal, nur Banner), Laune/Ansehen einmal je Jahr, am Morgen danach Gazette-Zeilen (Kürbis-Sieger, Wilma).
// · hexe.js (Hesters Hütte am Hollow's Eve) bleibt unberührt und läuft unabhängig. Lantern-Fair-Verknüpfung und Film: noch nicht (siehe Bericht).
// Zustand: G.S.fherbst = { hw:{id+jahr: Wahl}, bez:{}, done:{}, gz:[], brief:{} }
(function () {
'use strict';
const T = 16, JAHR = 48, TPH = 6;
const S = () => window.G && G.S, safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const L = (de, en) => ({ de, en }), tx = o => { const v = o == null ? '' : typeof o === 'string' ? o : (o[window.LANG] || o.de || ''); return window.pName ? window.pName(v) : v; };
const fill = (s, p) => { if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]); return s; };
const beideL = f => { const o = window.LANG; try { window.LANG = 'de'; const de = f(); window.LANG = 'en'; return { de, en: f() }; } finally { window.LANG = o; } };   /* LW3-9: Gazette-Zeile in beiden Sprachen (Stapel folgt dem Sprachwechsel) */
const dJ = d => ((d % JAHR) + JAHR) % JAHR, fj = d => 1985 + Math.floor(d / JAHR), stunde = () => S().time * 24;
const B = (art, typen, p, ware) => ({ art, typen, p, ware });
const DEF = {
  harvest: { tage: [24, 25], aufbau: 23, hp: [25, 13, 17], th: 1, minP: 1, pop: 20, kosten: [0, 150, 350], laune: [2, 3, 3.5], ansehen: [15, 30, 50], uebrig: 0.1,
    buden: [B(0, ['farmstand', 'orchard', 'hof'], 0.8, L('Äpfel & Gemüse', 'Apples & vegetables')), B(1, ['muehle', 'baeckerei'], 0.6, L('Erntebrot', 'Harvest bread')), B(2, ['metzgerei'], 0.5, L('Wurst vom Grill', 'Grilled sausages')),
      B(3, ['imkerei'], 0.5, L('Honig', 'Honey')), B(4, ['brauerei', 'getraenkemarkt'], 0.5, L('Erntebier & Most', 'Harvest ale & cider')), B(5, ['hof', 'farmstand'], 0.8, L('Kürbisse', 'Pumpkins')),
      B(0, ['landhandel', 'landmaschinen'], 0.3, L('Saatgut & Werkzeug', 'Seed & tools')), B(1, ['baeckerei', 'muehle'], 0.6, L('Zwetschgenkuchen', 'Plum cake')), B(5, ['hof', 'orchard'], 0.8, L('Kürbisse', 'Pumpkins')), B(4, ['wirtshaus', 'brauerei'], 0.5, L('Erntebier', 'Harvest ale'))] },
  hollow: { tage: [29, 30, 31], aufbau: 28, hp: [31, 18, 22], th: 2, minP: 2, pop: 0, kosten: [0, 120, 300], laune: [1.5, 2.5, 3], ansehen: [10, 25, 40], uebrig: 0.2, uebrigTag: 31,
    buden: [B(0, ['suesswaren'], 0.8, L('Toffee-Äpfel & Süßes', 'Toffee apples & sweets')), B(1, ['farmstand', 'hof'], 0.6, L('Kürbisse', 'Pumpkins')), B(2, ['videothek'], 0.5, L('Grusel-Videos', 'Spooky videos')),
      B(3, ['modeladen'], 0.5, L('Masken & Kostüme', 'Masks & costumes')), B(4, ['baeckerei'], 0.3, L('Spinnen-Krapfen', 'Spider doughnuts')), B(0, ['kiosk', 'suesswaren'], 0.5, L('Süßes', 'Sweets')),
      B(1, ['hof', 'orchard'], 0.6, L('Kürbisse', 'Pumpkins')), B(2, ['videothek', 'kino'], 0.5, L('Grusel-Videos', 'Spooky videos')), B(3, ['modeladen'], 0.5, L('Masken', 'Masks')), B(0, ['suesswaren', 'kiosk'], 0.8, L('Zuckerwatte', 'Candy floss'))] },
  bell: { tage: [33], hp: [33, 18, 20], th: 3, minP: 0, pop: 50, kosten: null, buden: [], nur: { gaertnerei: 0.4, florist: 0.4 } },
};
const IDS = Object.keys(DEF);   /* HPLATZ5: weitere Feste melden sich über FHERBST.register an (feste-sommer.js) */
function register(id, D) { DEF[id] = D; if (!IDS.includes(id)) IDS.push(id); }
const FK = () => window.FKAL, T0 = () => window.FHTXT || {};
function st() { const s = S(); if (!s) return null; const f = s.fherbst || (s.fherbst = {}); for (const k of ['hw', 'bez', 'done', 'brief', 'trad']) if (!f[k] || typeof f[k] !== 'object') f[k] = {}; if (!Array.isArray(f.gz)) f.gz = []; return f; }
const rathausOk = () => safe(() => S().b.some(b => b.t === 'rathaus' && !b.closed), false);
const aktiv = id => { const s = S(), D = DEF[id]; return !!(s && D && !window.FOGWICK_DEMO && rathausOk() && s.people.length >= D.pop); };
function festAm(dj) { for (const id of IDS) { const D = DEF[id]; if (D.tage.includes(dj)) return { id, ph: 'markt' }; if (D.aufbau === dj) return { id, ph: 'aufbau' }; } return null; }
const platzStufe = () => { const id = FK() && FK().platzId(); const I = id && window.HPLATZ ? HPLATZ.info(id) : null; return I ? I.stufe : 0; };
function hatBuden(id) { const D = DEF[id]; return D.buden.length && platzStufe() >= D.minP && !!(FK() && FK().platzId()); }
const zielJahr = id => { const s = S(), dj = dJ(s.day), D = DEF[id]; return fj(s.day) + (dj > D.tage[D.tage.length - 1] ? 1 : 0); };
// ---------- Wahl ----------
function wahlFest(id) { const f = st(), w = f.hw[id + zielJahr(id)]; return w == null ? -1 : w; }
function waehle(id, w) { const D = DEF[id]; if (!D || !D.kosten || wahlFest(id) >= 0) return false; const f = FK().state, p = f.plan[id] || (f.plan[id] = { w: 0, jedes: 0 }); p.w = w; p.y = zielJahr(id); try { window.SND && SND.play('klick'); } catch (e) { /* egal */ } return true; }
function planVon(id) { const p = FK().state.plan[id]; if (!p) return null; return p.jedes || p.y === zielJahr(id) ? p : null; }
function wahlAnzeige(id) { const w = wahlFest(id); if (w >= 0) return { w, bezahlt: 1 }; const p = planVon(id); return p ? { w: p.w, plan: 1, jedes: !!p.jedes } : { w: -1 }; }
function jedesJahr(id, an) { const f = FK().state, p = f.plan[id] || (f.plan[id] = { w: 0, jedes: 0, y: zielJahr(id) }); p.jedes = an ? 1 : 0; if (!an) p.y = zielJahr(id); return true; }
function anwenden() { const s = S(), f = st(), dj = dJ(s.day), y = fj(s.day); if (stunde() < 6) return;
  for (const id of IDS) { const D = DEF[id]; if (!D.kosten || dj !== D.tage[0] || f.hw[id + y] != null || !aktiv(id)) continue; const p = planVon(id); let w = p ? p.w | 0 : 0;
    if (w > 0 && s.gold < D.kosten[w]) { w = 0; brief('arm' + id + y, T0().arm, { fest: name(id) }); } const g = Math.round(D.kosten[w] * (tradOk(id) ? 0.75 : 1)); /* HPLATZ4: Tradition */ if (g) { s.gold -= g; led(-g, 's_l_fest'); } f.hw[id + y] = w; f.bez[id + y] = g; } }
function led(v, k) { const s = S(), Ld = s && s.ledger; if (!Ld || !v) return; Ld.today[k] = (Ld.today[k] || 0) + v; Ld.month[k] = (Ld.month[k] || 0) + v; }
const wahlJahr = (id, y) => { const w = st().hw[id + y]; return w == null ? 0 : w; };
// ---------- Schmuck am Platz (für HPLATZ.teil über FKAL.schmuck) ----------
function schmuck(pid) { const s = S(); if (!s) return null; const fa = festAm(dJ(s.day)); if (!fa || !aktiv(fa.id) || pid !== FK().platzId()) return null; const D = DEF[fa.id], y = fj(s.day), w = wahlJahr(fa.id, y), P = platzStufe();
  const arten = hatBuden(fa.id) ? zuordnung(fa.id).map(z => z.art) : [];
  if (D.kernFn) { const K = D.kernFn(w, P, y); return Object.assign({ fest: fa.id, th: D.th, zu: fa.ph === 'aufbau' ? 1 : 0, arten, an: 1, sn: D.sn ? 1 : 0, deko: D.deko || null }, K); }   /* HPLATZ5 */
  let kern = null; if (fa.id === 'harvest') kern = w >= 2 ? 1 : 0; else if (fa.id === 'hollow') kern = P >= 3 ? 3 : 2; else if (fa.id === 'bell') kern = 4;
  if (fa.id === 'hollow' && P < 2) return { fest: fa.id, th: D.th, zu: 1, arten: [], kern, an: w >= 1 ? 1 : 0, nurKern: 1 };
  return { fest: fa.id, th: D.th, zu: fa.ph === 'aufbau' ? 1 : 0, arten, kern, an: fa.id === 'hollow' ? (w >= 1 ? 1 : 0) : 1 }; }
// ---------- Buden + Tagesabrechnung (Rechnung in FKAL.rechne) ----------
function zuordnung(id, force) { const D = DEF[id]; return FK().zuordnen('h_' + id, D.buden, FK().budenZahl(), tradOk(id) ? 0.1 : 0, force); }
function abrechnung(dj, y) { const fa = festAm(dj); if (!fa || fa.ph !== 'markt' || !aktiv(fa.id)) return null; if (fa.id === 'harvest') fairBonus(dj);   /* HPLATZ4 */ const D = DEF[fa.id], w = wahlJahr(fa.id, y);
  return { id: fa.id, Z: hatBuden(fa.id) ? zuordnung(fa.id, true) : [], halb: w < 1 ? 0.5 : 1, uebrig: D.uebrigTag != null && D.uebrigTag !== dj ? 0 : (D.uebrig || 0), nur: D.nur || null }; }
const marktTag = dj => { const fa = festAm(dj); return !!(fa && fa.ph === 'markt' && fa.id !== 'bell' && aktiv(fa.id) && hatBuden(fa.id)); };
// ---------- Höhepunkt ----------
const name = id => { const D = DEF[id]; if (D && D.nameFn) { const n = D.nameFn(zielJahr(id)); if (n) return n; } return tx((T0().name || {})[id]) || id; };
function holen(id, bis, kinder) { const s = S(); if (!window.PEOPLE || !window.FESTORT) return 0; const r = FESTORT.ortVon('platz'); if (!r) return 0; let sl = []; try { sl = FESTORT.slots(r, FESTORT.platzDaten(r)); } catch (e) { return 0; }
  const frei = p => p.st !== 'away' && !p.verletzt && (p.age | 0) >= (kinder ? 4 : 6) && !(p.act && (p.act.type === 'schule' || p.act.type === 'bus' || p.act.type === 'fest' || p.act.fest === id)) && (!kinder || (p.age | 0) < 13);
  { const pid = FK() && FK().platzId(), I = pid && window.HPLATZ ? HPLATZ.info(pid) : null, kd = I && I.kern, frei2 = q => !(kd && id !== 'harvest' && q.x >= kd[0] && q.x < kd[0] + 3 && q.y >= kd[1] && q.y < kd[1] + 3); sl = sl.filter(frei2); }   // nicht in den Kürbisberg/Kerzenkreis stellen
  const L0 = s.people.filter(frei).slice(0, Math.min(kinder ? 20 : 60, sl.length)); let i = 0, until = s.tick + Math.max(2, Math.round((bis - stunde()) * TPH));
  for (const p of L0) { const q = sl[i++]; try { PEOPLE.go(p, { see: 1, x: q.x, y: q.y }, { type: 'freizeit', see: 1, aussen: 1, until, fx: q.px, fy: q.py, fest: id }); } catch (e) { /* egal */ } } return L0.length; }
const landleute = new Set(['hof', 'farmstand', 'orchard', 'dairyfarm', 'huehner', 'muehle', 'landhandel', 'imkerei']);
function hoehepunkt() { const s = S(), f = st(), dj = dJ(s.day), h = stunde(), y = fj(s.day);
  for (const id of IDS) { const D = DEF[id]; if (dj !== D.hp[0] || !aktiv(id)) continue; const k = id + y, d = f.done[k] || (f.done[k] = {});
    if (h >= D.hp[1] - 0.6 && h < D.hp[2] && !d.geholt) { d.geholt = 1; d.n = holen(id, D.hp[2]); if (D.kinder) holen(id, D.hp[2], 1); }   /* HPLATZ4: Kinder gehen bei Hollow's Eve von Tür zu Tür (runde) */
    if (h >= D.hp[1] && h < D.hp[2] && !d.wirk) { d.wirk = 1; const w = wahlJahr(id, y);
      if (D.laune) { for (const p of s.people) { let v = D.laune[w] + (D.launePlus ? D.launePlus(p) : 0); if (id === 'harvest') { const b = p.job && safe(() => SIM.bOf(p.job), null); if (b && landleute.has(b.t)) v += 1; } p.mood = Math.max(-10, Math.min(10, (p.mood || 0) + v)); } ruhm(Math.round(D.ansehen[w] * (D.ansehenK ? D.ansehenK(y) : 1))); if (D.beiWirk) safe(() => D.beiWirk(w, y)); s.festGlow = Math.max(s.festGlow || 0, 2); }
      if (id === 'bell') for (const p of s.people) if (typeof p.stress === 'number') p.stress = Math.max(0, p.stress - 10);
      safe(() => ui.banner(D.bannerFn ? D.bannerFn(y) : tx((T0().banner || {})[id]), id === 'hollow' ? '#ffb060' : id === 'bell' ? '#e8e0c8' : '#ffe08a'));
      try { window.SND && (SND.jingle && id !== 'bell' ? SND.jingle('fest') : SND.play('star')); } catch (e) { /* egal */ }
      f.gz.push({ d: s.day + 1, id, w, y, sieger: id === 'harvest' ? sieger() : D.gzName ? safe(() => D.gzName(w, y), null) : null, z: D.gzZeile ? safe(() => { const z = beideL(() => D.gzZeile(y)); return z.de ? z : null; }, null) : null });   /* LW3-9: Zeile in beiden Sprachen (alte Stände: String) */ } } }
function ruhm(v) { const s = S(); if (window.G && G.debug && G.debug.fame) { try { G.debug.fame(v, 'fest'); return; } catch (e) { /* egal */ } } s.ansehen = (s.ansehen || 0) + v; }
function sieger() { const s = S(); const hf = s.people.filter(p => { const b = p.job && safe(() => SIM.bOf(p.job), null); return b && (b.t === 'hof' || b.t === 'orchard' || b.t === 'farmstand'); }); if (!hf.length) return null; const p = hf[(Math.random() * hf.length) | 0]; return safe(() => PEOPLE.name(p), p.first); }
function zeitung() { const s = S(), f = st(); if (!f.gz.length || !window.NEWS) return; const h = stunde();
  for (const g of f.gz.slice()) { if (s.day < g.d || (s.day === g.d && h < 7)) continue; f.gz.splice(f.gz.indexOf(g), 1); const Z = (T0().gz || {})[g.id]; if (!Z) continue; const kopf = tx(T0().gzKopf) + ': ';
    const add = t => safe(() => NEWS.add({ k: 'fest_gz', cat: 'meldung', ic: 'fest', col: 'blau', t: typeof t === 'function' ? beideL(t) : t })), K = () => tx(T0().gzKopf) + ': ';   /* LW3-9: zweisprachig (g.z alter Stände bleibt String) */
    add(g.z ? (typeof g.z === 'string' ? kopf + g.z : () => K() + tx(g.z)) : () => K() + tx(Z.w[Math.min(g.w, Z.w.length - 1)])); if (g.sieger && Z.sieger) add(() => K() + fill(tx(Z.sieger), { n: g.sieger })); if (Z.wilma) add(() => K() + tx(Z.wilma)); } }
// ---------- Briefe (2 Tage vorher, nie als Fenster) ----------
function rosie() { return safe(() => { const p = S().people.find(q => q.main && q.first === 'Rosie'); return p ? PEOPLE.name(p) : 'Rosie Crane'; }, 'Rosie Crane'); }
function brief(k, B0, p) { const f = st(); if (!B0 || f.brief[k] || !window.G || !G.post || !G.post.add) return; f.brief[k] = 1; try { window.SND && SND.play('brief'); } catch (e) { /* egal */ }
  safe(() => G.post.add({ kind: 'story', who: rosie(), key: 'rosi', title: fill(tx(B0.t), p), lines: [].concat(B0.x).map(l => fill(tx(l), p)), mood: 'idee', fherbst: k })); }
function vorbriefe() { const s = S(), dj = dJ(s.day), y = fj(s.day); for (const id of IDS) { const D = DEF[id]; if (dj === D.tage[0] - 2 && aktiv(id)) brief('vor' + id + y, (T0().vor || {})[id], { fest: name(id) }); } }
// ---------- HPLATZ4: Tradition (drei Jahre „mittel“/„groß“; Aussetzen pausiert nur) → Buden +10 Punkte, Zuschuss 25 % billiger ----------
function tradition() { const s = S(), f = st(), dj = dJ(s.day), y = fj(s.day); for (const id of IDS) { const D = DEF[id]; if (!D.kosten || dj !== D.tage[D.tage.length - 1] + 1) continue; const k = 'tr' + id + y; if (f.brief[k]) continue; f.brief[k] = 1;
    if (wahlJahr(id, y) < 1) continue; const t0 = f.trad[id] || (f.trad[id] = { n: 0 }); if (t0.last === y) continue; t0.n++; t0.last = y; if (t0.n >= 3 && !t0.ok) { t0.ok = 1; brief('trad' + id, T0().trad, { fest: name(id) }); } } }
const tradOk = id => !!((st().trad || {})[id] || {}).ok;
// ---------- HPLATZ4: Kinder-Runde von Tür zu Tür (4. Okt. 18–19:40), danach zum Platz ----------
let RU = null;   // { y, tueren:[[x,y]], kids:[id], schritt }
function runde() { const s = S(), dj = dJ(s.day), h = stunde(), y = fj(s.day); if (dj !== 31 || h < 18 || h >= 20 || !aktiv('hollow') || !window.PEOPLE) { if (RU && (dj !== 31 || h >= 21.9)) RU = null; return; }
  if (!RU || RU.y !== y) { const m = FK().platzId() ? safe(() => { const I = HPLATZ.info(FK().platzId()); return I.kern ? [I.kern[0] + 1.5, I.kern[1] + 1.5] : null; }, null) : null, c = m || safe(() => { const b = s.b.find(q => q.t === 'rathaus'); return SIM.doorOf(b); }, [32, 32]);
    const H = s.b.filter(b => { const d = safe(() => SIM.DB(b), null); return d && d.miete && !b.closed; }).map(b => ({ b, d: safe(() => SIM.doorOf(b), null) })).filter(q => q.d && Math.hypot(q.d[0] - c[0], q.d[1] - c[1]) < 14 && safe(() => SIM.canWalk(q.d[0], q.d[1] + 1), false))
      .sort((a, b) => Math.atan2(a.d[1] - c[1], a.d[0] - c[0]) - Math.atan2(b.d[1] - c[1], b.d[0] - c[0])).slice(0, 6).map(q => [q.d[0], q.d[1] + 1]);
    const kids = s.people.filter(p => (p.age | 0) >= 4 && (p.age | 0) < 13 && p.st !== 'away' && !p.verletzt).slice(0, 14).map(p => p.id); RU = { y, tueren: H, kids, schritt: -1, c }; }
  const n = RU.tueren.length; if (!n || !RU.kids.length) return; const sch = Math.min(n, Math.floor((h - 18) / (1.67 / n)));
  if (sch === RU.schritt) return; RU.schritt = sch; const ziel = sch < n ? RU.tueren[sch] : [Math.round(RU.c[0]), Math.round(RU.c[1]) + 2];
  RU.kids.forEach((pid, i) => { const p = s.people.find(q => q.id === pid); if (!p) return; const X = ziel[0] + (i % 3) - 1, Y = ziel[1] + ((i / 3) | 0) % 2; const ok = safe(() => SIM.canWalk(X, Y), false); const tx0 = ok ? X : ziel[0], ty0 = ok ? Y : ziel[1];
    try { PEOPLE.go(p, { see: 1, x: tx0, y: ty0 }, { type: 'freizeit', see: 1, aussen: 1, until: s.tick + (sch < n ? 3 : 14), fx: tx0 * T + 4 + (i % 3) * 3, fy: ty0 * T + 6 + (i % 2) * 3, fest: 'hollow', runde: 1 }); } catch (e) { /* egal */ } }); }
// ---------- HPLATZ4: Kürbis-Laternen entlang der Hauptstraße (Wahl „groß“), 2.–4. Okt. ----------
let LZ = null, lzK = '';
function laternenListe() { const s = S(), y = fj(s.day), k = y + ':' + (SIM.terVer | 0) + ':' + (SIM.occVer | 0); if (lzK === k && LZ) return LZ; lzK = k; LZ = [];
  const c = (FK().platzId() && safe(() => { const I = HPLATZ.info(FK().platzId()); return I.kern ? [I.kern[0] + 1, I.kern[1] + 1] : null; }, null)) || safe(() => SIM.doorOf(s.b.find(q => q.t === 'rathaus')), null); if (!c) return LZ;
  const road = (x, y0) => safe(() => !!(SIM.istStr && SIM.istStr(SIM.ter(x, y0))) || !!(SIM.isRoad && SIM.isRoad(x, y0)), false), F = window.FLAECHE;
  for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) { const x = c[0] + dx, y0 = c[1] + dy; if ((x + y0) % 3 || road(x, y0) || !safe(() => SIM.canWalk(x, y0), false) || (F && F.at && F.at(x, y0))) continue;
    if (!(road(x + 1, y0) || road(x - 1, y0) || road(x, y0 + 1) || road(x, y0 - 1))) continue; if (LZ.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - y0) < 3)) continue; LZ.push([x, y0, (x * 7 + y0) & 3]); if (LZ.length >= 40) break; }
  LZ.sort((a, b) => a[0] + a[1] - b[0] - b[1]); return LZ; }
// ---------- HPLATZ4: Wilma um 21:40 (Hollow's Eve) – eine stille sechste Gestalt am Platzrand, ohne Schatten; um 21:40 ist sie fort ----------
let WP = null, wpK = '';
function wilmaPos() { const pid = FK().platzId(), I = pid && window.HPLATZ ? HPLATZ.info(pid) : null; if (!I || !I.kern) return null; const k = pid + ':' + I.kern + ':' + (SIM.occVer | 0) + ':' + S().day; if (wpK === k) return WP; wpK = k; WP = null;   /* HPLATZ5: freies Feld am Kern, nicht hinter einer Bude */
  const bu0 = new Set(safe(() => HPLATZ.budenPlaetze(pid), []).map(q => q[0] + ',' + q[1])), F = window.FLAECHE, PL = F && safe(() => F.inhalt(pid), null), bu1 = new Set(bu0);
  if (PL) for (const t of [].concat(PL.teile || [], PL.gross || [])) { if (t.x == null || t.k === 'pflaster') continue; const w = t.w || t.s || 1, hh = t.h || t.s || 1; for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) bu1.add((t.x + i) + ',' + (t.y + j)); }   // auch Laternen, Bänke, Pavillon, Bühne
  const k0 = I.kern;
  const cw = (x, y) => safe(() => SIM.canWalk(x, y), false), innen = (x, y) => !!(F && F.at && F.at(x, y) === pid);
  for (const pass of [0, 1, 2]) { const bu = pass === 2 ? bu0 : bu1, C = []; for (let dy = -3; dy <= 6; dy++) for (let dx = -3; dx <= 6; dx++) { const x = k0[0] + dx, y = k0[1] + dy;
      if (bu.has(x + ',' + y) || (x >= k0[0] && x < k0[0] + 3 && y >= k0[1] && y < k0[1] + 3) || !cw(x, y) || (pass !== 1) !== innen(x, y)) continue;
      const vorn = [[x + 1, y], [x, y + 1], [x + 1, y + 1]]; if (vorn.some(([a, b]) => bu.has(a + ',' + b) || (pass === 1 && !innen(a, b) && !cw(a, b)))) continue; C.push([x, y, dx + dy - Math.abs(dx - dy) * 0.6]); }
    if (C.length) { C.sort((a, b) => b[2] - a[2]); WP = [C[0][0] * T + 8, C[0][1] * T + 10]; break; } }   // 0: frei im Platz · 1: am Platzrand · 2: Notfall
  return WP; }
// Zeichnen (render.js-Haken über FKAL.wagen, Figuren-Tiefe): Laternen der Kinder, Straßen-Kürbisse, Wilma
function zeichne(spr, lit, OX, OY, cx, cy, VW, VH) { const s = S(); if (!s || !window.WART) return; const dj = dJ(s.day), h = stunde(), y = fj(s.day); if (dj < 29 || dj > 31 || !aktiv('hollow')) return;
  const put = (sp, wx, wy, d, a, zu) => { if (!sp) return; const X = Math.round(OX + (wx - 8) - (wy - 8) - sp.ax), Y = Math.round(OY + (wx - 8 + wy - 8) / 2 - sp.ay); if (X - cx > (VW || 4000) + 8 || Y - cy > (VH || 4000) + 8 || X + sp.w - cx < -8 || Y + sp.h - cy < -8) return; if (a != null && lit) lit(sp, X, Y, a, cx, cy, d); else spr(sp, X, Y, cx, cy, d, zu ? { an: zu, u: 1 } : undefined /* 46-REIHE */); };
  if (wahlJahr('hollow', y) >= 2) for (const [x, y0, v] of laternenListe()) put(WART.model('hp_kuerbislicht', v), x * T + 8, y0 * T + 8, x * T + y0 * T + 14);
  if (dj === 31 && h >= 17.8 && h < 22) for (const p of s.people) { const a = p.act; if (!a || p.st === 'in' || p.st === 'away' || !(a.fest === 'hollow' || (a.then && a.then.fest === 'hollow')) || (p.age | 0) >= 13) continue; put(WART.model('hp_kind', (p.id % 4)), p.x, p.y, p.x + p.y + 2, null, p); }
  if (dj === 31 && h >= 21 && h < 21 + 40 / 60) { const w = wilmaPos(); if (w) put(WART.model('hp_gestalt', 0), w[0], w[1], w[0] + w[1] + 40, (window.G && G.zoomScale || 1) >= 3.9 ? null : 0.72 + 0.08 * Math.sin(performance.now() / 900)); }   /* HPLATZ5: ganz nah (Nah-Detail-Ebene ab Zoom 4) deckend, sonst durchscheinend */ }
// ---------- HPLATZ4: Lantern Fair am Erntefest: ganztägig offen, +30 % (als Fest-Öffnung gutgeschrieben) ----------
function fairBonus(dj) { const s = S(), f = st(), y = fj(s.day - 1); if (!DEF.harvest.tage.includes(dj) || !aktiv('harvest')) return 0; const k = 'fair' + y + ':' + dj; if (f.brief[k]) return 0; f.brief[k] = 1; let g = 0;
  for (const b of s.b) { if (b.t !== 'jahrmarkt' || b.closed) continue; const d = safe(() => SIM.DB(b), null); if (!d || !d.gewinn) continue; const v = Math.round(d.gewinn / ((G.MONTH_DAYS) || 30) * 1.3 * 100) / 100; b.earned = (b.earned || 0) + v; g += v; }
  if (g) { s.gold += g; led(g, 's_l_bude'); } return g; }
// ---------- Takt ----------
function takt() { const s = S(); if (!s || !s.b || !st() || !FK()) return; anwenden(); vorbriefe(); hoehepunkt(); zeitung(); tradition(); runde(); }
setInterval(() => { try { takt(); } catch (e) { console.warn('FHERBST', e); } }, 500);
window.FHERBST = { register, ruhm, holen: (id, bis, k) => holen(id, bis, k), wahlJahr, zeichne, laternenListe, tradOk, DEF, IDS, festAm, schmuck, zuordnung, abrechnung, marktTag, waehle, wahlAnzeige, jedesJahr, planVon, hatBuden, aktiv, name, zielJahr, wahlFest, get state() { return st(); }, takt, test: { wilmaPos, hoehepunkt, anwenden, zeitung, holen, tradition, runde, fairBonus, get ru() { return RU; } } };
})();
