// Fogwick – Versteckte Geschichten (Etappe 1: Gerüst + Nr. 1 Bach, 3 Laterne, 13 Angler). // GESCH
// Konzept: Versteckte Geschichten Konzept.md (A1–A9, C1–C5) + „Entscheidungen Haupt-Chat“ (Demo: nur 1, 3, 4, 10, 12, 15).
// - Keine Aufgabe, kein Brief, kein Pfeil: ein Mensch steht jeden Tag zur selben Zeit am selben Ort und tut etwas Lesbares.
// - Leise Zeichen: 3-s-Denkblase beim Ankommen (nur bei nahem Zoom; ab „Bekannter“ ein Bildchen statt drei Punkten),
//   Frage-Chip „Was machst du hier?“ nur am Ort im Zeitfenster (teilt sich die 1 Frage am Tag mit „Auf ein Wort“), Gewohnheits-Zeile erst nach Antippen am Ort.
// - Lösung = Handlung in der Welt. Geprüft wird NUR beim Tageswechsel (je laufender Geschichte 1 Bedingung, Bach nur bei geändertem Gelände).
// - Erfüllt → nichts passiert sofort. Am Ort springt die Person, Herz-Blase. Antippen = kleine Szene (5–10 s, keine Kamera) → Andenken, Foto, Album.
//   3 Tage nicht angetippt → Postkarte im Rathaus-Postfach, Belohnung trotzdem.
// Speicher: S.flags.gesch = { v: 1, n: nächster Start-Tag, a: { [id]: { st, p: [pid], x, y, d, h, t, f, k, dl, ld, … } } }
//   st: 0 im Topf · 1 läuft · 2 erfüllt, Szene offen · 3 gelöst. Alte Stände: still angelegt, erste Geschichte frühestens beim nächsten Tageswechsel.
// Haken: people.js (Termin + Puls), ui.js (Frage-Chip + Gewohnheit), album.js (Abschnitt „Geschichten der Stadt“). Zeichnen über BESONDER.draw (umhüllt, kein Eingriff in render.js).
(function (root) {
'use strict';
const SIM = () => root.SIM, S = () => root.SIM && root.SIM.S, G = () => root.G;
const KAT = () => (root.GESCHKAT ? root.GESCHKAT.KAT : []), ART = () => root.GESCHART;
const en = () => root.LANG === 'en';
const TPH = 6, MAXLAUF = 3, LEAD = 0.5, NAH = 4;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const day = () => (S() ? S().day || 0 : 0), hour = () => (S() ? S().time * 24 : 12), now = () => (S() ? S().tick : 0);
const inWin = (h, a, b) => a === b ? false : a < b ? h >= a && h < b : h >= a || h < b;
const pById = id => safe(() => SIM().personById(+id), null);
const pname = () => { const P = root.player && root.player(); return P && P.name ? P.name : ''; };
function tx(k, o, l) { const L = root.GESCHTXT || {}, lang = l || (en() ? 'en' : 'de'); let s = (L[lang] && L[lang][k]) || (L.de && L.de[k]) || k; if (o) for (const q in o) s = s.split('{' + q + '}').join(o[q]);
  if (s.indexOf('{name}') >= 0) { const ol = root.LANG; root.LANG = lang; try { s = root.pName ? root.pName(s) : s.split('{name}').join(pname()); } finally { root.LANG = ol; } } return s; }
const cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
const TER = () => SIM().TER, terAt = (x, y) => { const s = SIM(), M = s.MW; if (x < 0 || y < 0 || x >= M || y >= s.MH) return -1; return s.terrain[y * M + x]; };
const nass = (x, y) => { const t = terAt(x, y), T = TER(); return t === T.WATER || t === T.BRUECKE || t === T.STEG; };
const DEMO = () => !!root.FOGWICK_DEMO;

// ------------------------------------------------------------------------------------------------ Speicher
let lastS = null, ROLLE = new Map();
function st() { const s = S(); if (!s) return null; const f = s.flags || (s.flags = {});
  if (!f.gesch || f.gesch.v !== 1) f.gesch = { v: 1, n: day() + 1, a: {} };   // alte Stände: still anlegen, erste Geschichte beim nächsten Tageswechsel
  if (s !== lastS) { lastS = s; rollen(); } return f.gesch; }
function rollen() { ROLLE = new Map(); const g = S() && S().flags && S().flags.gesch; if (!g) return; for (const id in g.a) { const A = g.a[id]; if (A.st >= 1 && A.p && A.p[0]) ROLLE.set(A.p[0], id); } }
const kat = id => root.GESCHKAT && root.GESCHKAT.byId(id);
const rec = id => { const g = st(); return g ? g.a[id] || null : null; };
const person = A => (A && A.p ? pById(A.p[0]) : null);

// ------------------------------------------------------------------------------------------------ Orte (einmal beim Start berechnet, gespeichert)
const BACH_A = [57, 23], BACH_B = [63, 22];   // oberes Ende des Mühlbachs, Westende des Flusses (gebiet.js terAlt/terNeu)
const SEE = (x, y) => ((x - 33) / 5.2) ** 2 + ((y - 38) / 2.6) ** 2 <= 1;   // See im Seeufer (gebiet.js)
const besAt = id => { const b = S() && S().flags && S().flags.besonder && S().flags.besonder[id]; return b && b.x != null ? b : null; };
const besF = id => { const b = besAt(id); return !!(b && b.f); };
function gehbar(x, y) { const s = SIM(); if (!s.canWalk || !s.canWalk(x, y)) return false; if (root.BESONDER && BESONDER.blocks && BESONDER.blocks(x, y)) return false; return true; }
function erreichbar(x, y) { const s = SIM(); return safe(() => !!s.findPath(22, 16, x, y), true); }
function besterOrt(list, score, n) { list.sort((a, b) => score(a) - score(b)); let k = 0; for (const c of list) { if (k++ > (n || 8)) break; if (erreichbar(c[0], c[1])) return c; } return null; }
const dirZu = (x, y, tx2, ty2) => { const dx = tx2 - x, dy = ty2 - y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 3) : (dy > 0 ? 1 : 2); };
const ORT = {
  bach() {   // trockenes Stück zwischen Bach-Ende und Fluss; vorher an der Brook Mill vorbei
    const mx = (BACH_A[0] + BACH_B[0]) / 2, my = (BACH_A[1] + BACH_B[1]) / 2, c = [];
    for (let y = 19; y <= 26; y++) for (let x = 55; x <= 64; x++) if (!nass(x, y) && gehbar(x, y)) c.push([x, y]);
    const o = besterOrt(c, q => Math.hypot(q[0] - mx, q[1] - my)); if (!o) return null;
    const m = besAt('muehle'), r = { x: o[0], y: o[1], dir: dirZu(o[0], o[1], BACH_B[0], BACH_B[1]) };
    if (m) { const mc = []; for (let y = m.y - 1; y <= m.y + 2; y++) for (let x = m.x - 1; x <= m.x + 3; x++) if (!nass(x, y) && gehbar(x, y)) mc.push([x, y]); const q = besterOrt(mc, q2 => Math.hypot(q2[0] - (m.x + 2), q2[1] - (m.y + 2)), 5); if (q) { r.mx = q[0]; r.my = q[1]; } }
    return r; },
  laterne() {   // drei Schritte vor der Zähl-Laterne
    const L = zaehlLaterne(); if (!L) return null; const c = [];
    for (let y = L.y - 2; y <= L.y + 2; y++) for (let x = L.x - 2; x <= L.x + 2; x++) if ((x !== L.x || y !== L.y) && gehbar(x, y) && !nass(x, y)) c.push([x, y]);
    const o = besterOrt(c, q => Math.abs(cheb(q[0], q[1], L.x, L.y) - 1.6) + (SIM().istStr && SIM().istStr(terAt(q[0], q[1])) ? 0.8 : 0) + (dirZu(q[0], q[1], L.x, L.y) >= 2 ? 1.5 : 0)); if (!o) return null;   // lieber mit dem Gesicht zum Betrachter (Notizbuch sichtbar)
    return { x: o[0], y: o[1], lb: L.id, dir: dirZu(o[0], o[1], L.x, L.y) }; },
  angler() {   // am Seeufer, ein Stück neben dem Hafen; Schnur endet am Ufer
    const h = besAt('hafen'), hx = h ? h.x + 1.5 : 33, hy = h ? h.y + 2 : 40, c = [];
    for (let y = 33; y <= 44; y++) for (let x = 25; x <= 41; x++) { if (nass(x, y) || !gehbar(x, y)) continue; let w = null; for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (SEE(x + dx, y + dy) && terAt(x + dx, y + dy) === TER().WATER) { w = [dx, dy]; break; } if (w) c.push([x, y, w[0], w[1]]); }
    const o = besterOrt(c, q => Math.abs(Math.hypot(q[0] - hx, q[1] - hy) - 4.5)); if (!o) return null;
    return { x: o[0], y: o[1], wx: o[2], wy: o[3], dir: dirZu(0, 0, o[2], o[3]) }; },
};
function zaehlLaterne() { const s = S(), bs = s.b.filter(b => b.t === 'bushalt'); let best = null, bd = 99;
  for (const L of s.b) { if (L.t !== 'lamp') continue; for (const h of bs) { const d = cheb(L.x, L.y, h.x, h.y); if (d <= 6 && d < bd) { bd = d; best = L; } } } return best; }

// ------------------------------------------------------------------------------------------------ Auslöser + Lösung (nur beim Tageswechsel)
const AUSL = {
  bach: () => !!(root.GEBIET && GEBIET.has('bach') && GEBIET.has('fluss') && nass(BACH_A[0], BACH_A[1]) && nass(BACH_B[0], BACH_B[1])),
  laterne: () => !!zaehlLaterne(),
  angler: () => besF('hafen'),
};
function bachVerbunden() {   // Flutfüllung über Wasser/Brücke/Steg vom Bach-Ende bis zum Fluss-Ende, nur im Bach-/Fluss-Gebiet
  const s = SIM(), M = s.MW, x0 = 40, y0 = 12, x1 = Math.min(M - 1, 80), y1 = Math.min(s.MH - 1, 55), seen = new Uint8Array(M * s.MH), q = [BACH_A[1] * M + BACH_A[0]];
  if (!nass(BACH_A[0], BACH_A[1]) || !nass(BACH_B[0], BACH_B[1])) return false; seen[q[0]] = 1;
  while (q.length) { const k = q.pop(), x = k % M, y = (k / M) | 0; if (x === BACH_B[0] && y === BACH_B[1]) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < x0 || Y < y0 || X > x1 || Y > y1) continue; const j = Y * M + X; if (seen[j] || !nass(X, Y)) continue; seen[j] = 1; q.push(j); } }
  return false; }
function stegEnde() {   // Steg (Feldweg auf Wasser) mit mindestens 3 Feldern am Stück, der in den See reicht → fernstes Feld vom Ufer
  const T = TER(), seen = new Set(); let best = null;
  for (let y = 33; y <= 44; y++) for (let x = 25; x <= 42; x++) { if (terAt(x, y) !== T.STEG || seen.has(x + ',' + y)) continue;
    const comp = [], q = [[x, y]]; seen.add(x + ',' + y); while (q.length) { const [a, b] = q.pop(); comp.push([a, b]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + dx, Y = b + dy, k = X + ',' + Y; if (!seen.has(k) && terAt(X, Y) === T.STEG) { seen.add(k); q.push([X, Y]); } } }
    if (comp.length < 3 || !comp.some(([a, b]) => SEE(a, b) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => SEE(a + dx, b + dy)))) continue;
    const land = ([a, b]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const t = terAt(a + dx, b + dy); return t >= 0 && t !== T.WATER && t !== T.STEG && t !== T.BRUECKE; });
    const start = comp.filter(land); if (!start.length) continue; const dist = new Map(), qq = start.map(c => (dist.set(c + '', 0), c)); let far = start[0];
    while (qq.length) { const c = qq.shift(), d = dist.get(c + ''); if (d > dist.get(far + '')) far = c; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + dx, c[1] + dy]; if (terAt(n[0], n[1]) === T.STEG && !dist.has(n + '')) { dist.set(n + '', d + 1); qq.push(n); } } }
    const wn = ([a, b]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => terAt(a + dx, b + dy) === T.WATER).length;
    if (dist.get(far + '') < 2) { const off = comp.filter(c => wn(c) >= 2); if (!off.length) continue; off.sort((a, b) => wn(b) - wn(a)); far = off[0]; dist.set(far + '', 2); }   // Steg am Ufer entlang, aber mit Wasser auf beiden Seiten: zählt auch
    if (dist.get(far + '') >= 2 && (!best || dist.get(far + '') > best.d)) { let w = [0, 1]; for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) if (terAt(far[0] + dx, far[1] + dy) === T.WATER) { w = [dx, dy]; break; } best = { x: far[0], y: far[1], d: dist.get(far + ''), wx: w[0], wy: w[1] }; } }
  return best; }
const LOES = {
  bach(A) { const v = SIM().terVer; if (A._tv === v && A._ok != null) return A._ok; A._tv = v; return (A._ok = bachVerbunden()); },
  laterne(A) { const L = SIM().bOf(A.lb); if (!L) return false; return S().b.some(b => b.t === 'bank' && cheb(b.x, b.y, L.x, L.y) <= 1); },
  angler(A) { const e = stegEnde(); if (!e) return false; A.sx = e.x; A.sy = e.y; A.swx = e.wx; A.swy = e.wy; return true; },
};
const gueltig = A => A.id !== 'laterne' || !!SIM().bOf(A.lb);   // Zähl-Laterne abgerissen → Geschichte zurück in den Topf

// ------------------------------------------------------------------------------------------------ Rollen
function wohntLange(p) { const m = (p.mem || []).filter(x => x.k === 'einzug'); return !m.length || day() - Math.max(...m.map(x => x.d || 0)) >= 5; }
function vorlauf(p, o) {   // Weg-Zeit in Spielstunden (Fußweg ~12 Felder je Stunde, Ältere langsamer), damit die Person zu Beginn des Fensters da ist
  const h = o && SIM().bOf(p.home); if (!h) return LEAD; const m = (a, b, c, d) => Math.abs(a - c) + Math.abs(b - d), d = o.mx != null ? m(h.x, h.y, o.mx, o.my) + m(o.mx, o.my, o.x, o.y) : m(h.x, h.y, o.x, o.y);
  return Math.min(4, Math.max(LEAD, d * 1.3 / ((p.age || 40) > 68 ? 10 : 12.5) + 0.25)); }
function fenster(p, K, o) { let sh = null; safe(() => { sh = SIM().shiftOf(p); }); const frei = h => !inWin(h, p.bed, p.wake) && !(sh && inWin(h, sh[0], sh[1])), lv = o ? vorlauf(p, o) : LEAD;
  for (const w of K.fenster) { let ok = true; for (let h = w[0] - lv; h < w[1]; h += 0.25) if (!frei(((h % 24) + 24) % 24)) { ok = false; break; } if (ok) return w.slice(); } return null; }
function frei(p) { if (!p || p.main || p.key || p.queue || ROLLE.has(p.id)) return false; return wohntLange(p) && !!SIM().bOf(p.home); }
function waehle(K, o) { const s = S(); let c = s.people.filter(p => frei(p) && K.wer(p) && fenster(p, K, o)); if (!c.length && K.wer2) c = s.people.filter(p => frei(p) && K.wer2(p) && fenster(p, K, o)); if (!c.length) return null;
  c.sort((a, b) => (a.fav || 0) - (b.fav || 0)); const n = Math.max(1, Math.ceil(c.length / 3)); return c[(Math.random() * n) | 0]; }   // bevorzugt Leute mit wenig Herzen
function starte(K, pid) {
  const g = st(); if (!g || !AUSL[K.id] || !AUSL[K.id]()) return null; const o = ORT[K.id](); if (!o) return null;
  const p = pid ? pById(pid) : waehle(K, o); if (!p) return null; const alt = g.a[K.id] || {};
  const A = Object.assign({}, o, { id: K.id, st: 1, p: [p.id], d: day(), h: alt.h || 0, t: 0, f: fenster(p, K, o) || K.fenster[0].slice(), lv: +vorlauf(p, o).toFixed(2), k: 0 });
  g.a[K.id] = A; rollen();
  if (LOES[K.id](A)) { A.st = 2; A.dl = day(); A.sf = 1; }   // schon erfüllt beim Start: glücklich am Ort, Antippen erzählt alles in einem Zug
  return A;
}
function ersatz(A) { const K = kat(A.id); if (!K) return false; ROLLE.delete(A.p[0]); const p = waehle(K, A); if (!p) return false; A.p = [p.id]; A.f = fenster(p, K, A) || A.f; A.lv = +vorlauf(p, A).toFixed(2); A.k = 0; A.t = 0; delete A.wg; rollen(); return true; }

// ------------------------------------------------------------------------------------------------ Tageswechsel
function tag() {
  const g = st(); if (!g) return; const d = day();
  for (const id in g.a) { const A = g.a[id], K = kat(id); if (!K) continue;
    if (A.st === 1 || A.st === 2) {
      if (!gueltig(A)) { A.st = 0; rollen(); continue; }
      const p = person(A); if (!p) { if (A.wg == null) A.wg = d; if (d - A.wg >= 3 && !ersatz(A)) { A.st = 0; rollen(); } continue; } delete A.wg;   // weggezogen: nach 3 Tagen übernimmt jemand anderes
      const ok = LOES[id](A);
      if (A.st === 1 && ok) { A.st = 2; A.dl = d; }
      else if (A.st === 2 && !ok && !A.sf) { A.st = 1; delete A.dl; }
      else if (A.st === 2 && ok && d - A.dl >= 3) postkarte(A);
    } else if (A.st === 3) bonus(A);
  }
  const lauf = Object.values(g.a).filter(A => A.st === 1 || A.st === 2).length;
  if (d >= g.n && lauf < MAXLAUF) {
    const pot = KAT().filter(K => (!DEMO() || K.demo) && (!g.a[K.id] || !g.a[K.id].st) && AUSL[K.id] && safe(() => AUSL[K.id](), false));
    for (let i = pot.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [pot[i], pot[j]] = [pot[j], pot[i]]; }
    let ok = null; for (const K of pot) { ok = safe(() => starte(K), null); if (ok) break; }
    g.n = ok ? d + 5 + ((Math.random() * 5) | 0) : d + 1;   // nächste in 5–9 Tagen; passt niemand: morgen wieder versuchen
  }
}
function bonus(A) {   // je Geschichte höchstens eine leise Wirkung
  const s = S(); if (A.id === 'bach' || A.id === 'angler') { s.gold += 2; const L = s.ledger; if (L) { L.today.s_l_sight = (L.today.s_l_sight || 0) + 2; L.month.s_l_sight = (L.month.s_l_sight || 0) + 2; } }
}

// ------------------------------------------------------------------------------------------------ Termin im Tagesplan (people.js choose) + Puls (people.js tick)
function ortVon(A) { if (A.id === 'angler' && A.st >= 2 && A.sx != null) return [A.sx, A.sy]; if (A.id === 'laterne' && A.st >= 3 && A.bx2 != null) return [A.bx2, A.by2]; return [A.x, A.y]; }   // gelöst: Angler am Steg-Ende, Notierer an der Bank
function aktiv(A) { const K = kat(A.id); return A.st === 1 || A.st === 2 || (A.st === 3 && K && K.bleibt); }
function termin(p, h) {
  if (!ROLLE.size) return null; const id = ROLLE.get(p.id); if (!id) return null; const A = rec(id); if (!A || !aktiv(A) || !A.f) return null;
  if (!inWin(h, (A.f[0] - (A.lv || LEAD) + 24) % 24, A.f[1])) return null;
  let [x, y] = ortVon(A); if (!gehbar(x, y) && !(A.id === 'angler' && A.st >= 2)) { const o = safe(() => ORT[id](), null); if (!o) return null; Object.assign(A, o); x = A.x; y = A.y; }
  const rest = Math.max(1, Math.ceil(((A.f[1] - h + 24) % 24) * TPH));
  if (id === 'bach' && A.st < 3 && A.mx != null && A.mz !== day() && !(p.act && p.act.gs)) { A.mz = day(); return { ziel: { see: 1, x: A.mx, y: A.my }, act: { type: 'freizeit', sub: 'gesch', gs: id, gm: 1, dur: 1 } }; }   // erst an der Mühle vorbei
  return { ziel: { see: 1, x, y }, act: { type: 'freizeit', sub: 'gesch', gs: id, until: now() + rest } };
}
function puls() {   // zu Beginn des Fensters: wer gerade Freizeit/Zuhause hat, bricht das ab (sonst käme er erst, wenn die alte Tätigkeit endet)
  if (!ROLLE.size) return; const h = hour();
  for (const [pid, id] of ROLLE) { const A = rec(id); if (!A || !aktiv(A) || !A.f) continue; if (!inWin(h, (A.f[0] - (A.lv || LEAD) + 24) % 24, A.f[1])) continue;
    const p = pById(pid); if (!p || !p.act || p.act.gs || p.talkT > 0) continue; const ty = p.act.type;
    if ((ty === 'zuhause' || ty === 'freizeit' || ty === 'warten') && !inWin(h, p.bed, p.wake)) p.act.until = 0; }
}
const amOrt = (p, A) => !!(p && A && p.act && p.act.gs === A.id && !p.act.gm && p.st === 'out' && p.act.type !== 'weg');

// ------------------------------------------------------------------------------------------------ Karte: Frage-Chip, Gewohnheit, Antippen
const lvl = p => (root.LW && LW.lvlK ? LW.lvlK(p) : Math.min(5, Math.floor((p.fav || 0) / 20)));
const zeitWort = h => { h = ((h % 24) + 24) % 24; return tx('g_z' + (h < 6 ? 0 : h < 9 ? 1 : h < 12 ? 2 : h < 17 ? 3 : h < 21 ? 4 : h < 23 ? 5 : 6)); };
function gewohnheit(pid) { const id = ROLLE.get(+pid), A = id && rec(id); if (!A || !A.k || !A.f) return null; return { h: tx('g_gew'), t: tx('g_gew_z', { z: zeitWort(A.f[0]), o: tx('g_' + id + '_ort') }) }; }
function frageInfo(pid) {
  const id = ROLLE.get(+pid), A = id && rec(id); if (!A || (A.st !== 1 && A.st !== 2)) return null; const p = pById(pid); if (!amOrt(p, A)) return null;
  A.k = 1;   // wer die Karte am Ort öffnet, kennt die Gewohnheit
  const heute = !!(p.lw && p.lw.fq === day()); return { label: tx('g_frage'), heute, ans: A.ans ? A.ans[en() ? 'en' : 'de'] : '' };
}
function fragen(pid) {
  const id = ROLLE.get(+pid), A = id && rec(id), p = pById(pid); if (!A || !amOrt(p, A)) return null; const d = day();
  if (root.LW && LW.init) safe(() => LW.init(p)); const L = p.lw; if (L && L.fq === d) return null;
  const lv = lvl(p); let n = 1; if (lv >= 2) n = 3; else if (lv >= 1) { n = (A.t || 0) >= 2 ? 3 : 2; A.t = (A.t || 0) + 1; }
  A.h = Math.max(A.h || 0, n); A.ans = { d, de: tx('g_' + id + '_h' + n, null, 'de'), en: tx('g_' + id + '_h' + n, null, 'en') };
  if (L) L.fq = d; const cap = root.LW ? LW.CFG.rede : 39; if ((p.fav || 0) < cap) p.fav = Math.min(cap, (p.fav || 0) + 2); p.favMax = Math.max(p.favMax || 0, p.fav || 0);   // zählt wie jede Frage: +2 Herz, bis 39
  safe(() => SIM().bubble(p, lv >= 1 ? 'nett' : 'idee', false)); safe(() => SIM().stat && SIM().stat('gsFrage'));
  return A.ans[en() ? 'en' : 'de'];
}
function tipp(p) {   // aus STORY.openFile (Tipp auf eine Person in der Welt)
  if (!p || !ROLLE.size) return false; const id = ROLLE.get(p.id), A = id && rec(id); if (!A || !amOrt(p, A)) return false;
  A.k = 1; if (A.st !== 2 || SZ || (root.ui && ui.open)) return false;
  szene(A); return true;
}

// ------------------------------------------------------------------------------------------------ Auflösung: Szene, Belohnung, Postkarte
let SZ = null;
const ortWelt = A => { const [x, y] = ortVon(A); return [x * 16 + 8, y * 16 + 8]; };
function satz(A, p, k) { return tx('g_sagt', { n: p ? p.first : '', s: tx('g_' + A.id + '_' + k) }); }
function szene(A) {
  const p = person(A); const T0 = performance.now(); SZ = { id: A.id, t0: T0, dur: A.id === 'bach' ? 9000 : A.id === 'angler' ? 8500 : 6500, fertig: false };
  if (A.id === 'bach') SZ.weg = bootWeg();
  if (A.sf && p) safe(() => root.ui && ui.toast(satz(A, p, 'h2'), false, true));   // schon erfüllt beim Start: Geschichte in einem Zug
  safe(() => SIM().bubble(p, 'herz', true)); safe(() => root.SND && SND.play('blase'));
}
function szeneTick() { if (!SZ) return; const t = performance.now() - SZ.t0; if (t >= SZ.dur && !SZ.fertig) { SZ.fertig = true; const A = rec(SZ.id); SZ = null; if (A && A.st === 2) belohnen(A, false); } }
function albumSeite(A, p, foto) {
  const AL = root.ALBUM; if (!AL) return; const id = 'gs:' + A.id, w = ortWelt(A), gs = { id: A.id, n: p ? (p.first + (p.last ? ' ' + p.last : '')) : '', d: day() }, txt = albumText({ gs }), bild = A.id === 'laterne' ? 'laterne' : A.pk ? 'marke' : 'blume';   // Zeichnung, solange das Foto noch fehlt
  if (foto && AL.snap && imBild(w[0], w[1])) { setTimeout(() => safe(() => { AL.snap(id, w[0], w[1], txt, { gs, bild }); AL.klick({ seite: id }); }), 160); }   // 2 Bilder warten: Andenken ist dann schon im Spielbild
  else { safe(() => { AL.wunsch(id, w[0], w[1], txt, { gs, bild }); }); fotoFahrt(id, w, foto); }   /* 31-BUG: nicht im Bild → kurze Kamerafahrt hin, dann echtes Foto (wie „Fogwick wächst“) */
}
// 31-BUG: echtes Foto vom Ort der Geschichte – wie bei „Fogwick wächst“ fährt die Kamera in einer ruhigen Lücke kurz hin (REGIE), dann fotografiert ALBUM.wunsch den Ort (ohne Symbole, nur bei Tag)
const FAHRT = new Map();   // Seite → Spieltag des letzten Versuchs (nicht im Spielstand)
function fotoFahrt(id, w, klick) {
  const RG = root.REGIE, AL = root.ALBUM; if (!AL || !w) return false; if (!RG || !RG.enabled || !RG.request) { if (klick) safe(() => AL.klick({ seite: id })); return false; }
  const h = S().time * 24; if (h < 7 || h > 19.5) return false; FAHRT.set(id, day());
  const hat = () => { const s = AL.seiten.find(q => q.id === id); return !s || (s.fotos || []).filter(Boolean).length > 0; }, gid = id.slice(3), T = l => ((root.GESCHTXT || {})[l] || {})['g_' + gid + '_t'] || '';
  return RG.request('gsfoto:' + id, () => { if (hat()) return null; const z = Math.min(5, Math.max(G().cine.get().z + 1, 3.5));
    return [['camTo', w[0], w[1], z, 1.6], ['text', { de: 'Fürs Album: ' + T('de'), en: 'For the album: ' + T('en') }, 1.4], ['call', () => safe(() => AL.wunsch(id, w[0], w[1]))], ['wait', 0.6], ['call', () => safe(() => AL.klick({ seite: id }))], ['wait', 0.9], ['back', 1.2]]; }, { live: 1, valid: () => !hat() });
}
function fotoNachholen() {   // Seiten ohne Foto (z. B. nach einer Postkarte, alte Stände) und das gemalte Film-Bild der Hexe bekommen ein echtes Foto vom Ort – höchstens eine Fahrt je Seite und Spieltag
  const AL = root.ALBUM; if (!AL || !AL.seiten || SZ || (root.REGIE && (REGIE.busy || REGIE.pending)) || hour() < 7 || hour() > 19.5) return; const d = day();
  for (const s of AL.seiten) { if (!/^gs:/.test(s.id) || s.id === 'gs:?' || FAHRT.get(s.id) === d) continue; const n = (s.fotos || []).filter(Boolean).length;
    if (s.id === 'gs:hexe' && n && !s.echt) { const A = rec('hexe'); if (A && A.x != null && AL.neuFoto) { AL.neuFoto(s.id, (A.x + 3) * 16, (A.y + 3) * 16); if (fotoFahrt(s.id, [(A.x + 3) * 16, (A.y + 3) * 16])) return; } continue; }
    if (!n && s.wunsch && fotoFahrt(s.id, s.wunsch)) return; }
}
setInterval(() => safe(() => { if (G() && G().S && !G().paused) fotoNachholen(); }), 20000);
function imBild(x, y) { const V = G() && G().view, c = document.getElementById('game'); if (!V || !c) return false; const s = V.toScreen(x, y, 0), sx = s[0] - V.cam.x, sy = s[1] - V.cam.y; return sx > 40 && sy > 40 && sx < c.width - 40 && sy < c.height - 40; }
function belohnen(A, still) {
  const p = person(A), d = day(); A.st = 3; A.ld = d; delete A.dl; rollen();
  if (A.id === 'angler') { const e = stegEnde(); if (e) { A.sx = e.x; A.sy = e.y; A.swx = e.wx; A.swy = e.wy; } }
  if (A.id === 'bach') A.anl = anlegerOrt();
  if (A.id === 'laterne') { const s = S(); s.stat = s.stat || {}; s.stat.wilmaSeen = (s.stat.wilmaSeen || 0) + 2; const L = SIM().bOf(A.lb), bk = L && s.b.find(b => b.t === 'bank' && cheb(b.x, b.y, L.x, L.y) <= 1); if (bk) { A.bk = bk.id; let bd = 99; for (let y = bk.y - 1; y <= bk.y + 1; y++) for (let x = bk.x - 1; x <= bk.x + 1; x++) if (gehbar(x, y) && !nass(x, y)) { const d = Math.abs(x - bk.x) + Math.abs(y - bk.y) + (x === L.x && y === L.y ? 9 : 0); if (d < bd) { bd = d; A.bx2 = x; A.by2 = y; } } } }   // Ruf „Geheimnisvoll“ +
  if (p) { const cap = root.LW && LW.deckel ? LW.deckel(p) : 100; p.fav = Math.max(p.fav || 0, Math.min(cap, (p.fav || 0) + 15)); p.favMax = Math.max(p.favMax || 0, p.fav); p.glow = Math.max(p.glow || 0, 2);
    safe(() => root.PEOPLE.mem(p, 'gesch_' + A.id + (pname() ? '' : '_0'), { n: pname() || undefined })); }   // ohne Spielernamen: Zeile ohne „dank …“
  safe(() => SIM().stat('gesch')); albumSeite(A, p, !still);
  if (!still && p) { safe(() => root.ui && ui.toast(satz(A, p, 'ende'), false, true)); safe(() => SIM().bubble(p, 'herz', true)); }
}
function postkarte(A) {
  const p = person(A); if (!p) return; safe(() => root.G.post.add({ kind: 'info', who: p.first + (p.last ? ' ' + p.last : ''), title: tx('g_karte_t'), lines: [tx('g_' + A.id + '_t'), (en() ? '“' : '„') + tx('g_' + A.id + '_ende') + (en() ? '”' : '“'), tx('g_karte_gruss', { n: p.first })], gesch: A.id }));
  A.pk = 1; belohnen(A, true);
}
function albumText(s) { const g = s.gs || {}; return tx('g_alb_kopf', { t: tx('g_' + g.id + '_t'), n: g.n || '' }) + '. ' + (en() ? '“' : '„') + tx('g_' + g.id + '_ende') + (en() ? '”' : '“'); }
function albumZaehl() { const AL = root.ALBUM, n = AL ? AL.seiten.filter(s => /^gs:/.test(s.id)).length : 0, m = root.GESCHKAT ? GESCHKAT.ALLE : 18; return n >= m ? tx('g_zaehl_alle', { n, m }) : tx('g_zaehl', { n }); }

// ------------------------------------------------------------------------------------------------ Andenken-Orte
function anlegerOrt() {   // Fluss-Ende an der Lovers’ Bench: Wasserfeld mit Ufer im Norden
  const b = besAt('liebe'), x0 = b ? b.x : 66, y0 = b ? b.y + 1 : 22; let best = null, bd = 99;
  for (let y = y0 - 1; y <= y0 + 2; y++) for (let x = x0 - 4; x <= x0 + 3; x++) if (terAt(x, y) === TER().WATER && !nass(x, y - 1) && !(root.BESONDER && BESONDER.blocks(x, y - 1) && x >= x0 && x <= x0 + 1)) { const d = Math.abs(x - (x0 - 1)) + Math.abs(y - y0) * 2; if (d < bd) { bd = d; best = [x, y]; } }
  return best; }
function bootWeg() {   // Wasserweg von der Mühle bis zur Lovers’ Bench (Breitensuche, einmal je Szene)
  const m = besAt('muehle'), a = m ? [m.x + 2, m.y + 1] : [57, 28], A = rec('bach'), z = (A && A.anl) || anlegerOrt() || [65, 22]; if (!nass(a[0], a[1]) || !nass(z[0], z[1])) return null;
  const s = SIM(), M = s.MW, prev = new Map(), q = [a], key = c => c[1] * M + c[0]; prev.set(key(a), null);
  while (q.length) { const c = q.shift(); if (c[0] === z[0] && c[1] === z[1]) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + dx, c[1] + dy]; if (n[0] < 40 || n[1] < 12 || n[0] > 80 || n[1] > 55 || prev.has(key(n)) || !nass(n[0], n[1])) continue; prev.set(key(n), c); q.push(n); } }
  if (!prev.has(key(z))) return null; const out = []; for (let c = z; c; c = prev.get(key(c))) out.push([c[0] * 16 + 8, c[1] * 16 + 8]); return out.reverse();
}

// ------------------------------------------------------------------------------------------------ Bild-Takt: Denkblasen, Hüpfen, Flackern (eigene Schleife, je Bild nur ≤ 3 Personen)
const VIS = {}; let hopP = new Set(), flk = null, nbT = 0, nbBoot = null;
function frame() {
  requestAnimationFrame(frame); if (AUS || !S() || !G() || !G().view) return; const g = st(); if (!g) return;
  szeneTick(); const t = performance.now(), Z = root.ZSBLASE, V = G().view, near = V.SCALE >= NAH, keep = new Set();
  for (const [pid, id] of ROLLE) { const A = g.a[id], p = pById(pid); if (!A || !p) continue; const da = amOrt(p, A), v = VIS[pid] || (VIS[pid] = { an: false, t: 0, bz: false });
    if (da && !v.an) { v.an = true; v.t = t; v.bz = false; if (A.dir != null && !(A.id === 'angler' && A.st >= 2)) p._dir = A.dir; else if (A.id === 'angler' && A.st >= 2) p._dir = dirZu(0, 0, A.swx || 0, A.swy || 1); }
    if (!da) { v.an = false; continue; }
    if (A.st === 2) {   // erfüllt: springt, winkt, Herz-Blase
      const ph = (t / 1000) % 3; if (ph < 1.1) { p.lift = Math.round(Math.abs(Math.sin(ph * Math.PI * 2.7)) * 2); keep.add(p); }
      if (Z && ART() && ph < 1.6) Z.push(ART().blase('herz'), p.x, p.y - 3, HZ() - 3 + (p.lift || 0), Math.min(1, ph * 4, (1.6 - ph) * 3), 0);
    } else if ((A.st === 1) && Z && ART()) {   // Denkblase beim Ankommen, 3 s, nur nah
      if (!v.bz && near && t - v.t > 300) { v.bz = true; v.b0 = t; }
      if (v.bz && t - v.b0 < 3000) { const k = (t - v.b0) / 3000, K = kat(id); Z.push(ART().blase(lvl(p) >= 1 && K ? K.bild : 'punkte'), p.x, p.y - 3, HZ() - 3, Math.min(1, (t - v.b0) / 250, (1 - k) * 6), Math.min(1, (t - v.b0) / 300)); }
    }
  }
  for (const p of hopP) if (!keep.has(p)) delete p.lift; hopP = keep;
  // Laterne: um 21:40 dreimal flackern (Echtzeit-Folge, damit man es sieht)
  const L = g.a.laterne; if (L && (L.st === 1 || L.st === 2)) { const h = hour(); if (h >= 21 + 40 / 60 && h < 22.2 && L.fz !== day()) { L.fz = day(); flk = { t0: t }; } } if (flk && t - flk.t0 > 2600) flk = null;
  // Nachleben Bach: an schönen Tagen treibt ab und zu ein Rindenschiffchen von der Mühle bis zur Bank
  const B = g.a.bach; if (B && B.st === 3 && !SZ) { if (!nbBoot && t > nbT) { nbT = t + 40000 + Math.random() * 30000; const h = hour(); if (h > 9 && h < 18.5 && !((S().rainT || 0) > 0)) { const w = bootWeg(); if (w) nbBoot = { w, t0: t, dur: 11000 }; } } if (nbBoot && t - nbBoot.t0 > nbBoot.dur) nbBoot = null; }
}

// ------------------------------------------------------------------------------------------------ Zeichnen in der Welt (über BESONDER.draw, auch auf der Nah-Ebene)
function weg(w, q) { if (!w || w.length < 2) return w ? w[0] : null; const f = Math.max(0, Math.min(1, q)) * (w.length - 1), i = Math.min(w.length - 2, Math.floor(f)), r = f - i; return [w[i][0] + (w[i + 1][0] - w[i][0]) * r, w[i][1] + (w[i + 1][1] - w[i][1]) * r]; }
let NP = null, AUS = false;   // AUS: nur für Leistungs-Vergleiche (GESCH.aus = true)   // Bild-Puffer von render.js (KIND/DEP), über NAH.frame gereicht: Gebäude vor einem Andenken verdecken es wie eine Figur
const HZ = () => (root.PEOPLEART && PEOPLEART.headZ) || 10, LAMPZ = 22;
const SV = [[1, 0.5], [-1, 0.5], [1, -0.5], [-1, -0.5]], svOf = (wx, wy) => [wx - wy, (wx + wy) / 2];   // Welt-Richtung → Bildschirm-Richtung
function zeichne(ctx, toScreen, cx, cy, VW, VH, night, tk) {
  if (AUS) return; const g = S() && S().flags && S().flags.gesch, Ar = ART(); if (!g || !Ar) return; const t = performance.now(), q6 = Math.max(0, Math.min(6, Math.round(night * 6))), LL = 1 - q6 / 6 * 0.62, BB = q6 / 6 * 0.1;
  const N = NP, KIND = N && N.KIND, DEP = N && N.DEP, BW = N && N.W, nK = KIND ? KIND.length : 0;
  const frei = (vx, vy, D) => { if (!KIND) return true; const i = (vy + cy) * BW + vx + cx; return !(i >= 0 && i < nK && KIND[i] === 2 && DEP[i] > D + 3); };
  const farbe = (r, gg, b) => 'rgb(' + (r * LL | 0) + ',' + (gg * (LL + BB * 0.3) | 0) + ',' + Math.min(255, b * (LL + BB) | 0) + ')';
  // Bild Punkt für Punkt, mit Tiefe (Weltpunkt wx/wy = Fußpunkt, wz = Höhe, ax/ay = Bildpunkt des Fußpunkts)
  const blit = (im, wx, wy, wz, ax, ay) => { const s = toScreen(wx, wy, wz || 0), X = Math.round(s[0] - cx - ax), Y = Math.round(s[1] - cy - ay); if (X > VW || Y > VH || X + im.width < 0 || Y + im.height < 0) return;
    const P = Ar.pixel(im), cc = im._cc || (im._cc = []), C2 = cc[q6] || (cc[q6] = (() => { const o = []; for (let k = 0; k < P.length; k += 5) o.push(farbe(P[k + 2], P[k + 3], P[k + 4])); return o; })()), D0 = wx + wy;
    let fs = ''; for (let k = 0, n = 0; k < P.length; k += 5, n++) { const vx = X + P[k], vy = Y + P[k + 1]; if (!frei(vx, vy, D0 + (wz || 0) + (ay - P[k + 1]))) continue; if (C2[n] !== fs) { fs = C2[n]; ctx.fillStyle = fs; } ctx.fillRect(vx, vy, 1, 1); } };
  const px = (X, Y, c, a, D) => { if (D != null && !frei(X, Y, D)) return; ctx.globalAlpha = a == null ? 1 : a; ctx.fillStyle = c; ctx.fillRect(X, Y, 1, 1); };
  const kq = ctx.getTransform && ctx.getTransform().a >= 1.9 ? 2 : 1, iq = 1 / kq;   // 31-HDFIG: auf der Nah-Ebene (2× fein) Linien (Angelrute, Schnur …) in feinen Punkten, passend zur HD-Figur
  const pl = (X, Y, D) => { if (D == null || frei(Math.floor(X), Math.floor(Y), D)) ctx.fillRect(X, Y, iq, iq); };   // Linien-Punkt: Farbe/Alpha einmal je Linie
  const linie = (x0, y0, x1, y1, c, a, D) => { x0 = Math.round(x0 * kq); y0 = Math.round(y0 * kq); x1 = Math.round(x1 * kq); y1 = Math.round(y1 * kq); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0; ctx.globalAlpha = a == null ? 1 : a; ctx.fillStyle = c; for (;;) { pl(x0 * iq, y0 * iq, D); if ((x0 === x1 && y0 === y1) || n++ > 200 * kq) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } ctx.globalAlpha = 1; };
  const glanz = (wx, wy, wz, r, rgb, k) => { const hs = toScreen(wx, wy, wz), HX = Math.round(hs[0] - cx), HY = Math.round(hs[1] - cy); if (HX < -r || HY < -r || HX > VW + r || HY > VH + r) return; const gs = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(HX, HY, 0, HX, HY, r); gr.addColorStop(0, 'rgba(' + rgb + ',' + k + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); ctx.fillStyle = gr; ctx.fillRect(HX - r, HY - r, r * 2, r * 2); ctx.globalCompositeOperation = gs; };
  const boot = (wx, wy, ph) => { const bob = Math.round(Math.sin(t / 380 + ph) * 0.6); blit(Ar.spr('schiff'), wx, wy, 0, 2, 3 - bob); const s = toScreen(wx, wy, 0), X = Math.round(s[0] - cx), Y = Math.round(s[1] - cy) + 1; ctx.globalAlpha = 0.4 * (1 - night * 0.5); ctx.fillStyle = '#e6f4fa'; ctx.fillRect(X - 3, Y, 1, 1); ctx.fillRect(X + 3, Y, 1, 1); ctx.globalAlpha = 1; };
  for (const id in g.a) { const A = g.a[id], p = person(A), da = amOrt(p, A), fx = p ? p.x : 0, fy = p ? p.y - 3 : 0, D = fx + fy;
    if (id === 'bach') {
      if (da && A.st < 3) blit(Ar.spr('stumpf'), fx - 6, fy + 3, 0, 3, 4);   // Baumstumpf neben ihm
      if (A.st === 3 && A.anl) { const [ax, ay] = A.anl, wx0 = ax * 16 + 5, wy0 = ay * 16 - 3, im = Ar.anleger(); blit(im.c, wx0, wy0, 0, im.ax, im.ay);
        boot(wx0 - 3, wy0 + 10, 0); boot(wx0 + 9, wy0 + 8, 2.1); boot(wx0 + 2, wy0 + 13, 4.2); }   // drei Rindenschiffchen am Anleger
    } else if (id === 'laterne') {
      const L = SIM().bOf(A.lb); if (!L) continue; const lx = L.x * 16 + 8, ly = L.y * 16 + 8;
      if (da && A.st < 3 && (p._dir === 0 || p._dir === 1)) blit(Ar.spr('heft'), fx, fy, 4, -1, 1);   // Notizbuch in der Hand
      if (flk && night > 0.15 && (A.st === 1 || A.st === 2)) { const q = (t - flk.t0) / 2600, aus = [0.08, 0.3, 0.52].some(a => q > a && q < a + 0.07), hell = [0.16, 0.38, 0.6].some(a => q > a && q < a + 0.05);   // dreimal: kurz aus, kurz grell
        if (aus) { const hs = toScreen(lx, ly, LAMPZ), HX = Math.round(hs[0] - cx), HY = Math.round(hs[1] - cy), gr = ctx.createRadialGradient(HX, HY, 0, HX, HY, 24); gr.addColorStop(0, 'rgba(6,8,20,.8)'); gr.addColorStop(1, 'rgba(6,8,20,0)'); ctx.fillStyle = gr; ctx.fillRect(HX - 24, HY - 24, 48, 48); const gs = toScreen(lx, ly, 0), GX = Math.round(gs[0] - cx), GY = Math.round(gs[1] - cy), g2 = ctx.createRadialGradient(GX, GY, 0, GX, GY, 30); g2.addColorStop(0, 'rgba(6,8,20,.35)'); g2.addColorStop(1, 'rgba(6,8,20,0)'); ctx.fillStyle = g2; ctx.fillRect(GX - 30, GY - 15, 60, 30); }
        if (hell) glanz(lx, ly, LAMPZ, 18, '255,236,180', 0.6); }
      if (A.st === 3 && night > 0.2) glanz(lx, ly, LAMPZ, 20, '255,200,120', Math.min(1, (night - 0.2) * 2) * 0.2);   // brennt ruhig, einen Hauch heller
      if (A.st === 3) { const bk = A.bk && SIM().bOf(A.bk); if (bk) blit(Ar.spr('heftAuf'), bk.x * 16 + 8, bk.y * 16 + 8, 4, 2, 1); }   // „Last Page“ auf der Bank
    } else if (id === 'angler') {
      if (da) { const st2 = A.st >= 2 && A.sx != null, wx = st2 ? (A.swx || 0) : A.wx, wy = st2 ? (A.swy == null ? 1 : A.swy) : A.wy, u = svOf(wx, wy), s0 = toScreen(fx, fy, 0), X = Math.round(s0[0] - cx), Y = Math.round(s0[1] - cy);
        const hx = X + Math.round(u[0] * 2), hy = Y - 5, tx2 = X + Math.round(u[0] * 10), ty2 = Y - 12 + Math.round(u[1] * 4), rc = night > 0.5 ? '#3a2a1c' : '#5a3a1c'; linie(hx, hy, tx2, ty2, rc, 1, D + 6);
        const e = toScreen(fx + wx * (st2 ? 22 : 7), fy + wy * (st2 ? 22 : 7), 0), ex = Math.round(e[0] - cx), ey = Math.round(e[1] - cy); linie(tx2, ty2 + 1, ex, ey, '#e8e8e0', 0.5 * (1 - night * 0.4), D + 2);   // Schnur: endet am Ufer (ohne Steg) bzw. im Wasser
        if (st2) px(ex, ey, '#d8402a', 0.9, D); ctx.globalAlpha = 1; }
      if (A.st === 3 && A.sx != null) { const wx = A.swx || 0, wy = A.swy == null ? 1 : A.swy; blit(Ar.pfosten(), A.sx * 16 + 8 + wx * 6 - wy * 5, A.sy * 16 + 8 + wy * 6 + wx * 5, 0, 3, 8); }   // „The Boot“ am Steg-Pfosten
    }
  }
  // Szenen
  if (SZ) { const A = g.a[SZ.id], q = (t - SZ.t0) / SZ.dur;
    if (SZ.id === 'bach' && SZ.weg) { const c = weg(SZ.weg, Math.min(1, q / 0.85)); if (c) boot(c[0], c[1], 0); }
    if (SZ.id === 'angler' && A) { const p = person(A); if (p) { const wx = A.swx || 0, wy = A.swy == null ? 1 : A.swy, bx = p.x + wx * 22, by = p.y - 3 + wy * 22;
      if (q > 0.25 && q < 0.55) { const k = (q - 0.25) / 0.3; blit(Ar.spr('stiefel'), bx, by, Math.sin(k * Math.PI) * 8, 1, 3); }
      if (q > 0.6 && q < 0.95) { const k = (q - 0.6) / 0.35; blit(Ar.spr('fisch'), bx, by, Math.sin(k * Math.PI) * 9 + (Math.floor(t / 120) % 2), 2, 2); }
      if (q > 0.2 && q < 0.3 || q > 0.55 && q < 0.65) { const e = toScreen(bx, by, 0), X = Math.round(e[0] - cx), Y = Math.round(e[1] - cy); for (let i = -3; i <= 3; i++) px(X + i, Y + (i & 1), '#e6f4fa', 0.7); ctx.globalAlpha = 1; } } }
    if (SZ.id === 'laterne' && A) { const L = SIM().bOf(A.lb); if (L) glanz(L.x * 16 + 8, L.y * 16 + 8, LAMPZ, 28, '255,214,140', Math.sin(Math.min(1, q) * Math.PI) * 0.45); }
  }
  if (nbBoot) { const c = weg(nbBoot.w, (t - nbBoot.t0) / nbBoot.dur); if (c) boot(c[0], c[1], 1.3); }
  ctx.globalAlpha = 1; void tk; void SV;
}

// ------------------------------------------------------------------------------------------------ Einhängen (ohne fremde Dateien zu ändern: BESONDER.draw, STORY.openFile, G.on('event'))
function haken() {   // jeder Haken einzeln; was noch fehlt, wird später nochmal versucht
  const R = root, GG = R.G; let ok = true;
  try { if (R.BESONDER && BESONDER.draw) { if (!BESONDER.draw._gs) { const o = BESONDER.draw, w = function () { const r = o.apply(this, arguments); try { zeichne.apply(null, arguments); } catch (e) { if (!w.e) { w.e = 1; console.warn('GESCH draw', e); } } return r; }; w._gs = 1; BESONDER.draw = w; } } else ok = false; } catch (e) { ok = false; }
  try { if (R.STORY && STORY.openFile) { if (!STORY.openFile._gs) { const o = STORY.openFile, w = function (p) { try { if (tipp(p)) return; } catch (e) { console.warn('GESCH tipp', e); } return o.apply(this, arguments); }; w._gs = 1; STORY.openFile = w; } } else ok = false; } catch (e) { ok = false; }
  try { if (GG && GG.person) { if (!GG.person._gs) { const o = GG.person, w = function (q) { const d = o.apply(this, arguments); try { if (d && ROLLE.size) { const id = ROLLE.get(d.id), A = id && rec(id), p = A && pById(d.id); if (amOrt(p, A)) d.doing = tx(A.st === 2 ? 'g_tut_froh' : id === 'angler' && A.st >= 2 ? 'g_tut_angler2' : 'g_tut_' + id); } } catch (e) { /* egal */ } return d; };   // „gerade: …“ am Ort
    for (const k in o) if (k[0] === '_') w[k] = o[k]; w._gs = 1; GG.person = w; } } else ok = false; } catch (e) { ok = false; }
  try { if (R.NAH && NAH.frame) { if (!NAH.frame._gs) { const o = NAH.frame, w = function (P) { if (P) NP = P; return o.apply(this, arguments); }; w._gs = 1; NAH.frame = w; } } else ok = false; } catch (e) { ok = false; }   // Tiefen-Puffer fürs Verdecken
  try { if (GG && GG.on) { if (!haken.ev) { haken.ev = 1; GG.on('event', e => { if (e && e.type === 'day') try { tag(); } catch (er) { console.warn('GESCH tag', er); } }); } } else ok = false; } catch (e) { ok = false; }
  return ok;
}
(function warte(n) { if (!haken() && n < 120) setTimeout(() => warte(n + 1), 250); if (S()) st(); })(0);
setInterval(() => { try { haken(); } catch (e) { /* egal */ } }, 4000);   // andere Module umhüllen G.person/STORY später neu → Haken bleibt drin
requestAnimationFrame(frame);

// ------------------------------------------------------------------------------------------------ Testhilfe (nur für Prüfskripte)
const test = {
  start(id, pid) { const K = kat(id); if (!K) return null; const A = starte(K, pid); return A ? JSON.parse(JSON.stringify(A)) : null; },
  rolle: id => { const A = rec(id); return A ? A.p[0] : 0; },
  tag, zustand: () => JSON.parse(JSON.stringify(st())),
  loese(id) {   // die Handlung in der Welt wirklich ausführen (Gold reicht in den Test-Ständen)
    const s = SIM(), A = rec(id); if (!A) return false; const g0 = S().gold; S().gold = Math.max(S().gold, 50000); let n = 0;
    if (id === 'bach') { for (let x = BACH_A[0]; x <= BACH_B[0]; x++) if (!nass(x, BACH_B[1]) && s.paint('pond', x, BACH_B[1], true)) n++; }
    if (id === 'laterne') { const L = s.bOf(A.lb); for (const [dx, dy] of [[1, 1], [1, 0], [0, 1], [1, -1], [-1, 1], [-1, 0], [0, -1], [-1, -1]]) if (G().canPlace('bank', L.x + dx, L.y + dy) && G().place('bank', L.x + dx, L.y + dy)) { n++; break; } }
    if (id === 'angler') { const T = TER(); let best = null;   // Uferfeld mit 4 freien Seefeldern in einer Linie suchen
      for (let y = 33; y <= 44; y++) for (let x = 25; x <= 41; x++) { if (nass(x, y)) continue; for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { let ok = true, w = 0; for (let i = 1; i <= 4; i++) { const X = x + dx * i, Y = y + dy * i; if (terAt(X, Y) !== T.WATER || !SEE(X, Y) || !s.canPaint('road_dirt', X, Y)) { ok = false; break; } w += (terAt(X + dy, Y + dx) === T.WATER) + (terAt(X - dy, Y - dx) === T.WATER); } if (ok && (!best || w > best[4])) best = [x, y, dx, dy, w]; } }   // möglichst weit in den See (Wasser links und rechts)
      if (best) for (let i = 1; i <= 4; i++) if (s.paint('road_dirt', best[0] + best[2] * i, best[1] + best[3] * i, true)) n++; }
    S().gold = g0; delete A._tv; return n; },
  pruefe(id) { const A = rec(id); return A ? !!LOES[id](A) : null; },
  szene(id) { const A = rec(id); if (!A) return false; szene(A); return true; },
  karte(id) { const A = rec(id); if (!A) return false; postkarte(A); return true; },
  hinstellen(id) {   // Person sofort an den Ort setzen (Fenster egal) – für Bilder
    const A = rec(id), p = person(A); if (!p) return false; const [x, y] = ortVon(A); safe(() => { if (p.loc) { const b = SIM().bOf(p.loc); if (b) b.inside = b.inside.filter(q => q !== p.id); } });
    p.loc = 0; p.path = null; p.st = 'out'; p.x = x * 16 + 8; p.y = y * 16 + 11; p.act = { type: 'freizeit', sub: 'gesch', gs: id, see: 1, bid: 0, until: now() + 60 }; delete VIS[p.id]; return true; },
  get szeneAn() { return !!SZ; },
};
root.GESCH = { get _np() { return NP ? 1 : 0; }, set aus(v) { AUS = !!v; }, get aus() { return AUS; }, tag, termin, puls, frageInfo, fragen, gewohnheit, albumText, albumZaehl, tx, test, get rollen() { return [...ROLLE.entries()]; }, rec };
})(window);
