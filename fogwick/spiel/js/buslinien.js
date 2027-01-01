// Fogwick 1985 – Stadtbus „echt“ (Paket 29-BUS): mehrere Linien, je Linie eigene Busse (kaufen + Betriebskosten), Probefahrt → fester Fahrplan,
// wartende Fahrgäste (sichtbar, Regenschirm), Ein-/Ausstieg, Fahrschein → Stadtkasse, Depot nachts, Lob/Murren (Vorwarnung, nie Strafe).   // 29-BUS
// Speicher: S.busnetz = { v, seq, h: {haltId: linienId}, linien: [{ id, farbe, busse, frei, key, plan: { r, off, arr, U, takt, start, lastJ }, laune, grund, st }] }
//   – nur wenn es Stadtbus-Halte gibt. Alte Stände: vorhandene Linie wird Linie 1 mit einem Bus (frei = Landesförderung: kein Kaufpreis, keine Betriebskosten).
// Halt 1 jeder Linie = Bushaltestelle (bushalt). Reihenfolge der Halte wie bisher (ab Halt 1 immer der nächste), kein Linien-Editor.
// Haken: k3-bus.js (Bus fahren/zeichnen/Karte → hier), wegzeit.js (WEG.setLines: Wartezeit je Linie nach Takt), render.js (// 29-BUS: figuren, draw, tapBuf), index.html.
// Laufzeit (nicht gespeichert): RT je Linie (Halte, Busse, Fahrgäste des Tages). Busse stehen nach dem Laden an Halt 1 und nehmen die nächste Fahrt.
(() => {
'use strict';
if (!window.G || !window.SIM) return;
const T16 = 16, DAYSEC = SIM.DAY_SEC || 300, MPS = 1440 / DAYSEC;   // Spielminuten je Spielsekunde
const PREIS = 1, BUS_PREIS = 900, BUS_KOST = 30, MON = 4, CAP = 24, MAXBUS = 4, MAXLIN = 4, DWELL = 1;   // Fahrschein 1 G · Bus 900 G · 30 G/Monat · 24 Plätze
const OPEN = 5 * 60 + 40, START = 6 * 60, LAST = 22 * 60 + 30, ZU = 23 * 60 + 50;   // Bus aus dem Depot 05:40 · erste Abfahrt 06:00 · letzte Abfahrt ab Halt 1 22:30
const FARBEN = [['#d8443a', 'Rot', 'Red'], ['#2f6fd0', 'Blau', 'Blue'], ['#2f9a52', 'Grün', 'Green'], ['#8a4ac0', 'Violett', 'Purple'], ['#e07a24', 'Orange', 'Orange'], ['#1fa0a8', 'Türkis', 'Teal']];
const S = () => G.S;
const en = () => window.LANG === 'en';
const L2 = (de, enS) => en() ? enS : de;
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);
const toast = (s, minor) => { try { if (s && window.ui && ui.toast) ui.toast(s, minor); } catch (e) { /* egal */ } };
const fmtG = g => Math.round(g).toLocaleString(en() ? 'en' : 'de-AT');
const hh = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const hsh = n => { n = (n | 0) * 2654435761 >>> 0; n ^= n >>> 15; return n >>> 0; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ceil5 = v => Math.ceil(v / 5) * 5;
const TX = {
  linie: ['Linie {n}', 'Line {n}'], alle: ['alle {t} Min.', 'every {t} min'], busse1: ['1 Bus', '1 bus'], busseN: ['{n} Busse', '{n} buses'],
  naechste: ['Nächste Abfahrt {z} → {h}', 'Next departure {z} → {h}'], keine: ['Heute keine Abfahrt mehr (erste 06:00)', 'No more departures today (first 06:00)'],
  probe: ['Probefahrt läuft – danach steht der Fahrplan.', 'Test run under way – then the timetable is set.'], probeNacht: ['Probefahrt morgen früh, dann steht der Fahrplan.', 'Test run early tomorrow, then the timetable is set.'],
  luecke: ['Keine Straße zwischen {a} und {b} – der Bus wartet.', 'No road between {a} and {b} – the bus is waiting.'],
  warten: ['{n} warten hier', '{n} waiting here'], warten0: ['Niemand wartet gerade', 'Nobody waiting right now'],
  heute: ['Fahrgäste heute: {n} · Fahrschein {p}\u00a0G', 'Passengers today: {n} · fare {p}\u00a0G'],
  fahrplan: ['Fahrplan', 'Timetable'], zurueck: ['Zurück', 'Back'], hier: ['Abfahrten hier', 'Departures here'], halte: ['Halte', 'Stops'],
  plusBus: ['+ Bus ({g}\u00a0G) → alle {t} Min.', '+ Bus ({g}\u00a0G) → every {t} min'], minusBus: ['Bus abgeben (spart {g}\u00a0G/Monat)', 'Retire a bus (saves {g}\u00a0G/month)'],
  wechsel: ['Zu {l} wechseln', 'Move to {l}'], neu: ['Neue Linie ab hier ({g}\u00a0G)', 'New line from here ({g}\u00a0G)'],
  neuNein: ['Für eine neue Linie braucht {l} noch einen weiteren Halt.', '{l} needs one more stop before a new line can start here.'],
  maxL: ['Mehr als {n} Linien passen nicht in die Stadt.', 'The town can’t take more than {n} lines.'],
  frei: ['Bus 1 fährt mit Landesförderung (keine Kosten).', 'Bus 1 runs on a state grant (no costs).'],
  kosten: ['Betrieb: {g}\u00a0G/Monat', 'Running costs: {g}\u00a0G/month'],
  gekauft: ['{l}: neuer Bus – jetzt alle {t} Min.', '{l}: new bus – now every {t} min'], abgegeben: ['{l}: ein Bus weniger – alle {t} Min.', '{l}: one bus fewer – every {t} min'],
  neuL: ['{l} angelegt – Probefahrt folgt.', '{l} created – test run follows.'], gewechselt: ['{h} gehört jetzt zu {l} – Probefahrt folgt.', '{h} now belongs to {l} – test run follows.'],
  aufgeloest: ['{l} aufgelöst, Bus verkauft (+{g}\u00a0G).', '{l} closed, bus sold (+{g}\u00a0G).'],
  planFertig: ['{l}: Probefahrt fertig – Bus fährt alle {t} Min.', '{l}: test run done – bus runs every {t} min'],
  geld: ['Dafür fehlen {g}\u00a0G.', 'You need {g}\u00a0G more.'],
  lob: ['Lob von den Fahrgästen: {l} ist pünktlich und fährt oft.', 'Praise from passengers: {l} is punctual and frequent.'],
  vorTakt: ['Vorwarnung: An {l} wird gemurrt – nur alle {t} Min. Ein zweiter Bus halbiert den Takt.', 'Heads-up: grumbling on {l} – only every {t} min. A second bus halves the wait.'],
  vorSpaet: ['Vorwarnung: {l} ist oft zu spät (Ø {m} Min.). Staus oder zu lange Linie?', 'Heads-up: {l} is often late (avg {m} min). Traffic jams or line too long?'],
  vorVoll: ['Vorwarnung: {l} ist voll, {n} Leute blieben stehen. Ein zweiter Bus hilft.', 'Heads-up: {l} is full, {n} people were left behind. A second bus helps.'],
  wieder: ['{l}: Die Fahrgäste sind wieder zufrieden.', '{l}: passengers are happy again.'],
  stLob: ['Stimmung: Lob – pünktlich und oft', 'Mood: praise – punctual and frequent'], stOk: ['Stimmung: zufrieden', 'Mood: content'],
  stWarn: ['Stimmung: Vorwarnung – {g}', 'Mood: heads-up – {g}'], stMurr: ['Stimmung: Murren – {g} (keine Strafe)', 'Mood: grumbling – {g} (no penalty)'],
  gTakt: ['Takt zu lang', 'too infrequent'], gSpaet: ['oft zu spät', 'often late'], gVoll: ['Bus zu voll', 'bus too full'],
  depot: ['Nachts im Depot an Halt 1.', 'At night in the depot at stop 1.'], takt: ['Takt', 'Interval'],
  l_fahr: ['Stadtbus-Fahrscheine', 'Town bus fares'], l_kost: ['Stadtbus-Betrieb', 'Town bus running costs'], l_kauf: ['Stadtbus kaufen', 'Town bus purchase'],
};
const tx = (k, v) => { const o = TX[k]; return o ? fill(en() ? o[1] : o[0], v) : k; };
try { if (window.I18N) { I18N.de.s_l_busfahr = TX.l_fahr[0]; I18N.en.s_l_busfahr = TX.l_fahr[1]; I18N.de.s_l_buskost = TX.l_kost[0]; I18N.en.s_l_buskost = TX.l_kost[1]; I18N.de.s_l_buskauf = TX.l_kauf[0]; I18N.en.s_l_buskauf = TX.l_kauf[1]; } } catch (e) { /* egal */ }
const led = (k, v) => { try { const L = S().ledger; if (!L) return; L.today[k] = (L.today[k] || 0) + v; L.month[k] = (L.month[k] || 0) + v; } catch (e) { /* egal */ } };

// ---------- Netz (gespeichert) ----------
const N = () => { const s = S(); return s && s.busnetz && s.busnetz.v ? s.busnetz : null; };
const bushalt = () => { const s = S(); return s && s.b ? s.b.find(b => b.t === 'bushalt') : null; };
const halteAlle = () => { const s = S(); return s && s.b ? s.b.filter(b => b.t === 'stadtbus') : []; };
const lineById = id => { const n = N(); return n ? n.linien.find(L => L.id === id) || null : null; };
const lineOf = b => { const n = N(); if (!n || !b) return null; return b.t === 'stadtbus' ? lineById(n.h[b.id]) : null; };
const lname = L => tx('linie', { n: L.id });
const door = b => { try { return SIM.doorOf(b); } catch (e) { return [b.x, b.y + 1]; } };
const md = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
let sig = '', netV = 0;
function sync(force) {
  const s = S(); if (!s || !s.b) return;
  const H = halteAlle(), b1 = bushalt(), sg = (b1 ? b1.id + '@' + b1.x + ',' + b1.y : '-') + '|' + H.map(b => b.id + '@' + b.x + ',' + b.y + ',' + (b.r || 0)).join(';');
  if (!force && sg === sig) return; sig = sg;
  if (!H.length && !s.busnetz) { RT.clear(); return; }
  if (!s.busnetz || !s.busnetz.v) s.busnetz = { v: 1, seq: 0, h: {}, linien: [] };
  const n = s.busnetz, ids = new Set(H.map(b => b.id));
  for (const k in n.h) if (!ids.has(+k)) delete n.h[k];
  if (!n.linien.length && H.length) { n.seq = 1; n.linien.push({ id: 1, farbe: 0, busse: 1, frei: 1, key: '', plan: null, laune: 0, st: null }); }   // alte Linie / erstes Paar → Linie 1, Bus gratis (Landesförderung)
  for (const b of H) if (!lineById(n.h[b.id])) {   // neuer Halt → Linie des nächsten Halts (sonst Linie 1)
    let best = null, bd = 1e9; const d0 = door(b); for (const o of H) { if (o === b || !lineById(n.h[o.id])) continue; const d = md(d0, door(o)); if (d < bd) { bd = d; best = o; } }
    n.h[b.id] = best ? n.h[best.id] : n.linien[0].id; }
  for (const L of n.linien.slice()) if (!H.some(b => n.h[b.id] === L.id)) { const back = (L.busse - (L.frei ? 1 : 0)) * BUS_PREIS; n.linien.splice(n.linien.indexOf(L), 1); RT.delete(L.id); if (back > 0) { s.gold += back; led('s_l_buskauf', back); } if (L.frei && n.linien.length && !n.linien.some(o => o.frei)) n.linien[0].frei = 1; if (n.linien.length && back > 0) toast(tx('aufgeloest', { l: lname(L), g: fmtG(back) })); }
  for (const L of n.linien) { const R = rt(L), halte = ordnen(L), key = halte.map(b => b.id).join(','); R.halte = halte; R.doors = halte.map(door);
    if (L.key !== key) { L.key = key; L.plan = null; L.luecke = null; for (const bu of R.busse) busReset(bu); R.trips = []; R.rDirty = 1; } }
  netV++; ridersAll = 1; try { window.WEG && WEG.rebuild && WEG.rebuild(); } catch (e) { /* egal */ }
}
// Reihenfolge wie WEG.lineOrder: ab Halt 1 (Bushaltestelle) immer der nächste Halt (Luftlinie der Türen)
function ordnen(L) { const n = N(), b1 = bushalt(), rest = halteAlle().filter(b => n.h[b.id] === L.id), out = b1 ? [b1] : [];
  if (!out.length && rest.length) out.push(rest.shift());
  while (rest.length) { const z = door(out[out.length - 1]); let bi = 0, bd = 1e9; for (let i = 0; i < rest.length; i++) { const d = md(door(rest[i]), z); if (d < bd) { bd = d; bi = i; } } out.push(rest.splice(bi, 1)[0]); }
  return out; }
// Fahrplan aus den gemessenen Teilstrecken (r[q] Spielminuten, Pendel 1 → … → n → … → 1)
function planBau(L, r) { const n = r.length / 2 + 1, last = 2 * n - 2, off = [0], arr = [0];
  for (let q = 0; q < last; q++) { arr[q + 1] = off[q] + Math.ceil(r[q] * 1.15 + 0.5); off[q + 1] = arr[q + 1] + DWELL; }
  L.plan = { r: r.slice(), off, arr, U: arr[last] + 3, n, k: wegK(L, r) }; takt(L); }
// Maßstab WEG ↔ Uhr: WEG rechnet Wege in einem Anzeige-Maßstab (Auto 0,1 Min./Feld), der echte Bus braucht auf der Uhr länger.
// k = WEG-Fahrzeit der Linie / gemessene Fahrzeit → Wartezeit für WEG im selben Maßstab (Takt·k/4), sonst wäre der Bus nie „schneller“.
function wegK(L, r) { try { const W = window.WEG, R = rt(L), n = R.halte.length; if (!W || n < 2) return 0.15; let a = 0, b = 0;
  for (let q = 0; q < n - 1; q++) { const v = W.minutes(R.doors[q], R.halte[q + 1], { car: true, bus: false }); if (!v || v.min === Infinity) return 0.15; a += Math.max(0.5, v.min - 2) * 1.3; b += r[q] || 0; }
  return b > 0 ? Math.max(0.05, Math.min(1, a / b)) : 0.15; } catch (e) { return 0.15; } }
function takt(L) { const P = L.plan; if (!P) return; P.takt = Math.max(10, ceil5(P.U / Math.max(1, L.busse))); P.start = START;
  let lj = Math.max(0, Math.floor((LAST - START) / P.takt)); while (lj > 0 && START + lj * P.takt + P.U > ZU) lj--; P.lastJ = lj; }
const posStop = (q, n) => q < n ? q : 2 * n - 2 - q;
const dep = (P, j, q) => P.start + j * P.takt + P.off[q];

// ---------- Laufzeit ----------
const RT = new Map(); let ridersAll = 1;
function rt(L) { let R = RT.get(L.id); if (!R) RT.set(L.id, R = { halte: [], doors: [], busse: [], trips: [], done: new Set(), wait: new Map(), rDirty: 1, st: { n: 0, late: 0, lateN: 0, stehen: 0 } }); return R; }
function busReset(bu) { const VK = window.VERKEHR; if (bu.c && VK) try { VK.weg(bu.c); } catch (e) { /* egal */ } bu.ph = 'depot'; bu.c.hid = 1; bu.load = []; bu.pr = null; bu.tw = 0; }
function busseAbgleich(L, R) { while (R.busse.length < L.busse) { const bu = { k: R.busse.length, c: { x: 0, y: 0, dir: 0, r: 0, neg: false, vf: 2.2, hid: 1, k3bus: 1, linie: L.id }, ph: 'depot', q: 0, j: 0, load: [], pr: null, tw: 0 }; R.busse.push(bu); }
  while (R.busse.length > L.busse) { const bu = R.busse.pop(); for (const tr of bu.load) { tr.on = 0; tr.fertig = 1; } busReset(bu); } }
const minute = () => S().time * 1440;
// Park-Plätze an Halt 1: Straßenfelder um die Tür (je Bus einer, damit sich Busse verschiedener Linien nicht überdecken)
let slotK = '', slots = [];
function slotOf(idx) { const VK = window.VERKEHR, b1 = bushalt(); if (!VK || !b1) return null; const k = SIM.terVer + ':' + b1.id;
  if (slotK !== k) { slotK = k; slots = []; const d = door(b1), cand = [];
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = d[0] + dx, y = d[1] + dy; let r = null; try { r = SIM.isRoad ? (SIM.isRoad(x, y) ? 1 : 0) : 1; } catch (e) { r = 0; } if (!r) continue; cand.push([Math.abs(dx) + Math.abs(dy), x, y]); }
    cand.sort((a, b) => a[0] - b[0]); for (const c of cand) { if (slots.length >= 8) break; let p = null; try { p = VK.spurPunkte(VK.pfad(c[1], c[2], c[1], c[2])); } catch (e) { p = null; } if (p && p[0]) slots.push(p[0]); } }
  return slots.length ? slots[idx % slots.length] : null; }
function globIdx(L, bu) { let i = 0; for (const o of N().linien) { if (o === L) return i + bu.k; i += o.busse; } return bu.k; }
function parken(L, bu, posOnly) { const p = slotOf(globIdx(L, bu)); const R = rt(L); if (p) { bu.c.x = p[0]; bu.c.y = p[1]; } else if (R.doors[0]) { bu.c.x = R.doors[0][0] * T16 + 8; bu.c.y = R.doors[0][1] * T16 + 8; } if (!posOnly) bu.c.hid = 0; }
function fahre(bu, dt) { const VK = window.VERKEHR; let rest = dt, g = 0; while (rest > 1e-6 && g++ < 40) { const d = Math.min(0.2, rest); let f = false; try { f = VK.schritt(bu.c, d); } catch (e) { f = true; } rest -= d; if (f) return true; } return false; }
function losFahren(L, R, bu, q, n) { const VK = window.VERKEHR; const a = R.doors[posStop(q, n)], z = R.doors[posStop(q + 1, n)]; if (!a || !z) return false;
  const pa = bu.c.hid ? null : [bu.c.x, bu.c.y], pb = posStop(q + 1, n) === 0 ? slotOf(globIdx(L, bu)) : null;
  const ok = VK.los(bu.c, a, z, pa, pb, { vor: 1 }); if (ok) { bu.c.hid = 0; L.luecke = null; } else L.luecke = [posStop(q, n), posStop(q + 1, n)]; return ok; }
function naechsteFahrt(L, bu, m) { const P = L.plan; if (!P) return -1; for (let j = bu.k; j <= P.lastJ; j += L.busse) if (dep(P, j, 0) >= m - 0.5) return j; return -1; }

function busStep(L, R, bu, dt, m) {
  const n = R.halte.length, last = 2 * n - 2, P = L.plan, VK = window.VERKEHR;
  if (n < 2 || !VK) { if (!bu.c.hid) busReset(bu); return; }
  if (m >= ZU || m < OPEN) { if (bu.ph !== 'depot') { for (const tr of bu.load) { tr.on = 0; tr.fertig = 1; } busReset(bu); } return; }   /* 31-BUG: kein Aussteigen ohne Bus am Halt */ // Nacht: Depot (ausgeblendet an Halt 1)
  bu.tw -= dt;
  if (!P) {   // Probefahrt (Bus 1), andere Busse warten an Halt 1
    if (bu.k > 0 || m > LAST) { if (bu.ph === 'depot' || bu.c.hid) { bu.ph = 'park'; parken(L, bu); } return; }
    if (!bu.pr) { if (bu.ph === 'fahrt') return void (fahre(bu, dt) && (bu.ph = 'park')); bu.pr = { q: 0, t: 0, r: [], w: 1 }; bu.ph = 'probe'; parken(L, bu); }
    const pr = bu.pr;
    if (bu.ph === 'probe') { pr.w -= dt * MPS; if (pr.w > 0 || bu.tw > 0) return; if (losFahren(L, R, bu, pr.q, n)) { bu.ph = 'probeF'; pr.t = 0; } else bu.tw = 3; return; }
    if (bu.ph === 'probeF') { pr.t += dt * MPS; if (fahre(bu, dt) || pr.t > 600) { pr.r[pr.q] = pr.t; pr.q++; pr.w = DWELL; bu.ph = 'probe';
      if (pr.q >= last) { planBau(L, pr.r); bu.pr = null; bu.ph = 'park'; R.rDirty = 1; ridersAll = 1; try { window.WEG && WEG.rebuild && WEG.rebuild(); } catch (e) { /* egal */ } toast(tx('planFertig', { l: lname(L), t: L.plan.takt }), true); } } }
    return;
  }
  if (bu.ph === 'depot' || bu.ph === 'park' || bu.ph === 'probe' || bu.ph === 'probeF') {   // nächste eigene Fahrt suchen
    if (bu.ph === 'probeF' && !fahre(bu, dt)) return;
    const j = naechsteFahrt(L, bu, m); if (j < 0) { if (bu.ph !== 'depot') busReset(bu); return; }
    bu.j = j; bu.q = 0; bu.ph = 'warte'; if (bu.c.hid) parken(L, bu); bu.c.hid = 0; return;
  }
  if (bu.ph === 'warte') {
    const D = dep(P, bu.j, bu.q); if (D - m > P.U + P.takt) { busReset(bu); return; }   // Uhr zurückgestellt (nur Prüf-/Entwickler-Sprünge): neu an Halt 1
    if (m < D || bu.tw > 0) return;   // zu früh: wartet nach Fahrplan
    if (!losFahren(L, R, bu, bu.q, n)) { bu.tw = 3; return; }
    einsteigen(L, R, bu, m, D); bu.ph = 'fahrt'; return;
  }
  if (bu.ph === 'fahrt') {
    if (!fahre(bu, dt)) return;
    bu.q++; const s0 = posStop(bu.q, n);
    for (const tr of bu.load.slice()) if (tr.qz === bu.q) { bu.load.splice(bu.load.indexOf(tr), 1); tr.on = 0; tr.fertig = 1; aussteigen(R, tr, s0); }
    if (bu.q >= last) { for (const tr of bu.load) { tr.on = 0; tr.fertig = 1; } bu.load = []; const j = bu.j + L.busse;
      if (j <= P.lastJ) { bu.j = j; bu.q = 0; bu.ph = 'warte'; } else busReset(bu); return; }
    bu.ph = 'warte';
  }
}

// ---------- Fahrgäste ----------
// Wer fährt? (Entscheidung Haupt-Chat, // 29-BUS) Alle Wege zählen: Arbeit, Schule, Einkauf/Arzt/Freizeit, Besuch.
//  – mit Auto: nur wenn der Bus schneller ist als das Auto · – ohne Auto: Fußweg > 8 Min. und Bus ≤ 1,3× Fußweg (inkl. Warten);
//    Rentner, Schüler, Jugendliche, Arme: ab 6,5 Min. und ≤ 1,45×; knapp darunter nur bei Regen/Schnee (Entscheidung beim Losgehen).
//  Fahrschein 1 G (Schüler/Kinder frei). Einmal je Tag / nach Netz-Änderung, in Häppchen (≤ 2,5 ms je Bild).
let rq = null, rqT = 0;
function ridersStart() { const s = S(); rq = { i: 0, P: s.people.slice(), out: new Map(), E: zielListe() }; ridersAll = 0; }
function zielListe() { const out = []; for (const b of S().b) { if (b.closed) continue; const d = SIM.DB(b); if (!d || d.decor || d.flat || d.land) continue; if (d.cat === 'shops' || d.cat === 'food' || d.cat === 'fun' || d.arzt || d.kirche || d.apo || d.buch || d.post) out.push(b); } return out; }
const istArm = p => (p.geld || 0) < 150;
function faehrt(p, h, z) {   // 0 nein · 1 ja · 2 nur bei Regen/Schnee
  const W = window.WEG; let bus = Infinity, walk = Infinity;
  try { bus = W.busOnly(h, z); } catch (e) { return 0; } if (!isFinite(bus)) return 0;
  if (window.__BUS29_ALLE) return 1;   // nur Prüfbilder
  if (p.auto) { let car = Infinity; try { car = W.minutes(h, z, { car: true, bus: false }).min; } catch (e) { /* egal */ } return bus < car - 0.5 ? 1 : 0; }
  try { walk = W.minutes(h, z, { car: false, bus: false }).min; } catch (e) { return 0; }
  const pref = p.role === 'rentner' || p.role === 'schueler' || (p.age || 30) < 20 || istArm(p), thr = pref ? 6.5 : 8, fac = pref ? 1.45 : 1.3;
  if (!isFinite(walk)) return 1; if (bus > walk * fac) return 0;
  return walk > thr ? 1 : walk > thr - 2.5 ? 2 : 0;
}
function ridersStep() {
  if (!rq) return; const n = N(), W = window.WEG; if (!n || !W) { rq = null; return; }
  const t0 = performance.now(), Ls = n.linien.filter(L => L.plan && rt(L).halte.length >= 2), tag = S().day | 0;
  const add = (p, hb, zb, k, wo, wb, frei) => {
    if (!hb || !zb || hb === zb) return; const f = faehrt(p, hb, zb); if (!f) return;
    const dh = door(hb), dj = door(zb); let best = null, bc = 1e9;
    for (const L of Ls) { const D = rt(L).doors; let a = 0, z = 0, da = 1e9, dz = 1e9; for (let i = 0; i < D.length; i++) { const x = md(D[i], dh), y = md(D[i], dj); if (x < da) { da = x; a = i; } if (y < dz) { dz = y; z = i; } } if (a !== z && da + dz < bc) { bc = da + dz; best = [L, a, z]; } }
    if (!best) return; if (!rq.out.has(best[0].id)) rq.out.set(best[0].id, []);
    rq.out.get(best[0].id).push({ p, a: best[1], z: best[2], wo, wb, k, rg: f === 2 ? 1 : 0, zb: zb.id, hb: hb.id, frei }); };
  while (rq.i < rq.P.length && performance.now() - t0 < 2.5) {
    const p = rq.P[rq.i++]; if (!p || !p.home) continue; const h = SIM.bOf(p.home); if (!h) continue;
    const kind = p.role === 'schueler' || (p.age || 0) < 16, frei = kind ? 1 : 0, x = hsh(p.id), y = hsh(p.id * 31 + tag);
    if (!frei && (p.geld || 0) < PREIS) continue;
    if (p.job && !kind) add(p, h, SIM.bOf(p.job), 'j', 6 * 60 + 30 + x % 120, 16 * 60 + (x >>> 8) % 150, 0);   // Arbeit
    if (p.role === 'schueler') { let sb = null; try { sb = SIM.schoolFor(p); } catch (e) { sb = null; } if (sb && typeof sb !== 'object') sb = SIM.bOf(sb); if (sb) add(p, h, sb, 's', 7 * 60 + x % 45, 13 * 60 + (x >>> 8) % 150, 1); }   // Schule
    if ((p.age || 0) >= 12) { const q = p.role === 'rentner' ? 60 : p.job ? 20 : 45;   // Einkauf / Arzt / Freizeit / Besuch (je Tag ausgewürfelt)
      if (y % 100 < q) { let zb = null; if (y % 4 === 0 && p.rel) { try { const fr = Object.keys(p.rel).filter(k => p.rel[k] > 30); const op = fr.length ? SIM.personById(+fr[(y >>> 4) % fr.length]) : null; zb = op && op.home && op.home !== p.home ? SIM.bOf(op.home) : null; } catch (e) { zb = null; } }   // Besuch bei Freunden
        if (!zb && rq.E.length) zb = rq.E[(y >>> 6) % rq.E.length];
        const ab = p.job && !kind ? 17 * 60 + 30 + (y >>> 10) % 120 : (p.role === 'rentner' ? 7 * 60 + 30 : 13 * 60) + (y >>> 10) % 420, zu = ab + 60 + (y >>> 18) % 90;
        if (zu < 22 * 60) add(p, h, zb, 'e', ab, zu, frei); } }
  }
  if (rq.i >= rq.P.length) { const m = minute(); for (const L of Ls) tripsBau(L, rt(L), rq.out.get(L.id) || [], m); rq = null; }
}
function tripsBau(L, R, list, m) {
  const P = L.plan, n = R.halte.length, last = 2 * n - 2, alt = new Map(); for (const tr of R.trips) if (tr.on || tr.fertig) alt.set(tr.p.id + tr.w, tr);
  const trips = [];
  const mk = (e, a, z, W, w, zb) => { const qa = a < z ? a : last - a, qz = a < z ? z : last - z; let j = Math.ceil((W - P.start - P.off[qa]) / P.takt); if (j < 0) j = 0; if (j > P.lastJ) return;
    const o = alt.get(e.p.id + w); if (o) { trips.push(o); return; }
    const h = hsh(e.p.id * 7 + w.charCodeAt(0) + w.charCodeAt(1)); trips.push({ p: e.p, w, qa, qz, j, lead: 6 + h % 13, on: 0, fertig: 0, rg: e.rg, frei: e.frei, zb }); };
  for (const e of list) { mk(e, e.a, e.z, e.wo, e.k + 'o', e.zb); mk(e, e.z, e.a, e.wb, e.k + 'b', e.hb); }
  for (const tr of trips) tr.D = dep(P, tr.j, tr.qa);
  R.trips = trips.filter(tr => tr.on || tr.fertig || tr.D >= m - 0.5);   // schon abgefahrene Fahrten nicht nachträglich warten lassen
  R.trips_m = m; R.rDirty = 0;
}
function wartenRechnen(m) {
  const da = new Set(S().people), nass = (S().rainT || 0) > 0 || (S().snowT || 0) > 0;
  for (const [id, R] of RT) { R.wait.clear(); const L = lineById(id); if (!L || !L.plan) continue; const n = R.halte.length;
    for (const tr of R.trips) { if (tr.on || tr.fertig || m < tr.D - tr.lead) continue; if (m > tr.D + 120 || R.done.has(tr.j * 64 + tr.qa)) { tr.fertig = 1; continue; } if (!tr.p || !da.has(tr.p)) { tr.fertig = 1; continue; }
      if (tr.rg === 1) { if (!nass) { tr.fertig = 1; continue; } tr.rg = 3; }   // nur bei Regen/Schnee: entschieden beim Losgehen
      const s0 = posStop(tr.qa, n); let a = R.wait.get(s0); if (!a) R.wait.set(s0, a = []); a.push(tr); } }
}
function einsteigen(L, R, bu, m, D) {
  const P = L.plan, n = R.halte.length, late = Math.max(0, m - D), st = R.st; st.late += late; st.lateN++;
  const key = bu.j * 64 + bu.q; R.done.add(key);
  for (const tr of R.trips) { if (tr.on || tr.fertig || tr.j !== bu.j || tr.qa !== bu.q) continue;
    if (bu.load.length >= CAP) { tr.j++; if (tr.j > P.lastJ) tr.fertig = 1; else tr.D = dep(P, tr.j, tr.qa); st.stehen++; continue; }
    const p = tr.p; if (!p || (!tr.frei && (p.geld || 0) < PREIS)) { tr.fertig = 1; continue; }
    if (!tr.frei) { p.geld -= PREIS; S().gold += PREIS; led('s_l_busfahr', PREIS); } tr.on = 1; bu.load.push(tr); st.n++;   // Schüler/Kinder frei
    if (L.laune > 0 && hsh(p.id + m | 0) % 9 === 0) bubbleAt(R, posStop(bu.q, n), 'lachen'); }
}
// Aussteiger: kurze Figuren, die vom Halt weg in Richtung Ziel laufen (höchstens 3 je Halt gleichzeitig)
const AUS = [];
function aussteigen(R, tr, s0) { const b = R.halte[s0]; if (!b || !tr.p) return; if (AUS.filter(a => a.b === b).length >= 3) return;
  const p = tr.p, ziel = SIM.bOf(tr.zb || p.home), pos = stehPlatz(b, 1), dz = ziel ? door(ziel) : door(b), d0 = door(b);
  let vx = dz[0] - d0[0], vy = dz[1] - d0[1]; if (Math.abs(vx) >= Math.abs(vy)) { vx = Math.sign(vx) || 1; vy = 0; } else { vy = Math.sign(vy); vx = 0; }
  const e = figur(p, 'a'); e.x = pos[0]; e.y = pos[1] + 3; e.moving = true; AUS.push({ e, b, vx, vy, t: 0 }); }
function ausStep(dt) { for (let i = AUS.length - 1; i >= 0; i--) { const a = AUS[i]; a.t += dt; a.e.x += a.vx * 14 * dt; a.e.y += a.vy * 14 * dt; a.e.anim = (a.e.anim || 0) + dt * 7; if (a.t > 2.6) AUS.splice(i, 1); } }

// ---------- Figuren (render.js // 29-BUS figuren) ----------
const ENT = new Map();
function figur(p, k) { const id = p.id + k; let e = ENT.get(id); if (!e) { e = { kind: 'busfig', id: 'bus_' + id, st: 'out', talkT: 0, anim: 0, moving: false, age: p.age, sex: p.sex, seed: p.seed, look: p.look, markeAn: 0 }; ENT.set(id, e); if (ENT.size > 400) ENT.delete(ENT.keys().next().value); } e.look = p.look; return e; }
// Stehplatz i am Halt: auf dem Gehsteig vor der Tür (Straßenfeld, Seite zum Halt), zwei Reihen à drei – so verdeckt das Halt-Gebäude niemanden
function stehPlatz(b, i) { const d = SIM.DB(b) || { w: 1, h: 1 }, dr = door(b), cx = dr[0] * T16 + 8, cy = dr[1] * T16 + 8;
  let vx = dr[0] + 0.5 - (b.x + d.w / 2), vy = dr[1] + 0.5 - (b.y + d.h / 2); if (Math.abs(vx) >= Math.abs(vy)) { vx = Math.sign(vx); vy = 0; } else { vy = Math.sign(vy); vx = 0; }
  const row = i < 3 ? 0 : 1, col = [0, -1, 1][i % 3], f = row ? -9.5 : -5.5, px = -vy, py = vx, sh = row ? 2.5 : 0;
  return [cx + vx * f + px * (col * 5 + sh), cy + vy * f + py * (col * 5 + sh), vx, vy]; }
let FIG = [];   // in diesem Bild gezeichnete Warte-/Aussteiger-Figuren (für Schirme)
function figuren(list, cx, cy, VW, VH, OX, OY) {
  FIG = []; if (!N()) return;
  try {
    const vis = (x, y) => { if (cx == null) return true; const Y = y - 3, sx = OX + x - Y - cx, sy = OY + (x + Y) / 2 - cy; return !(sx < -32 || sy < -16 || sx > VW + 32 || sy > VH + 48); };
    for (const [, R] of RT) for (const [s0, arr] of R.wait) { const b = R.halte[s0]; if (!b) continue;
      for (let i = 0; i < Math.min(6, arr.length); i++) { const pos = stehPlatz(b, i); if (!vis(pos[0], pos[1])) continue; const e = figur(arr[i].p, 'w'); e.x = pos[0]; e.y = pos[1] + 3; e._px = e.x - pos[2] * 0.01; e._py = e.y - pos[3] * 0.01; e._dir = Math.abs(pos[2]) > Math.abs(pos[3]) ? (pos[2] > 0 ? 0 : 3) : (pos[3] > 0 ? 1 : 2); e.moving = false; e.anim = 0; list.push(e); FIG.push(e); } }
    for (const a of AUS) if (vis(a.e.x, a.e.y)) { list.push(a.e); FIG.push(a.e); }
  } catch (e) { /* Bild nie wegen einer Figur stören */ }
}
function bubbleAt(R, s0, kind) { const arr = R.wait.get(s0); const tr = arr && arr[0]; if (!tr) return; const e = ENT.get(tr.p.id + 'w'); if (e && e.x) try { SIM.bubble(e, kind, false); } catch (x) { /* egal */ } }

// ---------- Zeichnen: Busse (über k3-bus.js zeichne → STADTLEBEN.modelle), Schilder + Schirme (render.js overlays // 29-BUS) ----------
// Regenschirm als kleines Licht-Modell (gleiches Licht und Verdeckung wie Fahrzeuge): Kuppel mit Segmenten, Saum, Spitze, Stock
const SCH = ['#c8302c', '#22305a', '#2e8a44', '#7a4ab0', '#2a2428', '#e07a2c', '#32a8a0', '#d8a430'], SCHC = [];
const lin = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
const SCHM = ['.....#.....', '...#####...', '.#########.', '###########', '#.#.#.#.#.#'];   // Kuppel mit Spitze und gezacktem Saum
function schirm(ci) { if (SCHC[ci]) return SCHC[ci]; const w = 11, h = 11, n = w * h, sp = { w, h, ax: 5, ay: 10, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), dep: new Float32Array(n).fill(-1e9) };
  const c0 = lin(SCH[ci % SCH.length]), c1 = c0.map(v => v * 0.62), hi = c0.map(v => Math.min(1, v * 1.25 + 0.05)), wood = lin('#5a3a22'), tip = lin('#d8c48a');
  const put = (x, y, c, nx, ny, nz) => { const k = y * w + x; sp.alb.set(c, k * 3); const l = Math.hypot(nx, ny, nz) || 1; sp.nrm[k * 3] = nx / l; sp.nrm[k * 3 + 1] = ny / l; sp.nrm[k * 3 + 2] = nz / l; sp.dep[k] = 0; };
  for (let y = 0; y < SCHM.length; y++) for (let x = 0; x < w; x++) { if (SCHM[y][x] !== '#') continue; const dx = (x - 5) / 5.5;
    const rib = y >= 2 && y <= 3 && (x === 2 || x === 8 || x === 5), c = y === 0 ? tip : y === 4 ? c1 : rib ? c1 : (y === 1 && x < 5) || (y === 2 && x >= 2 && x <= 3) ? hi : c0;
    put(x, y, c, dx * 0.8, 0.3 + y * 0.12, 1 - y * 0.15); }
  for (let y = 5; y < h; y++) put(5, y, wood, 0.3, 0.6, 0.4); put(4, h - 1, wood, -0.4, 0.6, 0.4);   // Stock mit Griff
  return SCHC[ci] = sp; }
function zeichne(api) {
  if (!api || !api.A) return;
  if (S() && S().rainT > 0 && FIG.length && api.spr) { const hz = (window.PEOPLEART && PEOPLEART.headZ) || 18;
    for (const e of FIG) { const sp = schirm(hsh(e.seed || 7) % SCH.length), X = e.x, Y = e.y - 3, Z = hz + (e.age < 14 ? -2 : 3);
      try { api.spr(sp, Math.round(api.OX + X - Y - sp.ax), Math.round(api.OY + (X + Y) / 2 - Z - sp.ay + 6), api.cx, api.cy, X + Y + 6, { an: e, u: 1 } /* 46-REIHE */); } catch (x) { /* egal */ } } }
  if (!api.A.model || !window.WART || !WART.has('k3_bus')) return; const A = api.A, dl = SIM.dayLight ? SIM.dayLight() : 1;
  for (const [, R] of RT) for (const bu of R.busse) { const c = bu.c; if (c.hid) continue; const ro = c.r & 3, sp = A.model('k3_bus', dl < 0.5 ? 1 : 0, ro);
    const w = ro & 1 ? 1 : 2, h2 = ro & 1 ? 2 : 1, x0 = c.x - w * 8, y0 = c.y - h2 * 8;
    api.spr(sp, Math.round(api.OX + x0 - y0 - sp.ax), Math.round(api.OY + (x0 + y0) / 2 - sp.ay), api.cx, api.cy, c.x + c.y + 4); }
}
const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
function digit(ctx, x, y, ch, col) { const g = DIG[ch.charCodeAt(0) - 48]; if (!g) return; ctx.fillStyle = col; for (let i = 0; i < 15; i++) if (g[i] === '1') ctx.fillRect(x + i % 3, y + (i / 3 | 0), 1, 1); }
let TAPS = [];
const mixHex = (h, k, d) => { const n = parseInt(h.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, f = c => Math.round(c * (1 - d) + k * d); return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')'; };
function draw(ctx, toScreen, cx, cy, VW, VH, dark, tk) {
  TAPS = []; if (!N() || window.ALBUM_SAUBER) return;
  try {
    // Gelbes Schild am Halt: Figur + Zahl der Wartenden (blau = Neuankömmlinge bleibt an der Bushaltestelle daneben)
    const b1 = bushalt(), nO = G.arrivalsOpen, nW = G.arrivalsWaiting, blau = (nO || nW) ? String(nO || nW) : '', zahl = new Map();
    for (const [, R] of RT) for (const [s0, arr] of R.wait) { const b = R.halte[s0]; if (b && arr.length) zahl.set(b, (zahl.get(b) || 0) + arr.length); }
    for (const [b, nn] of zahl) { const d = SIM.DB(b) || { w: 1, h: 1 }, [sx, sy] = toScreen((b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16), X = Math.round(sx - cx), Y = Math.round(sy - cy); if (X < -40 || Y < -60 || X > VW + 40 || Y > VH + 60) continue;
      const str = String(Math.min(99, nn)), w = 8 + str.length * 4, pu = Math.round(0.5 + 0.5 * Math.sin(tk * 2.4)), by = Y - 33 + pu;
      let x0 = X - (w >> 1); if (b === b1 && blau) { const wb = blau.length * 4 + 1; x0 = X + (wb >> 1) + 4; }   // nebeneinander, nie übereinander
      ctx.fillStyle = '#2a1a06'; ctx.fillRect(x0, by - 1, w, 11); ctx.fillRect(x0 - 1, by, w + 2, 9); ctx.fillRect(x0 + (w >> 1), by + 10, 1, 2);
      ctx.fillStyle = dark > 0.5 ? '#e8b632' : '#ffd24a'; ctx.fillRect(x0, by, w, 9); ctx.fillStyle = dark > 0.5 ? '#f6d470' : '#fff0a0'; ctx.fillRect(x0, by, w, 1);
      const ink = '#2a1a06'; ctx.fillStyle = ink; ctx.fillRect(x0 + 2, by + 1, 2, 2); ctx.fillRect(x0 + 1, by + 3, 4, 2); ctx.fillRect(x0 + 2, by + 5, 2, 1); ctx.fillRect(x0 + 1, by + 6, 1, 2); ctx.fillRect(x0 + 4, by + 6, 1, 2);   // Figur: Kopf, Schultern, Hüfte, Beine
      for (let i = 0; i < str.length; i++) digit(ctx, x0 + 7 + i * 4, by + 2, str[i], ink);
      TAPS.push([x0 - 2 + cx, by - 3 + cy, w + 4, 16, b]); }
    // Linien-Schild über dem Bus (nur bei mehreren Linien)
    if (N().linien.length > 1) for (const [id, R] of RT) { const L = lineById(id); if (!L) continue; const col = FARBEN[L.farbe % FARBEN.length][0];
      for (const bu of R.busse) { const c = bu.c; if (c.hid) continue; const [sx, sy] = toScreen(c.x, c.y, 22), X = Math.round(sx - cx), Y = Math.round(sy - cy); if (X < -10 || Y < -10 || X > VW + 10 || Y > VH + 10) continue;
        ctx.fillStyle = '#1a1208'; ctx.fillRect(X - 3, Y - 4, 7, 8); ctx.fillStyle = mixHex(col, 10, dark * 0.35); ctx.fillRect(X - 2, Y - 3, 5, 6); digit(ctx, X - 1, Y - 2, String(L.id % 10), '#fff6e0'); } }
  } catch (e) { /* egal */ }
}
function tapBuf(bx, by) { for (const t of TAPS) if (bx >= t[0] && bx <= t[0] + t[2] && by >= t[1] && by <= t[1] + t[3]) { oeffnen(t[4]); return true; } return false; }

// ---------- Halt-Namen (Schilder englisch): Halt 1 = Fogwick Station, sonst nächstes Gebäude ----------
let NAMK = '', NAMC = new Map();
function haltName(b) { if (!b) return ''; if (b.t === 'bushalt') return 'Fogwick Station'; const k = sig + ':' + S().b.length; if (NAMK !== k) { NAMK = k; NAMC = new Map(); }
  if (!NAMC.size) { const E = window.I18N && I18N.en, used = new Set(), H = halteAlle().slice().sort((a, c) => a.id - c.id);   // je Halt das nächste Gebäude, dessen Name noch frei ist
    for (const h of H) { const d0 = door(h), cand = [];
      for (const o of S().b) { if (o.t === 'stadtbus' || o.t === 'bushalt') continue; const d = SIM.DB(o); if (!d || d.decor || d.flat || d.land || d.paint || !E || !E['s_b_' + o.t]) continue; const dd = md(door(o), d0); if (dd < 7) cand.push([dd, String(E['s_b_' + o.t]).replace(/\s*·.*$/, '')]); }
      cand.sort((a, c) => a[0] - c[0]); let nm = ''; for (const c of cand) if (!used.has(c[1])) { nm = c[1]; break; }
      if (!nm) { try { const v = window.VIERTEL && VIERTEL.of && VIERTEL.of(h.id); if (v && v.name && !used.has(v.name)) nm = v.name; } catch (e) { /* egal */ } }
      if (!nm) nm = 'Stop ' + (H.indexOf(h) + 2); used.add(nm); NAMC.set(h.id, nm); } }
  return NAMC.get(b.id) || ''; }

// ---------- Karte (Gebäude-Tafel) und Fahrplan-Fenster ----------
function linienAm(b) { const n = N(); if (!n) return []; if (b.t === 'bushalt') return n.linien.filter(L => rt(L).halte.length >= 2); const L = lineOf(b); return L ? [L] : []; }
function abfahrten(L, b, m, max) { const P = L.plan, R = rt(L), n = R.halte.length, s0 = R.halte.indexOf(b); if (!P || s0 < 0) return []; const out = [];
  const qs = s0 === 0 ? [0] : s0 === n - 1 ? [n - 1] : [s0, 2 * n - 2 - s0];
  for (let j = 0; j <= P.lastJ; j++) for (const q of qs) { const D = dep(P, j, q); if (D >= m - 0.01) out.push({ D, q, ziel: q < n - 1 ? R.halte[n - 1] : R.halte[0] }); }
  out.sort((a, c) => a.D - c.D); return out.slice(0, max || 4); }
function muster(L, b) { const P = L.plan, R = rt(L), s0 = R.halte.indexOf(b), n = R.halte.length; if (!P || s0 < 0 || 60 % P.takt) return ''; const qs = s0 === 0 ? [0] : s0 === n - 1 ? [n - 1] : [s0, 2 * n - 2 - s0], set = new Set();
  for (const q of qs) for (let k = 0; k < 60 / P.takt; k++) set.add((P.start + P.off[q] + k * P.takt) % 60);
  return [...set].sort((a, c) => a - c).map(x => ':' + String(x).padStart(2, '0')).join(' '); }
function wartendAm(L, b) { const R = rt(L), s0 = R.halte.indexOf(b); const a = s0 >= 0 ? R.wait.get(s0) : null; return a ? a.length : 0; }
function stimmung(L) { const g = tx(L.grund === 'spaet' ? 'gSpaet' : L.grund === 'voll' ? 'gVoll' : 'gTakt'); return L.laune > 0 ? tx('stLob') : L.laune === -1 ? tx('stWarn', { g }) : L.laune <= -2 ? tx('stMurr', { g }) : tx('stOk'); }
function karteZeilen(b) { const out = [], m = minute(); for (const L of linienAm(b)) { const R = rt(L), col = FARBEN[L.farbe % FARBEN.length];
    let z = lname(L) + ' (' + (en() ? col[2] : col[1]) + ')';
    if (L.plan) { const a = abfahrten(L, b, m, 1)[0]; z += ' · ' + tx('alle', { t: L.plan.takt }) + ' · ' + (a ? tx('naechste', { z: hh(a.D), h: haltName(a.ziel) }) : tx('keine')); }
    else z += ' · ' + (L.luecke ? tx('luecke', { a: haltName(R.halte[L.luecke[0]]), b: haltName(R.halte[L.luecke[1]]) }) : tx(m > LAST || m < OPEN ? 'probeNacht' : 'probe'));
    out.push(z); const w = wartendAm(L, b); if (w) out.push(tx('warten', { n: w })); }
  return out; }
{ const bi0 = G.buildingInfo; if (bi0 && !bi0._bl29) { const f = function (b) { const o = bi0.apply(this, arguments); try { if (o && b && (b.t === 'stadtbus' || b.t === 'bushalt') && N() && linienAm(b).length) { sync(); o.lines = o.lines || []; o.lines.unshift(...karteZeilen(b)); o.actions = o.actions || []; o.actions.unshift({ id: 'busplan', label: tx('fahrplan'), fn: () => setTimeout(() => oeffnen(b), 0) }); } } catch (e) { /* egal */ } return o; }; f._bl29 = 1; f._k3bus = bi0._k3bus; try { G.buildingInfo = f; } catch (e) { /* egal */ } } }
const CSS = '.bl29 .bl-l{border:2px solid #6b4a1c;border-radius:3px;padding:6px 8px;margin:6px 0;background:linear-gradient(#fbf3dc,#eadbb2);color:#2a1c10}.bl29 .bl-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:18px}.bl29 .bl-c{display:inline-block;width:14px;height:14px;border:2px solid #2a1a06;border-radius:2px;flex:none}.bl29 .bl-h b{font-weight:inherit;color:#7a2e1c}.bl29 .bl-t{font-family:Vt,Jx,monospace;font-size:20px;letter-spacing:1px;word-spacing:4px;color:#2a1c10;overflow-wrap:anywhere}.bl29 .bl-s{font-size:15px;color:#5a4428;overflow-wrap:anywhere;margin:2px 0}.bl29 .bl-w{color:#9a2a1a}.bl29 .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.bl29 .row button{flex:1 1 140px;min-height:40px;font-size:16px;white-space:normal}.bl29 .bl-ab{display:flex;flex-wrap:wrap;gap:4px 10px;font-family:Vt,Jx,monospace;font-size:18px}.bl29 .bl-ab span{white-space:nowrap}';
let offenB = null;
function oeffnen(b) {
  if (!window.ui || !ui._sheet || !b) return; sync(); offenB = b; const m = minute(), n = N(); if (!n) return;
  if (!document.getElementById('bl29css')) { const st = document.createElement('style'); st.id = 'bl29css'; st.textContent = CSS; document.head.appendChild(st); }
  let h = '';
  for (const L of linienAm(b)) { const R = rt(L), col = FARBEN[L.farbe % FARBEN.length], P = L.plan;
    h += '<div class="bl-l"><div class="bl-h"><i class="bl-c" style="background:' + col[0] + '"></i><b>' + esc(lname(L)) + '</b><span>' + esc((P ? tx('alle', { t: P.takt }) + ' · ' : '') + tx(L.busse === 1 ? 'busse1' : 'busseN', { n: L.busse })) + '</span></div>';
    h += '<p class="bl-s">' + esc(tx('halte') + ': ' + R.halte.map(haltName).join(' → ')) + '</p>';
    if (P) { const mu = muster(L, b), ab = abfahrten(L, b, m, 4); h += '<p class="bl-s">' + esc(tx('hier')) + (mu ? ' <span class="bl-t">' + esc(mu) + '</span>' : '') + '</p>' + (ab.length ? '<div class="bl-ab">' + ab.map(a => '<span>' + esc(hh(a.D) + ' → ' + haltName(a.ziel)) + '</span>').join('') + '</div>' : '<p class="bl-s">' + esc(tx('keine')) + '</p>'); }
    else h += '<p class="bl-s bl-w">' + esc(L.luecke ? tx('luecke', { a: haltName(R.halte[L.luecke[0]]), b: haltName(R.halte[L.luecke[1]]) }) : tx(m > LAST || m < OPEN ? 'probeNacht' : 'probe')) + '</p>';
    const w = wartendAm(L, b); h += '<p class="bl-s">' + esc((w ? tx('warten', { n: w }) : tx('warten0')) + ' · ' + tx('heute', { n: R.st.n, p: PREIS })) + '</p>';
    h += '<p class="bl-s' + (L.laune < 0 ? ' bl-w' : '') + '">' + esc(stimmung(L)) + '</p>';
    const kost = (L.busse - (L.frei ? 1 : 0)) * BUS_KOST; h += '<p class="bl-s">' + esc((L.frei ? tx('frei') + ' ' : '') + (kost ? tx('kosten', { g: fmtG(kost) }) + ' · ' : '') + tx('depot')) + '</p>';
    h += '<div class="row">' + (L.busse < MAXBUS ? '<button class="pri" data-bl="plus" data-l="' + L.id + '" data-cost="' + BUS_PREIS + '">' + esc(tx('plusBus', { g: fmtG(BUS_PREIS), t: P ? Math.max(10, ceil5(P.U / (L.busse + 1))) : '?' })) + '</button>' : '') + (L.busse > 1 ? '<button class="ghost" data-bl="minus" data-l="' + L.id + '">' + esc(tx('minusBus', { g: fmtG(BUS_KOST) })) + '</button>' : '') + '</div></div>'; }
  if (b.t === 'stadtbus') { const L = lineOf(b), andere = n.linien.filter(o => o !== L), eig = L ? halteAlle().filter(o => n.h[o.id] === L.id).length : 0; let r = '';
    for (const o of andere) r += '<button class="ghost" data-bl="wechsel" data-l="' + o.id + '">' + esc(tx('wechsel', { l: lname(o) })) + '</button>';
    if (n.linien.length < MAXLIN && eig >= 2) r += '<button class="ghost" data-bl="neu" data-cost="' + BUS_PREIS + '">' + esc(tx('neu', { g: fmtG(BUS_PREIS) })) + '</button>';
    h += (r ? '<div class="row">' + r + '</div>' : '') + (n.linien.length >= MAXLIN ? '<p class="bl-s">' + esc(tx('maxL', { n: MAXLIN })) + '</p>' : eig < 2 && L ? '<p class="bl-s">' + esc(tx('neuNein', { l: lname(L) })) + '</p>' : ''); }
  h += '<div class="row"><button class="ghost" data-bl="zurueck">' + esc(tx('zurueck')) + '</button></div>';
  const sh = ui._sheet('busplan', '<h2>' + esc(tx('fahrplan') + ' · ' + haltName(b)) + '</h2><div class="body bl29">' + h + '</div>', b, 'kfit');
  for (const bt of sh.querySelectorAll('[data-bl]')) bt.onclick = () => aktion(bt.dataset.bl, +bt.dataset.l, b);
}
function aktion(a, lid, b) {
  const s = S(), n = N(); if (!n) return;
  if (a === 'zurueck') { try { ui.binfo(b); } catch (e) { ui.close(); } return; }
  const zahle = g => { if (s.gold < g) { toast(tx('geld', { g: fmtG(Math.ceil(g - s.gold)) })); return false; } s.gold -= g; led('s_l_buskauf', -g); try { window.SND && SND.play && SND.play('kasse'); } catch (e) { /* egal */ } return true; };
  if (a === 'plus') { const L = lineById(lid); if (!L || L.busse >= MAXBUS || !zahle(BUS_PREIS)) return; L.busse++; takt(L); rt(L).rDirty = 1; ridersAll = 1; netAend(); toast(tx('gekauft', { l: lname(L), t: L.plan ? L.plan.takt : '?' }), true); }
  else if (a === 'minus') { const L = lineById(lid); if (!L || L.busse <= 1) return; L.busse--; takt(L); rt(L).rDirty = 1; ridersAll = 1; netAend(); toast(tx('abgegeben', { l: lname(L), t: L.plan ? L.plan.takt : '?' }), true); }
  else if (a === 'wechsel') { const L = lineById(lid); if (!L || b.t !== 'stadtbus') return; n.h[b.id] = L.id; sync(true); toast(tx('gewechselt', { h: haltName(b), l: lname(L) }), true); }
  else if (a === 'neu') { if (b.t !== 'stadtbus' || n.linien.length >= MAXLIN) return; const L0 = lineOf(b); if (L0 && halteAlle().filter(o => n.h[o.id] === L0.id).length < 2) return; if (!zahle(BUS_PREIS)) return;
    const used = new Set(n.linien.map(o => o.farbe)); let f = 0; while (used.has(f) && f < FARBEN.length - 1) f++; const id = Math.max(n.seq || 0, ...n.linien.map(o => o.id)) + 1; n.seq = id;
    const L = { id, farbe: f, busse: 1, frei: 0, key: '', plan: null, laune: 0, st: null }; n.linien.push(L); n.h[b.id] = id; sync(true); toast(tx('neuL', { l: lname(L) }), true); }
  oeffnen(b);
}
function netAend() { netV++; try { window.WEG && WEG.rebuild && WEG.rebuild(); } catch (e) { /* egal */ } }

// ---------- Tag: Zufriedenheit (Vorwarnung zuerst, nie Strafe), Fahrgäste neu ----------
function tagEnde() {
  const n = N(); if (!n) return;
  for (const L of n.linien) { const R = rt(L), st = R.st, P = L.plan; L.st = { n: st.n, late: st.lateN ? Math.round(st.late / st.lateN * 10) / 10 : 0, stehen: st.stehen };
    if (P) { const bad = P.takt > 80 ? 'takt' : L.st.late > 6 ? 'spaet' : st.stehen >= 3 ? 'voll' : '', gut = !bad && P.takt <= 40 && L.st.late <= 3 && st.n >= 4;
      if (bad) { L.grund = bad; if (L.laune >= 0) { L.laune = -1; toast(bad === 'takt' ? tx('vorTakt', { l: lname(L), t: P.takt }) : bad === 'spaet' ? tx('vorSpaet', { l: lname(L), m: Math.round(L.st.late) }) : tx('vorVoll', { l: lname(L), n: st.stehen }), true); } else L.laune = -2; }
      else if (gut) { if (L.laune < 1) { if (L.laune < 0) toast(tx('wieder', { l: lname(L) }), true); else toast(tx('lob', { l: lname(L) }), true); if (!L.lobT || S().day - L.lobT >= 4) { L.lobT = S().day; S().ansehen = (S().ansehen || 0) + 1; } } L.laune = 1; }
      else { if (L.laune < 0) toast(tx('wieder', { l: lname(L) }), true); L.laune = 0; } }
    R.st = { n: 0, late: 0, lateN: 0, stehen: 0 }; R.done.clear(); R.trips = []; R.rDirty = 1; }
  ridersAll = 1;
}

// ---------- Takt-Schritt (aus SIM.step) ----------
let lastM = -1, waitT = 0, murrT = 0, syncT = 0;
function step(dt) {
  const s = S(); if (!s || !s.b || !(dt > 0)) return;
  syncT -= dt; if (syncT <= 0) { syncT = 1; sync(); }
  const n = N(); if (!n || !n.linien.length) return;
  const m = minute(); if (lastM >= 0 && m < lastM - 600) tagEnde(); lastM = m;
  if (ridersAll && !rq) ridersStart(); if (rq) ridersStep();
  for (const L of n.linien) { const R = rt(L); busseAbgleich(L, R); for (const bu of R.busse) busStep(L, R, bu, dt, m); }
  // Betriebskosten laufend (Bus 1 mit Landesförderung frei)
  let k = 0; for (const L of n.linien) k += L.busse - (L.frei ? 1 : 0); if (k > 0) { const g = k * BUS_KOST / (MON * DAYSEC) * dt; s.gold -= g; led('s_l_buskost', -g); }
  waitT -= dt; if (waitT <= 0) { waitT = 0.4; wartenRechnen(m); }
  ausStep(dt);
  murrT -= dt; if (murrT <= 0) { murrT = 9 + Math.random() * 6; for (const L of n.linien) if (L.laune <= -2) { const R = rt(L); const ks = [...R.wait.keys()]; if (ks.length) bubbleAt(R, ks[(Math.random() * ks.length) | 0], 'genervt'); } }
}
{ const st0 = SIM.step; if (st0 && !st0._bl29) { SIM.step = function (d) { const r = st0.apply(this, arguments); try { step(d); } catch (e) { if (!step._w) { step._w = 1; console.warn('buslinien', e); } } return r; }; SIM.step._bl29 = 1; SIM.step._k3bus = st0._k3bus; } }

// ---------- WEG: Wartezeit je Linie nach Takt (wegzeit.js // 29-BUS setLines) ----------
function wegLinien() { const n = N(); if (!n) return null; const out = []; for (const L of n.linien) { const R = rt(L); if (R.doors.length < 2) continue; out.push({ stops: R.doors, wait: L.plan ? Math.max(1.5, Math.min(12, L.plan.takt * (L.plan.k || 0.15) / 3 + 1)) : 4 }); } return out; }   // Ø Warten ≈ ein Drittel Takt (Leute kennen den Fahrplan), im WEG-Maßstab
try { if (window.WEG && WEG.setLines) WEG.setLines({ lines: () => wegLinien(), key: () => netV + ':' + sig }); } catch (e) { /* egal */ }
// Vorschau beim Bauen (k3-bus.js): Linie, zu der der neue Halt käme (nächster Halt), + neue Halte
function previewStops(extra) { sync(); const n = N(), b1 = bushalt(), base = b1 ? [door(b1)] : []; if (!n || !n.linien.length) { for (const b of halteAlle()) base.push(door(b)); return base.concat(extra); }
  let L = null, bd = 1e9; const e0 = extra[extra.length - 1]; if (e0) for (const b of halteAlle()) { const d = md(door(b), e0); if (d < bd) { bd = d; L = lineOf(b); } }
  L = L || n.linien[0]; return rt(L).doors.concat(extra); }

window.BUSLINIEN = { sync, step, figuren, draw, tapBuf, zeichne, oeffnen, previewStops, haltName, abfahrten, muster, linienAm, wartendAm, tagEnde, planBau, karteZeilen,
  get netz() { return N(); }, rt: id => RT.get(id), get aus() { return AUS; }, get fig() { return FIG; }, PREIS, BUS_PREIS, BUS_KOST, CAP, _aktion: aktion, _wait: () => wartenRechnen(minute()) };
})();
