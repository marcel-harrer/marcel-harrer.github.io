// Fogwick 1985 – Hof und Felder (Etappen 29-H1 / 29-H2, Konzept „Hof und Tiere“ C + D)
// 29-H1: Verschieben mit Auto-Weg (Logik in sim.js moveMitWeg) – hier: alter Stichweg abräumen + Zeilen in der Bau-Leiste.
// 29-H2: Felder fest einem Hof zuordnen (Feld → Hof, Weide → Kuhstall/Hof), Kapazität je Stufe 25/49/81/144 (Entscheidung 23.12.: sanft),
//        zweiter Hof übernimmt den Rest (Teilen), Anzeige auf Hof-/Flächen-Karte und auf der Karte (Umriss + Linie), Bestandsschutz 30 Tage.
// Rechnet nur, wenn sich Höfe/Flächen ändern (Schlüssel), nie je Bild. Gespeichert: S.hofF = { v, z: { flId: [[hofId, n], …] }, schutz, brief }.
(() => {
'use strict';
const T0 = performance.now();
const CAP = [25, 49, 81, 144], WIESE = 9, WEIT = 8, MAX_FL = 4, MAX_HOF = 3, ALT_MAX = 24;
const FARB = ['#ffd27a', '#8fe3ff', '#b8f28a', '#ffa8d8', '#c8b4ff'];
const en = () => window.LANG === 'en', L = (d, e) => en() ? e : d;
const fx = (s, o) => { for (const k in o || {}) s = s.split('{' + k + '}').join(o[k]); return s; };
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
const St = () => window.G && G.S, FL = () => window.FLAECHE, on = () => !!(St() && FL() && window.SIM);
const istHalter = b => b && (b.t === 'hof' || b.t === 'dairyfarm');
// 32-HOF: Weiden hängen ganz an einem Hof – Weide-Plätze je Stufe 1/2/3/3 (umgebauter Kuhstall behält seine alten Weiden: b.wAlt)
const WPL = [1, 2, 3, 3], wPl = b => Math.max(WPL[Math.max(0, Math.min(4, b.lv || 1) - 1)], b.wAlt || 0);
const capOf = (b, typ) => typ === 'feld' ? (b.t === 'hof' ? CAP[Math.max(0, Math.min(4, b.lv || 1) - 1)] : 0) : wPl(b);
const passt = (b, typ) => typ === 'feld' ? b.t === 'hof' : b.t === 'dairyfarm' || b.t === 'hof';

// Texte
const TX = {
  de: { h1_mv_weg: 'Verschieben · {g} + Weg {w}\u00a0G', h1_mv_warten: 'Verschieben (wartet auf Weg) · {g}', h1_weg: 'Neuer Weg: {n} Felder · {w}\u00a0G', h1_baum: ' · fällt {n} Bäume',
    h1_alt: 'Alter Weg ({n} Felder) wird abgeräumt', h1_warten: 'Kein Weg möglich – das Gebäude läuft weiter, Weg später selbst bauen', h1_teuer: 'Weg kostet {w}\u00a0G, es fehlen {f}\u00a0G',
    h2_behaelt: 'Behält {a}', h2_verliert: 'Verliert {a} (zu weit)', h2_nutzt: 'Nutzt {a}', h2_keins: 'Kein Feld in Reichweite (8 Felder)',
    h2_hofZ: 'Bestellt {n}/{c} Felder', h2_wieseZ: 'Weiden {n}/{c}', h2_stallZ: 'Beweidet {n}/{c} Felder', h2_voll: ' – voll genutzt', h2_leer: 'Noch kein Feld in Reichweite (8 Felder)',
    h2_aus: 'Stufe {l}: schafft {c} statt {a} Felder – {b} liegen gerade brach', h2_alt: 'Altbestand: voller Ertrag bis Tag {d}',
    h2_flVon: 'Bestellt von: {l}', h2_wVon: 'Beweidet von: {l}', h2_brach: '{n} brach – Hof ausbauen, zweiten Hof derselben Firma daneben oder Feld verkleinern', h2_kein: 'Liegt brach: kein Hof in der Nähe (höchstens 8 Felder).',
    h2_wKein: 'Weide frei: kein Hof mit freiem Weide-Platz in der Nähe (höchstens 8 Felder)', h2_ertrag: 'Ertrag: {n} Ware im Monat',
    h2_briefT: 'Höfe schaffen nicht alle Felder', h2_brief1: 'Ein Hof kann nur so viele Felder bestellen, wie seine Stufe hergibt (25 / 49 / 81 / 144).', h2_brief2: 'Ab Tag {d} liegen diese Teile brach: {l}.', h2_brief3: 'Hof ausbauen, einen zweiten Hof derselben Firma daneben bauen oder das Feld verkleinern – ein zweiter Hof derselben Firma übernimmt den Rest von selbst.',
    h32_vb: ' (verbunden)', h32_hilft: 'Hilft mit (verbunden): {l} · +{p}\u00a0% Ertrag', h32_fv: 'Feld verbinden', h32_wv: 'Weide verbinden', h32_los: 'Verbindung lösen', h32_modus: '{b}: Feld in Reichweite antippen (gelb umrandet)', h32_modusW: '{b}: Weide in Reichweite antippen (gelb umrandet)', h32_ab: 'Abbrechen', h47_schon: '{f} und {b} sind schon verbunden.', h47_fremd: 'Diese Weide gehört schon zu {b}.', h47_alle: 'Schon verbunden: {l}. Für mehr Ertrag ein neues Feld in der Nähe malen.', h47_alleW: 'Schon verbunden: {l}. Für mehr Tiere eine neue Weide in der Nähe malen.', h32_nicht: 'Das liegt nicht in Reichweite von {b} (8 Felder) – gelb umrandete antippen.', h32_ok: '{b} arbeitet jetzt auf {f} mit.', h32_okW: '{f} gehört jetzt zu {b}.', h32_gelost: 'Verbindung gelöst.', h32_keine: 'Kein Feld in Reichweite (8 Felder) – erst eins anlegen.', h32_keine2: 'Kein Feld in Reichweite (8 Felder) – Feld näher malen oder Hof verschieben.', h32_keineW: 'Keine freie Weide in Reichweite (8 Felder) – Weide näher malen oder Hof verschieben.', h32_mal: 'Feld malen', h32_malW: 'Weide malen', h32_wvoll: '{b} hat alle {n} Weide-Plätze belegt – Hof ausbauen für mehr.',
    h32_firma: '{b} ist in Reichweite, gehört aber zu keiner gemeinsamen Firma – teilen geht nur in derselben Firma (Firmen-Menü).',
    h2_kisteT: 'Ausgleich für die Höfe', h2_kiste1: 'Weil die Höfe jetzt weniger Felder schaffen, legt der Kreis einmalig {g}\u00a0G in die Stadtkasse.' },
  en: { h1_mv_weg: 'Move · {g} + road {w}\u00a0G', h1_mv_warten: 'Move (waits for a road) · {g}', h1_weg: 'New road: {n} tiles · {w}\u00a0G', h1_baum: ' · fells {n} trees',
    h1_alt: 'Old road ({n} tiles) gets cleared', h1_warten: 'No road possible – the building keeps running, build a road later', h1_teuer: 'Road costs {w}\u00a0G, {f}\u00a0G missing',
    h2_behaelt: 'Keeps {a}', h2_verliert: 'Loses {a} (too far)', h2_nutzt: 'Uses {a}', h2_keins: 'No field in reach (8 tiles)',
    h2_hofZ: 'Tills {n}/{c} tiles', h2_wieseZ: 'Pastures {n}/{c}', h2_stallZ: 'Grazes {n}/{c} tiles', h2_voll: ' – fully used', h2_leer: 'No field in reach yet (8 tiles)',
    h2_aus: 'Level {l}: handles {c} instead of {a} tiles – {b} lie fallow right now', h2_alt: 'Grandfathered: full yield until day {d}',
    h2_flVon: 'Tilled by: {l}', h2_wVon: 'Grazed by: {l}', h2_brach: '{n} fallow – upgrade the farm, add a second farm of the same company or shrink the field', h2_kein: 'Lying fallow: no farm nearby (8 tiles at most).',
    h2_wKein: 'Free pasture: no farm with a free pasture slot nearby (8 tiles at most)', h2_ertrag: 'Yield: {n} goods a month',
    h2_briefT: 'The farms can’t work every field', h2_brief1: 'A farm can only till as many tiles as its level allows (25 / 49 / 81 / 144).', h2_brief2: 'From day {d} these parts lie fallow: {l}.', h2_brief3: 'Upgrade the farm, build a second farm of the same company next to it or shrink the field – a second farm of the same company takes over the rest by itself.',
    h32_vb: ' (linked)', h32_hilft: 'Helping (linked): {l} · +{p}\u00a0% yield', h32_fv: 'Link field', h32_wv: 'Link pasture', h32_los: 'Unlink', h32_modus: '{b}: tap a field in reach (yellow outline)', h32_modusW: '{b}: tap a pasture in reach (yellow outline)', h32_ab: 'Cancel', h47_schon: '{f} is already linked to {b}.', h47_fremd: 'This pasture already belongs to {b}.', h47_alle: 'Already linked: {l}. For more yield, paint a new field nearby.', h47_alleW: 'Already linked: {l}. For more animals, paint a new pasture nearby.', h32_nicht: 'That is not in reach of {b} (8 tiles) – tap one with a yellow outline.', h32_ok: '{b} now works on {f} too.', h32_okW: '{f} now belongs to {b}.', h32_gelost: 'Link removed.', h32_keine: 'No field in reach (8 tiles) – lay one out first.', h32_keine2: 'No field in reach (8 tiles) – paint a field closer or move the farm.', h32_keineW: 'No free pasture in reach (8 tiles) – paint a pasture closer or move the farm.', h32_mal: 'Paint field', h32_malW: 'Paint pasture', h32_wvoll: '{b} has all {n} pasture slots in use – upgrade the farm for more.',
    h32_firma: '{b} is in reach but not in the same company – only farms of one company share a field (company menu).',
    h2_kisteT: 'Compensation for the farms', h2_kiste1: 'Because the farms now work fewer tiles, the county pays {g}\u00a0G into the town fund once.' } };
const T = (k, o) => fx((en() ? TX.en : TX.de)[k] || k, o);

// ---------- 29-H2: Zuordnung ----------
let C = { S: null, key: '', z: null, use: null, farms: [] };
// alter Spielstand = beim Laden schon Felder da, aber noch keine Zuordnung → 30 Tage Bestandsschutz (nur beim Start geprüft; neue Spiele: kein Schutz)
function ensure(laden) { const S = St(); if (!S) return null;
  if (!S.hofF) { const alt = (laden || performance.now() - T0 < 8000) && FL().liste('feld').length > 0; S.hofF = { v: 1, z: {}, schutz: alt ? S.day + 30 : 0 }; }
  return S.hofF; }
const farmsNow = S => S.b.filter(b => istHalter(b) && !b.closed);
function keyNow(S, farms) { let k = FL().gver + '|' + ((S.hofF && S.hofF.schutz) || 0) + '|' + (S.hofF && S.hofF.man ? JSON.stringify(S.hofF.man) : '') + '|';   /* 32-FELD: manuell verbunden */ for (const b of farms) k += b.id + ',' + b.x + ',' + b.y + ',' + (b.lv || 1) + ';'; return k; }
// Abstand Fläche ↔ Betrieb (Kachel-genau, wie sim.js flEcoDay)
const dist = (id, b, x, y) => FL().abstand(id, x != null ? x : b.x, y != null ? y : b.y, 3, 3);
function rechne(force) { if (!on()) return null; const S = St(), H = ensure(); const farms = farmsNow(S), key = keyNow(S, farms);
  if (!force && C.S === S && C.key === key && C.z) return C;
  const prior = H.z || {}, rest = new Map(), nFl = new Map(), z = {}, use = {}, man = H.man || {}, isMan = (id, b) => (man[id] || []).includes(b.id);   /* 32-FELD */
  if (!H.f32) { H.f32 = 1; H.alt32 = {}; for (const id in prior) if ((prior[id] || []).length > 1) H.alt32[id] = prior[id].map(q => q[0]); }   /* 32-FIRMA: heute geteilte Felder behalten ihre Höfe (Bestandsschutz ohne Ablauf) */
  const teilOk = (id, b) => z[id].every(q => { if (q[0] === b.id) return true; const h = S.b.find(x => x.id === q[0]); if (!h) return true; const A = H.alt32 && H.alt32[id]; if (A && A.includes(h.id) && A.includes(b.id)) return true;
    try { return !!(window.FIRMEN && FIRMEN.gleich && FIRMEN.gleich(h, b)); } catch (e) { return false; } });   /* 32-FIRMA: ein Feld teilen nur Höfe derselben Firma (oder Partner-Firma); Liefern bleibt offen */
  for (const b of farms) { rest.set(b.id + 'feld', capOf(b, 'feld')); rest.set(b.id + 'weide', capOf(b, 'weide')); nFl.set(b.id, 0); use[b.id] = { feld: 0, weide: 0, ids: [] }; }
  const ids = FL().liste().filter(id => { const f = FL().get(id); return f && (f.typ === 'feld' || f.typ === 'weide'); }).sort((a, b) => a - b);
  const cand = {}, frei = {};
  for (const id of ids) { const f = FL().get(id), pr = (prior[id] || []).map(q => q[0]);
    cand[id] = farms.filter(b => passt(b, f.typ)).map(b => ({ b, d: dist(id, b) })).filter(q => q.d <= WEIT)
      .sort((p, q) => { const ip = pr.indexOf(p.b.id), iq = pr.indexOf(q.b.id); if ((ip >= 0) !== (iq >= 0)) return ip >= 0 ? -1 : 1; if (ip >= 0) return ip - iq;
        if (f.typ === 'weide' && p.b.t !== q.b.t) return p.b.t === 'dairyfarm' ? -1 : 1; return p.d - q.d || p.b.id - q.b.id; }).filter((q, i, A) => i < MAX_HOF || isMan(id, q.b)) /* 32-FELD: verbundene Höfe immer dabei */;
    frei[id] = f.n; z[id] = []; }
  const nimm = (id, b, wie) => { const f = FL().get(id), k = b.id + f.typ, cap = rest.get(k) || 0; if (cap <= 0 || frei[id] <= 0) return;
    if (f.typ === 'weide') { if (z[id].length || nFl.get(b.id) >= MAX_FL + 3) return; rest.set(k, cap - 1); frei[id] = 0; z[id].push([b.id, f.n]); nFl.set(b.id, nFl.get(b.id) + 1); use[b.id].ids.push(id); use[b.id].weide++; return; }   /* 32-HOF: ganze Weide, 1 Platz */
    const schon = z[id].find(q => q[0] === b.id); if (!schon && !isMan(id, b) && (z[id].length >= MAX_HOF || nFl.get(b.id) >= MAX_FL)) return;   /* 32-FELD */ if (!schon && z[id].length && !isMan(id, b) && !teilOk(id, b)) return;   /* 32-FELD: verbunden = auch firmenübergreifend */   /* 32-FIRMA */
    const n = Math.min(cap, frei[id], wie == null ? 1e9 : wie); if (n <= 0) return; rest.set(k, cap - n); frei[id] -= n;
    if (schon) schon[1] += n; else { z[id].push([b.id, n]); nFl.set(b.id, nFl.get(b.id) + 1); use[b.id].ids.push(id); } use[b.id][f.typ] += n; };
  // 1. Wer schon zugeteilt ist, bleibt es (höchstens so viel wie bisher) – kein tägliches Springen
  for (const id of ids) for (const q of prior[id] || []) { const c = cand[id].find(x => x.b.id === q[0]); if (c) nimm(id, c.b, q[1]); }
  // 2. Rest: näher vor weiter, der nächste Betrieb nimmt, was übrig ist (Teilen)
  for (const id of ids) for (const c of cand[id]) nimm(id, c.b);
  // 3. 32-FELD: verbundener Hof auf einem schon voll bestellten Feld hilft mit seiner freien Kapazität (mehr Ertrag, bis +25 %) – der bisherige Hof verliert nichts
  const hilf = {}; for (const id of ids) { const f = FL().get(id); if (f.typ !== 'feld' || frei[id] > 0) continue; for (const q of cand[id]) { if (!isMan(id, q.b) || z[id].some(x => x[0] === q.b.id)) continue; const k = q.b.id + 'feld', cap = rest.get(k) || 0, h = Math.min(cap, f.n - (hilf[id] || []).reduce((a, x) => a + x[1], 0)); if (h <= 0) continue; rest.set(k, cap - h); (hilf[id] = hilf[id] || []).push([q.b.id, h]); use[q.b.id].feld += h; if (!use[q.b.id].ids.includes(id)) use[q.b.id].ids.push(id); } }
  H.z = z; C = { S, key, z, use, farms, frei, cand, hilf, man }; return C; }

// Anteil einer Fläche, der bestellt wird (0…1) – für sim.js flEcoDay / flGewinn. Während des Bestandsschutzes gilt die alte Regel (irgendein Hof ≤ 8 Felder = voll).
const bonus = (c, id, f) => 0.25 * Math.min(1, ((c.hilf && c.hilf[id]) || []).reduce((a, q) => a + q[1], 0) / Math.max(1, f.n));   // 32-FELD: Helfer-Hof
function anteil(id) { const c = rechne(); if (!c) return null; const f = FL().get(id); if (!f || f.typ !== 'feld') return 1; const S = St(), n = (c.z[id] || []).reduce((a, q) => a + q[1], 0), neu = f.n ? n / f.n : 0;
  if (S.hofF.schutz && S.day < S.hofF.schutz && neu < 1 && c.farms.some(b => b.t === 'hof' && dist(id, b) <= WEIT)) return 1 + bonus(c, id, f);
  return Math.max(0, Math.min(1, neu)) + (neu >= 1 ? bonus(c, id, f) : 0); }
const neuAnteil = id => { const c = rechne(), f = FL().get(id); if (!c || !f || !f.n) return 0; return Math.min(1, (c.z[id] || []).reduce((a, q) => a + q[1], 0) / f.n); };
// Himmelsrichtung auf dem Bildschirm (oben = Nord) von Punkt a nach b – macht gleichnamige Felder/Höfe unterscheidbar („Feld Ost“, „Kleiner Hof West“)
const RICHT = { de: ['Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest', 'Nord', 'Nordost'], en: ['East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest', 'North', 'Northeast'] };
const richtung = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, sx = dx - dy, sy = dx + dy, R = en() ? RICHT.en : RICHT.de; return R[(Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) + 8) % 8]; };   // Bildschirm-Winkel (iso: sy doppelt gewichtet)
const mitteB = b => [b.x + 1.5, b.y + 1.5];
const flName = (id, b) => { const I = SIM.flInfo && SIM.flInfo(id); if (!I) return '?'; const f = FL().get(id); if (f && f.name) return I.name; const m = FL().mittelpunkt(id); if (!m) return I.name;
  if (b) { const h = mitteB(b); return I.name + ' ' + richtung(h[0], h[1], m[0], m[1]); } return I.name; };
const bName = b => { try { return SIM.bn(b); } catch (e) { return b.t; } };
const farbe = b => { const c = rechne(); const i = c ? c.farms.indexOf(b) : -1; return FARB[(i < 0 ? 0 : i) % FARB.length]; };

// Flächen-Karte (flaechen-ui.js): Zeilen „Bestellt von …“, Brach-Rest, Ertrag
function flZeilen(id, I) { const c = rechne(); if (!c || !I) return null; const f = FL().get(id); if (!f || (f.typ !== 'feld' && f.typ !== 'weide')) return null;
  const S = St(), z = c.z[id] || [], n = z.reduce((a, q) => a + q[1], 0), out = [];
  const m = FL().mittelpunkt(id) || [f.cx, f.cy], hb = z.map(q => S.b.find(x => x.id === q[0])), dop = hb.some((b, i) => b && hb.some((c, j) => j !== i && c && bName(c) === bName(b)));
  const liste = z.map((q, i) => { const b = hb[i]; return (b ? bName(b) + (dop ? ' ' + richtung(m[0], m[1], ...mitteB(b)) : '') : '?') + ' ' + q[1] + (z.length > 1 ? ' (' + Math.round(q[1] / f.n * 100) + '\u00a0%)' : '') + (b && (c.man[id] || []).includes(b.id) ? T('h32_vb') : ''); }).join(' · ');   /* 32-FELD */
  if (f.typ === 'weide') { out.push(z.length ? T('h2_wVon', { l: z.map((q, i) => hb[i] ? bName(hb[i]) : '?').join(' · ') }) : T('h2_wKein')); if (I.ertrag) out.push(T('h2_ertrag', { n: fmt(I.ertrag) })); return out; }   /* 32-HOF: ganze Weide je Hof */
  const a = anteil(id);
  if (!z.length && a <= 0) { out.push(T('h2_kein')); return out; }
  if (z.length) out.push(T('h2_flVon', { l: liste }));
  { const hl = (c.hilf && c.hilf[id]) || []; if (hl.length) out.push(T('h32_hilft', { l: hl.map(q => { const b = S.b.find(x => x.id === q[0]); return b ? bName(b) : '?'; }).join(' · '), p: Math.round(bonus(c, id, f) * 100) })); }   /* 32-FELD */
  if (n < f.n) { if (a >= 1) out.push(T('h2_alt', { d: S.hofF.schutz })); else out.push(T('h2_brach', { n: f.n - n })); }
  if (n < f.n && z.length) { const h0 = S.b.find(x => x.id === z[0][0]), al = S.hofF.alt32 && S.hofF.alt32[id], fr = h0 && (c.cand[id] || []).map(q => q.b).find(b => b.t === 'hof' && !z.some(q => q[0] === b.id) && !(al && al.includes(b.id)) && !(window.FIRMEN && FIRMEN.gleich && FIRMEN.gleich(h0, b))); if (fr) out.push(T('h32_firma', { b: bName(fr) })); }   /* 32-FIRMA */
  out.push(T('h2_ertrag', { n: fmt(I.ertrag * a) })); return out; }

// Hof-/Stall-Karte (G.buildingInfo): „Bestellt 36/49 Felder“, Ausbau-Hinweis
function hofZeilen(b) { const c = rechne(); if (!c || !istHalter(b) || b.closed) return []; const u = c.use[b.id]; if (!u) return []; const out = [], S = St();
  const nm = ids => { const seen = {}; return ids.map(id => { let n = flName(id, b); seen[n] = (seen[n] || 0) + 1; if (seen[n] > 1) n += ' ' + seen[n]; return n + ' ' + ((c.z[id] || []).find(q => q[0] === b.id) || [0, 0])[1]; }).join(' · '); };
  const fid = u.ids.filter(id => FL().get(id).typ === 'feld'), wid = u.ids.filter(id => FL().get(id).typ === 'weide');
  if (b.t === 'hof') { const cf = capOf(b, 'feld'); out.push(T('h2_hofZ', { n: u.feld, c: cf }) + (u.feld >= cf ? T('h2_voll') : '') + (fid.length ? ': ' + nm(fid) : ''));
    { const tl = window.TIERE && TIERE.hofZeilen ? TIERE.hofZeilen(b, wid, wPl(b)) : null; if (tl) out.push(...tl); else if (wid.length) out.push(T('h2_wieseZ', { n: u.weide, c: wPl(b) }) + ': ' + nm(wid)); }   /* 32-HOF: Weiden mit Herde, Stallkühe */
    if (!fid.length && !wid.length && out.length === 1) out[0] = T('h2_leer');
    const brach = fid.reduce((a, id) => a + (c.frei[id] || 0), 0) + FL().liste('feld').filter(id => !(c.z[id] || []).length && dist(id, b) <= WEIT).reduce((a, id) => a + FL().get(id).n, 0);
    if (brach > 0 && (b.lv || 1) < 4) out.push(T('h2_aus', { l: (b.lv || 1) + 1, c: CAP[b.lv || 1], a: cf, b: brach }));
    if (brach > 0 && S.hofF.schutz && S.day < S.hofF.schutz) out.push(T('h2_alt', { d: S.hofF.schutz })); }
  else { const cw = capOf(b, 'weide'); out.push(wid.length ? T('h2_stallZ', { n: u.weide, c: cw }) + (u.weide >= cw ? T('h2_voll') : '') + ': ' + nm(wid) : T('h2_leer')); }
  return out; }

// ---------- Bau-Schatten: Hof/Stall – welche Flächen er nutzt/behält/verliert; Verschieben – Weg-Zeile ----------
let GK = { k: '', v: null };
function ghostFl(g) { if (!on() || !g || (g.t !== 'hof' && g.t !== 'dairyfarm')) return null; const c = rechne(); if (!c) return null; const k = g.t + g.x + ',' + g.y + '|' + c.key; if (GK.k === k) return GK.v;
  const mb = SIM.movingB, nutzt = [], verl = [];
  for (const id of FL().liste()) { const f = FL().get(id); if (!f || !passt({ t: g.t }, f.typ)) continue; const inR = FL().abstand(id, g.x, g.y, 3, 3) <= WEIT;
    if (inR) nutzt.push(id); else if (mb && mb.t === g.t && (c.z[id] || []).some(q => q[0] === mb.id)) verl.push(id); }
  GK = { k, v: { nutzt, verl, mov: !!(mb && mb.t === g.t), alt: mb && mb.t === g.t ? (c.use[mb.id] || { ids: [] }).ids : [] } }; return GK.v; }
let AK = { k: '', n: 0 };
function lines(g, out) { if (!on() || !g) return; const ui = window.ui;
  try { if (SIM.relocating && SIM.movingB && SIM.movingB.t === g.t) { const w = ui && ui.wegW;
      if (w && w.plan) out.push(['', T('h1_weg', { n: w.plan.tiles.length, w: fmt(w.plan.cost) }) + (w.plan.baeume ? T('h1_baum', { n: w.plan.baeume }) : '')]);
      else if (w && w.warten) { const pz = w.planZuTeuer; out.push(['warn', pz ? T('h1_teuer', { w: fmt(pz.cost), f: fmt(SIM.moveCost() + pz.cost - St().gold) }) : T('h1_warten')]); }
      const k = g.x + ',' + g.y + ',' + SIM.rot + '|' + (SIM.occVer + "," + SIM.terVer); if (AK.k !== k) { AK = { k, n: stich(SIM.movingB, SIM.doorOf(SIM.movingB), SIM.doorOf(g)).length }; }
      if (AK.n) out.push(['', T('h1_alt', { n: AK.n })]); } } catch (e) { /* egal */ }
  const gf = ghostFl(g); if (!gf) return;
  const gb = { x: g.x, y: g.y }, nm = ids => ids.slice(0, 3).map(id => flName(id, gb)).join(', ') + (ids.length > 3 ? ' …' : '');
  if (gf.mov) { const beh = gf.nutzt.filter(id => gf.alt.includes(id)), neu = gf.nutzt.filter(id => !gf.alt.includes(id)), s = [];
    if (beh.length) s.push(T('h2_behaelt', { a: nm(beh) })); if (neu.length) s.push(T('h2_nutzt', { a: nm(neu) })); if (gf.verl.length) s.push(T('h2_verliert', { a: nm(gf.verl) }));
    if (s.length) out.push([gf.verl.length ? 'warn' : 'good', s.join(' · ')]); else out.push(['warn', T('h2_keins')]); }
  else out.push(gf.nutzt.length ? ['good', T('h2_nutzt', { a: nm(gf.nutzt) })] : ['warn', T('h2_keins')]); }

// ---------- 29-H1: alter Stichweg ----------
// Feldweg-Stich, der allein diesem Gebäude diente: vom alten Eingang aus Sackgassen-Feld für Sackgassen-Feld (nur Feldweg, nie Asphalt/Steg),
// Stopp an Abzweigung, Straße, fremdem Eingang oder Besonderheit. Höchstens 24 Felder.
function stich(b, alt, neu) { if (!on() || !alt) return []; const S = St(), MW = SIM.MW, MH = SIM.MH, ter = SIM.terrain, DIRT = 3;
  const isR = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && SIM.isRoad(x, y);
  const tabu = new Set(), mark = (x, y) => { for (const [a, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) tabu.add((y + c) * MW + x + a); };
  for (const o of S.b) { if (o === b || o.moving) continue; const d = SIM.DB(o); if (!d || d.decor || d.flat || d.paint) continue; const [x, y] = SIM.doorOf(o); mark(x, y); }
  if (neu) mark(neu[0], neu[1]);
  const BS = window.BESONDER, K3 = window.K3WELT, frei = (x, y) => { for (const [a, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + c; if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue; if (BS && BS.blocks && BS.blocks(X, Y)) return false; if (K3 && K3.at && K3.at(X, Y)) return false; } return true; };
  const weg = new Set(), out = [], q = [];
  for (const [a, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([alt[0] + a, alt[1] + c]);
  const grad = (x, y) => { let n = 0; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isR(x + a, y + c) && !weg.has((y + c) * MW + x + a)) n++; return n; };
  let guard = 0;
  while (q.length && out.length < ALT_MAX && guard++ < 200) { const [x, y] = q.shift(), k = y * MW + x; if (weg.has(k) || x < 0 || y < 0 || x >= MW || y >= MH) continue;
    if (ter[k] !== DIRT || tabu.has(k) || grad(x, y) > 1 || !frei(x, y)) continue;
    weg.add(k); out.push([x, y]); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isR(x + a, y + c)) q.push([x + a, y + c]); }
  return out; }
// nach dem Verschieben (sim.js moveMitWeg): Stich abräumen, gratis (road_remove kostet nichts)
function altWeg(alt, b) { if (!on() || !alt || !b) return 0; let n = 0; try { for (const [x, y] of stich(b, alt, SIM.doorOf(b))) if (SIM.paint('road_remove', x, y, true)) n++; } catch (e) { console.warn('altWeg', e); } return n; }

// ---------- Karte: Umriss der zugeordneten Flächen + gestrichelte Linie zum Hof (nur wenn Hof/Fläche gewählt oder Hof-Schatten) ----------
const RAND = new Map();   // id → { v, k: Kanten, p: Map(toScreen → { rand, fl }) } – Pfade einmal gebaut, je Bild nur gefüllt/gezogen
function pfade(id, toS) { const v = FL().version(id) + ':' + FL().gver; let r = RAND.get(id);
  if (!r || r.v !== v) { const MW = SIM.MW, set = new Set(FL().zellen(id)), k = [];
    for (const i of set) { const X = i % MW, Y = (i / MW) | 0; if (!set.has(i - MW)) k.push([X, Y, X + 1, Y]); if (!set.has(i + MW)) k.push([X, Y + 1, X + 1, Y + 1]); if (X === 0 || !set.has(i - 1)) k.push([X, Y, X, Y + 1]); if (X === MW - 1 || !set.has(i + 1)) k.push([X + 1, Y, X + 1, Y + 1]); }
    r = { v, k, c: [...set], p: new Map() }; RAND.set(id, r); }
  let q = r.p.get(toS); if (q) return q; const MW = SIM.MW, P = (x, y) => toS(x * 16, y * 16), rand = new Path2D(), fl = new Path2D();
  for (const e of r.k) { const a = P(e[0], e[1]), b = P(e[2], e[3]); rand.moveTo(a[0], a[1]); rand.lineTo(b[0], b[1]); }
  for (const i of r.c) { const X = i % MW, Y = (i / MW) | 0, a = P(X, Y), b = P(X + 1, Y), c = P(X + 1, Y + 1), d = P(X, Y + 1); fl.moveTo(a[0], a[1]); fl.lineTo(b[0], b[1]); fl.lineTo(c[0], c[1]); fl.lineTo(d[0], d[1]); fl.closePath(); }
  q = { rand, fl }; if (r.p.size > 3) r.p.clear(); r.p.set(toS, q); return q; }
function umriss(ctx, toS, cx, cy, id, col, dash, drauf) { const q = pfade(id, toS); ctx.save(); ctx.translate(-Math.round(cx), -Math.round(cy));   // drauf = zweiter Hof derselben Fläche: nur gestrichelt in seiner Farbe über den ersten
  if (!drauf) { ctx.globalAlpha = 0.16; ctx.fillStyle = col; ctx.fill(q.fl); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#1a1408'; ctx.lineWidth = 3; ctx.setLineDash([]); ctx.stroke(q.rand); }
  ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash(dash ? [4, 3] : []); ctx.stroke(q.rand); ctx.restore(); }
function linie(ctx, toS, cx, cy, b, id, col) { const m = FL().mittelpunkt(id); if (!m) return; const s0 = toS((b.x + 1.5) * 16, (b.y + 1.5) * 16), s1 = toS(m[0] * 16, m[1] * 16);
  const x0 = Math.round(s0[0] - cx) + 0.5, y0 = Math.round(s0[1] - cy) + 0.5, x1 = Math.round(s1[0] - cx) + 0.5, y1 = Math.round(s1[1] - cy) + 0.5;
  ctx.setLineDash([]); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#1a1408'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.setLineDash([]); ctx.fillStyle = '#1a1408'; ctx.fillRect(x1 - 3, y1 - 3, 7, 7); ctx.fillStyle = col; ctx.fillRect(x1 - 2, y1 - 2, 5, 5); }
function draw(ctx, toS, cx, cy, VW, VH, sel) { if (!on() || window.ALBUM_SAUBER) return; const ui = window.ui; let c = null;
  try { if (VB) { vbDraw(ctx, toS, cx, cy); return; }   /* 32-FELD */ const g = window.G.ghost;
    if (g && (g.t === 'hof' || g.t === 'dairyfarm')) { const gf = ghostFl(g); if (!gf) return; ctx.save(); for (const id of gf.nutzt) umriss(ctx, toS, cx, cy, id, '#9ff0a8', true); for (const id of gf.verl) umriss(ctx, toS, cx, cy, id, '#ffab98', true); ctx.restore(); return; }
    if (!ui || !ui.open) return;
    if (ui.open === 'binfo' && istHalter(sel)) { c = rechne(); const u = c && c.use[sel.id]; if (!u) return; const col = farbe(sel); ctx.save(); for (const id of u.ids) { umriss(ctx, toS, cx, cy, id, col, false); linie(ctx, toS, cx, cy, sel, id, col); } ctx.restore(); return; }
    if (ui.open === 'fl' && ui.flCur) { c = rechne(); const z = c && c.z[ui.flCur]; if (!z || !z.length) return; ctx.save(); for (const q of z) { const b = St().b.find(x => x.id === q[0]); if (!b) continue; const col = farbe(b), i = z.indexOf(q); umriss(ctx, toS, cx, cy, ui.flCur, col, i > 0, i > 0); linie(ctx, toS, cx, cy, b, ui.flCur, col); } ctx.restore(); } } catch (e) { /* nie das Bild stören */ }
}

// ---------- Tageswechsel: Brief von Rosie 5 Tage vor Ende des Bestandsschutzes, danach einmalige Ausgleichs-Kiste ----------
function verlust() { const c = rechne(true), S = St(), teile = []; let tag = 0, alt = 0;
  for (const id of FL().liste('feld')) { const f = FL().get(id); const hb = c.farms.find(b => b.t === 'hof' && dist(id, b) <= WEIT); if (!hb) continue; const e = FL().ertrag(id) / 4; alt += e; const a = neuAnteil(id); if (a < 1) { tag += e * (1 - a); teile.push(flName(id, hb) + ' ' + Math.round(f.n * (1 - a))); } }
  return { tag, alt, teile }; }
function tag() { if (!on()) return; const S = St(), H = ensure(); if (!H.schutz) return;
  if (!H.brief && S.day >= H.schutz - 5) { H.brief = 1; const v = verlust(); if (v.teile.length && G.post && G.post.add) G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: T('h2_briefT'), lines: [T('h2_brief1'), T('h2_brief2', { d: H.schutz, l: v.teile.slice(0, 4).join(', ') }), T('h2_brief3')] }); }
  if (S.day >= H.schutz) { const v = verlust(); H.schutz = 0; C.key = '';
    if (v.alt > 0 && v.tag > 0.1 * v.alt) { const g = Math.round(20 * v.tag); S.gold += g; if (G.post && G.post.add) G.post.add({ kind: 'info', who: 'Rosie Crane', key: 'rosi', title: T('h2_kisteT'), lines: [T('h2_kiste1', { g: fmt(g) })] }); } } }

// ---------- Haken ----------
const boot = () => { if (!window.G || !G.buildingInfo || !G.on || !window.SIM) return setTimeout(boot, 200);
  if (on()) { ensure(true); let s0 = St(); setInterval(() => { const s1 = St(); if (s1 && s1 !== s0) { s0 = s1; if (on()) ensure(true); } }, 1000); }   // neuer/geladener Stand ohne Neuladen der Seite
  if (!G.buildingInfo._h29) { const bi0 = G.buildingInfo; const f = function (b) { const o = bi0.apply(this, arguments); try { const bb = typeof b === 'object' ? b : G.S.b.find(x => x.id === b); if (o && istHalter(bb)) { const z = hofZeilen(bb); if (z.length) { o.lines = o.lines || []; o.lines.splice(Math.min(1, o.lines.length), 0, ...z); } } } catch (e) { console.warn('hof-felder info', e); } return o; };
    for (const k in bi0) f[k] = bi0[k]; f._h29 = 1; try { G.buildingInfo = f; } catch (e) { /* egal */ } }
  G.on('event', e => { if (!e) return; if (e.type === 'day') { try { tag(); } catch (er) { console.warn('hof-felder tag', er); } }
    if (e.type === 'moved' && window.ui && ui.endPlacing && !(window.ZUSAMMEN && ZUSAMMEN.fremd) /* 58-ZUSAMMEN */) setTimeout(() => { const g = window.G.ghost; if (g && e.b && g.t === e.b.t && !SIM.movingB) ui.endPlacing(); }, 0); });   // 29-H1: nach Verschieben über moveMitWeg Schatten weg (wie ui.js G.place-Haken)
  if (window.I18N) { Object.assign(I18N.de, TX.de); Object.assign(I18N.en, TX.en); } };
boot();

// ---------- 32-FELD: Hof-Bedarf beim Malen – reicht der Hof für das ganze neue Feld (bzw. einen Weide-Platz)? Sonst: welcher Hof, wie viele Stufen, was kostet es ----------
// cells = alle Zellen der künftigen Fläche [[x,y]…], gids = bestehende Flächen der Gruppe, n = künftige Größe. Rückgabe null = reicht; sonst { b, von, bis, kosten[], rest, gesperrt, kein }
const rdist = (cells, b) => { let best = 1e9; for (const [X, Y] of cells) { const dx = Math.max(0, b.x - X, X - (b.x + 2)), dy = Math.max(0, b.y - Y, Y - (b.y + 2)); if (dx + dy < best) best = dx + dy; } return best; };
const upInfo = b => { try { const I = G.buildingInfo(b), up = I && (I.actions || []).find(a => a.id === 'up'); return up || null; } catch (e) { return null; } };
function upKosten(b, von, bis) { const up = upInfo(b), L = G.BDEF[b.t] && G.BDEF[b.t].lvs; if (!up || !L || !L[von]) return null; const raw = L[von].upCost || 1, f = [1, 0.85, 0.75].reduce((p, q) => Math.abs(q - up.cost / raw) < Math.abs(p - up.cost / raw) ? q : p, 1), out = [up.cost];
  for (let l = von + 1; l < bis; l++) out.push(L[l] ? Math.round(L[l].upCost * f / 10) * 10 : 0); return out; }
function bedarf(typ, cells, gids, n) { const c = rechne(); if (!c || !cells || !cells.length) return null; const S = St(), gl = (a, b) => { try { return !!(window.FIRMEN && FIRMEN.gleich && FIRMEN.gleich(a, b)); } catch (e) { return false; } };
  const zug = new Map(); let schon = 0; for (const id of gids || []) for (const q of c.z[id] || []) { zug.set(q[0], (zug.get(q[0]) || 0) + q[1]); schon += q[1]; }
  const hs = c.farms.filter(b => passt(b, typ)).map(b => ({ b, d: rdist(cells, b) })).filter(q => q.d <= WEIT).sort((p, q) => (zug.has(q.b.id) - zug.has(p.b.id)) || (typ === 'weide' && p.b.t !== q.b.t ? (p.b.t === 'dairyfarm' ? -1 : 1) : 0) || p.d - q.d || p.b.id - q.b.id);
  if (!hs.length) return { kein: 1 };
  const frei = b => Math.max(0, capOf(b, typ) - ((c.use[b.id] || {})[typ] || 0)), voll = b => (c.use[b.id] || { ids: [] }).ids.length >= (typ === 'weide' ? MAX_FL + 3 : MAX_FL) && !zug.has(b.id);
  if (typ === 'weide') { if (schon || hs.some(q => frei(q.b) > 0 && !voll(q.b))) return null;   // ganze Weide = 1 Platz
    for (const { b } of hs) { if (voll(b) || (b.lv || 1) >= 4 || WPL[Math.min(3, b.lv || 1)] <= wPl(b)) continue; const k = upKosten(b, b.lv || 1, (b.lv || 1) + 1); if (!k) return { b, von: b.lv || 1, bis: (b.lv || 1) + 1, kosten: [], rest: 1, gesperrt: 1 }; return { b, von: b.lv || 1, bis: (b.lv || 1) + 1, kosten: k, rest: 0 }; }
    return { b: hs[0].b, rest: 1, gesperrt: 1 }; }
  const p = hs.find(q => !voll(q.b)); if (!p) return { b: hs[0].b, rest: n - schon, gesperrt: 1 }; const h = p.b;
  let avail = schon + frei(h); for (const q of hs.slice(0, MAX_HOF)) if (q.b !== h && !voll(q.b) && (zug.has(q.b.id) || gl(h, q.b))) avail += frei(q.b);   // 32-FIRMA: nur Höfe derselben Firma teilen
  const def = n - avail; if (def <= 0) return null; const von = h.lv || 1; let lv = von; while (lv < 4 && CAP[lv - 1] - capOf(h, 'feld') < def) lv++;
  const rest = Math.max(0, def - (CAP[lv - 1] - capOf(h, 'feld'))); if (lv === von) return { b: h, von, bis: von, kosten: [], rest };
  const k = upKosten(h, von, lv); return k ? { b: h, von, bis: lv, kosten: k, rest } : { b: h, von, bis: lv, kosten: [], rest: def, gesperrt: 1 }; }
// Ausführen: Hof Stufe für Stufe mit echtem Preis (Karte des Gebäudes), höchstens bis „bis“ und nur solange Geld reicht
function hofAusbau(B) { if (!B || !B.b || B.gesperrt) return 0; let k = 0; while ((B.b.lv || 1) < B.bis) { const up = upInfo(B.b), lv0 = B.b.lv || 1; if (!up || St().gold < up.cost) break; up.fn(); if ((B.b.lv || 1) === lv0) break; k++; } if (k) rechne(true); return k; }

// ---------- 32-FELD: „Feld verbinden“ / „Weide verbinden“ – Spieler hängt einen Hof von Hand an ein Feld in Reichweite (ein Stück in ≤ 8 Feldern genügt), auch firmenübergreifend ----------
// Gespeichert: S.hofF.man = { flId: [hofId, …] }. Alte Stände ohne man bleiben unverändert. Verbundener Hof nimmt freie Felder oder hilft auf vollen Feldern (+25 % Ertrag max.).
const manOf = id => { const H = ensure(); return (H && H.man && H.man[id]) || []; };
function kandidaten(b, typ) { const c = rechne(); if (!c || !b) return []; const out = [];
  for (const id of FL().liste(typ)) { if (dist(id, b) > WEIT) continue; if (typ === 'feld') { if (manOf(id).includes(b.id) || (c.z[id] || []).some(q => q[0] === b.id)) continue; out.push(id); }
    else { if ((c.z[id] || []).length) continue; out.push(id); } }
  if (typ === 'weide' && Math.max(0, capOf(b, 'weide') - ((c.use[b.id] || {}).weide || 0)) <= 0) return []; return out; }
function verbinden(bid, id) { const S = St(), H = ensure(), b = S.b.find(x => x.id === bid), f = FL().get(id); if (!b || !f || dist(id, b) > WEIT) return false; H.man = H.man || {}; const L = H.man[id] = H.man[id] || []; if (!L.includes(bid)) L.push(bid);
  if (f.typ === 'weide') { const z0 = H.z && H.z[id]; if (z0 && z0.length && z0[0][0] !== bid) return false; } rechne(true); return true; }
function loesen(id) { const H = ensure(); if (!H || !H.man || !H.man[id]) return false; delete H.man[id]; rechne(true); return true; }
// 47: Flächen, die schon an diesem Hof hängen (von selbst oder von Hand) – sonst hieß es beim Antippen fälschlich „nicht in Reichweite“
const haltVon = id => { const c = rechne(); return ((c && c.z[id]) || []).map(q => q[0]).concat(manOf(id)); };
const schonDa = (b, typ) => FL().liste(typ).filter(id => haltVon(id).includes(b.id));
let VB = null, vbBar = null;
function vbEnde() { VB = null; if (vbBar) vbBar.hidden = true; }
function vbStart(b, typ) { const S = St(), c = rechne(); if (typ === 'weide' && c && Math.max(0, capOf(b, 'weide') - ((c.use[b.id] || {}).weide || 0)) <= 0) { window.ui && ui.toast(T('h32_wvoll', { b: bName(b), n: wPl(b) })); return; }
  const k = kandidaten(b, typ); VB = { b, typ, k, da: schonDa(b, typ), nur: !k.length, t0: performance.now() };
  if (window.ui && ui.close) ui.close();
  if (!vbBar) { vbBar = document.createElement('div'); vbBar.id = 'kvbbar'; vbBar.innerHTML = '<span></span><button class="pri" type="button" data-m="1"></button><button class="ghost" type="button" data-a="1"></button>'; document.body.appendChild(vbBar);
    vbBar.querySelector('[data-a]').onclick = e => { e.stopPropagation(); vbEnde(); };
    vbBar.querySelector('[data-m]').onclick = e => { e.stopPropagation(); if (!VB) return; VB.mal = 1; VB.t0 = performance.now(); vbBar.hidden = true; try { ui._bm.pickTool(VB.typ === 'feld' ? 'feld' : 'weide'); } catch (er) { vbEnde(); } };   // Feld malen: Reichweite bleibt beim Malen sichtbar
    const st = document.createElement('style'); st.textContent = '#kvbbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 76px);z-index:21;display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;width:max-content;max-width:min(calc(100vw - 16px),720px);padding:8px 10px;background:linear-gradient(#fff6dc,#f1dcab);border:3px solid #8a5a2b;border-radius:12px;box-shadow:0 0 0 2px #5a3414;font-size:17px;color:#3a2410}#kvbbar[hidden]{display:none}#kvbbar span{flex:1 1 220px;min-width:0}#kvbbar button{flex:0 0 auto;min-height:44px;font-size:17px}#kvbbar button[hidden]{display:none}@media (orientation:landscape){#kvbbar{bottom:calc(env(safe-area-inset-bottom) + 10px)}}'; document.head.appendChild(st); }
  vbBar.querySelector('span').textContent = VB.nur && VB.da.length ? T(typ === 'feld' ? 'h47_alle' : 'h47_alleW', { l: [...new Set(VB.da.map(id => flName(id, b)))].join(', ') }) : VB.nur ? T(typ === 'feld' ? 'h32_keine2' : 'h32_keineW', { b: bName(b) }) : T(typ === 'feld' ? 'h32_modus' : 'h32_modusW', { b: bName(b) });
  const bm = vbBar.querySelector('[data-m]'); bm.hidden = !VB.nur; bm.textContent = T(typ === 'feld' ? 'h32_mal' : 'h32_malW'); vbBar.querySelector('[data-a]').textContent = T('h32_ab'); vbBar.hidden = false; }
// Antippen einer Fläche im Verbinden-Modus (ui.flInfo-Haken) → true = erledigt
function vbTipp(id) { if (!VB) return false; if (VB.mal) { vbEnde(); return false; } const { b, typ } = VB, f = FL().get(id);
  if (f && f.typ === typ && !VB.k.includes(id)) { const w = haltVon(id), o = w.includes(b.id) ? b : typ === 'weide' && w.length ? St().b.find(x => x.id === w[0]) : null; if (o) { window.ui && ui.toast(T(o === b ? 'h47_schon' : 'h47_fremd', { b: bName(o), f: flName(id, b) }), o === b); return true; } }
  if (!f || f.typ !== typ || !VB.k.includes(id)) { window.ui && ui.toast(T('h32_nicht', { b: bName(b) })); return true; }
  if (verbinden(b.id, id)) { vbEnde(); window.ui && ui.toast(T(typ === 'feld' ? 'h32_ok' : 'h32_okW', { b: bName(b), f: flName(id, b) }), true); window.SND && SND.play && SND.play('klick'); return false; }
  vbEnde(); return false; }
// Reichweite (≤ 8 Felder um den Hof, Achteck) + Kandidaten gelb
function vbDraw(ctx, toS, cx, cy) { if (VB.mal && performance.now() - VB.t0 > 800 && !(window.G && (G.tool === 'feld' || G.tool === 'weide'))) { vbEnde(); return; } const b = VB.b, x0 = b.x, y0 = b.y, x1 = b.x + 3, y1 = b.y + 3, W = WEIT + 1, P = [[x0 - W + 1, y0], [x0, y0 - W + 1], [x1, y0 - W + 1], [x1 + W - 1, y0], [x1 + W - 1, y1], [x1, y1 + W - 1], [x0, y1 + W - 1], [x0 - W + 1, y1]];
  ctx.save(); ctx.translate(-Math.round(cx), -Math.round(cy)); ctx.beginPath(); P.forEach((q, i) => { const p = toS(q[0] * 16, q[1] * 16); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath();
  ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.globalAlpha = 0.95; ctx.setLineDash([6, 4]); ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffd84a'; ctx.stroke(); ctx.restore();
  for (const id of VB.da) if (FL().get(id)) { umriss(ctx, toS, cx, cy, id, '#7fd86a', false); linie(ctx, toS, cx, cy, b, id, '#7fd86a'); }   // 47: schon verbunden = grün
  for (const id of VB.k) { umriss(ctx, toS, cx, cy, id, '#ffe24a', false); linie(ctx, toS, cx, cy, b, id, '#ffe24a'); } }
// Hof-Karte: Knöpfe „Feld verbinden“ / „Weide verbinden“ mit Ketten-Symbol direkt unter der Bestellt-Zeile – immer da (auch ohne Feld in Reichweite)
const KETTE = '<svg viewBox="0 0 16 10" width="32" height="20" aria-hidden="true" style="shape-rendering:crispEdges;flex:0 0 auto"><path d="M2 2h4v1h1v4h-1v1h-4v-1h-1v-4h1z M3 4v2h2v-2z" fill="#5a3414"/><path d="M10 2h4v1h1v4h-1v1h-4v-1h-1v-4h1z M11 4v2h2v-2z" fill="#5a3414"/><path d="M6 4h4v2h-4z" fill="#c9a46a"/><path d="M2 2h4v1h-4z M10 2h4v1h-4z" fill="#a8743a"/></svg>';
function vbRow(b) { if (!on() || !window.ui || ui.open !== 'binfo') return; const bb = typeof b === 'object' ? b : St().b.find(x => x.id === b); if (!istHalter(bb) || bb.closed) return;
  const body = document.querySelector('#sheet .body') || document.getElementById('sheet'); if (!body) return; const old = body.querySelector('#kvbrow'); const z = hofZeilen(bb);
  let ref = null; if (z.length) for (const p of body.querySelectorAll('p')) if (p.textContent === z[0]) { ref = p; break; }
  if (!ref) { const ps = [...body.querySelectorAll('p')]; ref = ps.find(p => /Bestellt|Tills|Weiden|Pastures|Beweidet|Grazes|Feld in Reichweite|field in reach/.test(p.textContent)) || null; }
  if (!ref) return; if (old && old.previousElementSibling === ref) return; if (old) old.remove();
  const d = document.createElement('div'); d.id = 'kvbrow'; const knopf = (k, typ) => '<button type="button" class="ghost" data-vb="' + typ + '">' + KETTE + '<span>' + T(k) + '</span></button>';
  d.innerHTML = (bb.t === 'hof' ? knopf('h32_fv', 'feld') : '') + knopf('h32_wv', 'weide'); ref.after(d);
  for (const x of d.querySelectorAll('[data-vb]')) x.onclick = ev => { ev.stopPropagation(); if (ev.isTrusted && performance.now() - (ui._bt0 || 0) < 450) return; vbStart(bb, x.dataset.vb); };
  if (!document.getElementById('kvbst')) { const st = document.createElement('style'); st.id = 'kvbst'; st.textContent = '#kvbrow{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 6px}#kvbrow button{flex:1 1 40%;min-height:46px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:17px;border:2px solid #8a5a2b!important;background:linear-gradient(#fff8e2,#f3dfae)!important}#kvbrow button span{white-space:normal;line-height:1.1;text-align:left}@media (max-width:420px){#kvbrow button{font-size:15px;gap:5px;padding:4px 6px}}'; document.head.appendChild(st); } }
const boot32 = () => { if (!window.G || !G.buildingInfo || !window.ui || !ui.flInfo) return setTimeout(boot32, 250);
  if (!ui.flInfo._f32) { const f0 = ui.flInfo, f = function (id) { if (VB && vbTipp(id)) return; return f0.apply(this, arguments); }; f._f32 = 1; ui.flInfo = f; }
  if (!ui.binfo._f32) { const b0 = ui.binfo, f = function (b) { const r = b0.apply(this, arguments); try { vbRow(b); } catch (e) { /* nie die Karte stören */ } return r; }; for (const k in b0) f[k] = b0[k]; f._f32 = 1; ui.binfo = f; }
  if (window.I18N) { Object.assign(I18N.de, TX.de); Object.assign(I18N.en, TX.en); } };
boot32();

window.HOFFELD = { WPL, wPl, /* 32-HOF */ bedarf, hofAusbau, kandidaten, verbinden, loesen, manOf, vbStart, vbEnde, get vb() { return VB; }, /* 32-FELD */ rechne, anteil, flZeilen, hofZeilen, lines, stich, altWeg, draw, ghostFl, T, CAP, get z() { const c = rechne(); return c ? c.z : null; }, get use() { const c = rechne(); return c ? c.use : null; } };
})();
