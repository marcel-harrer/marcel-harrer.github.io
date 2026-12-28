// Fogwick 1985 – Flächen-Kern (Etappe E1): Park, Feld, Weide, Forst, Marktplatz (+ Beet nur für alte Deko-Blumen, optional).
// Friedhof ist KEINE Fläche (Grundkonzept Punkt 41) – bleibt Gebäude 3×3.
// Eigenständig, keine Grafik, kein DOM. Browser: window.FLAECHE · Node: module.exports.
// Datenmodell: FL = Uint16Array(MW*MH) (0 = keine, sonst Flächen-ID) + S.fl = { next, salt, list: { id: { typ, lv, seed, n, cx, cy, box:[x0,y0,x1,y1], mp:[x,y], an?, alt?, name?, herkunft? } } }
// Gespeichert: nur FL (Lauflängen-String S.flR) + S.fl. Auto-Inhalt wird NIE gespeichert: deterministisch aus Weltkoordinaten-Hash + Welt-Salz + Stufe.
// Kleine Teile hängen NUR vom eigenen Feld ab (nicht von Rand/Größe) → Anbauen ändert keine bestehenden Bänke/Wege/Beete.
// Große Teile + Mittelpunkt liegen an gespeicherten Ankern (fl.an, fl.mp) und bleiben, solange sie in der Fläche liegen.
(function (root) {
'use strict';

// ---------- Flächen-Katalog (Daten) ----------
// max: Maximalgröße je Stufe 1–4 · minBreite: jedes Feld muss in einem minBreite×minBreite-Block der Fläche liegen
// kostenFeld: Baukosten je Feld · upFeld: Unterhalt je Feld/Tag je Stufe · lvKosten: Ausbau 1→2, 2→3, 3→4 (Eichgröße)
// wirk: Eichpunkt nRef (alte Gebäudegröße) → bei n = nRef genau die alten Werte; Reichweite r = r0 + k·√n; Stärke sättigt bei 2× Eichwert
// gross: große Teile, ok(n, lv) entscheidet, s = Kantenlänge (quadratisch → gültig in allen 4 Drehungen)
const FLDEF = {
  park: { welle: 1, max: [9, 16, 25, 36], minBreite: 2, start: 2, kostenFeld: 100, upFeld: [2.5, 3, 3.5, 4.25], lvKosten: [300, 550, 900], begehbar: 1,
    wirk: { nRef: 4, rRef: 5, k: 0.8, au: [['gruen', 4, 5], ['sicher', -1, 2, 'nachts']], fx: { P: 3, r: 5 }, stufe: [1, 1.13, 1.27, 1.43] },
    weg: { P: 4, k: 'weg', ab: 10 },   // kleine Parks (≤ 9) ohne Weg-Raster
    // Kleine Parks (≤ 9 Felder): Kleinteile im Unterraster 2×2 je Feld (Viertel-Felder), fest gespeichert in fl.q, bleiben beim Anbauen
    viertel: { bisN: 9, satz: ['baum', 'baum', 'bank', 'bank', 'laterne', 'beet', 'beet'] },
    // Größe = große Teile; Stufe = Ausstattung (Beete ab 2, Bänke+Laternen ab 3, Tor+Brunnen ab 4 – auf jeder Größe). Pavillon auch klein ab Stufe 3.
    // Reihenfolge = Vorrang. Große Teile zuerst (Mitte), dann fester Kern (Brunnen + Bank + 1 Baum, jede Stufe, auch 2×2), dann Stufen-Ausstattung (rand: lieber am Rand, darf
    // einem neuen großen Teil weichen). Beet (Stufe 2) kommt nach dem Brunnen und nimmt ihm nie den Platz.
    gross: [{ k: 'spielecke', ok: n => n >= 25, s: () => 2 }, { k: 'musikpavillon', ok: n => n >= 36, s: () => 2 }, { k: 'teich', ok: n => n >= 9, s: n => n >= 25 ? 2 : 1 },
      { k: 'pavillon', ok: (n, lv) => n >= 16 || lv >= 3, s: () => 1 }, { k: 'brunnen', ok: () => true, s: () => 1 },
      { k: 'bank', ok: () => true, s: () => 1, rand: 1 }, { k: 'baum', ok: () => true, s: () => 1, rand: 1 },
      { k: 'laterne', ok: (n, lv) => lv >= 3, s: () => 1, rand: 1 }, { k: 'beet', ok: (n, lv) => lv >= 2, s: () => 1, rand: 1 }],
    tor: 4 },
  feld: { welle: 1, max: [16, 36, 64, 144], minBreite: 1, kostenFeld: 20, upFeld: [0, 0, 0, 0], lvKosten: [200, 450, 800], farm: 3, ertragStufe: [1, 1.15, 1.3, 1.5],
    wirk: { nRef: 1, rRef: 1, k: 0.25, au: [['gruen', 1, 1, 'land'], ['geruch', -1, 1, 'duenger']], fx: null, stufe: [1, 1, 1.1, 1.2] },
    gross: [{ k: 'vogelscheuche', ok: n => n >= 6, s: () => 1 }, { k: 'wasserfass', ok: (n, lv) => n >= 9 && lv >= 2, s: () => 1 }, { k: 'leiterwagen', ok: (n, lv) => n >= 16 && lv >= 4, s: () => 1 }], zaunAb: 2 },
  weide: { welle: 1, max: [16, 36, 64, 144], minBreite: 1, kostenFeld: 25, upFeld: [0.3, 0.35, 0.4, 0.5], lvKosten: [250, 500, 900], farm: 2, ertragStufe: [1, 1.15, 1.3, 1.5],
    wirk: { nRef: 9, rRef: 2, k: 0.3, au: [['gruen', 1, 2, 'land'], ['geruch', -1, 2, 'stall']], fx: null, stufe: [1, 1, 1.1, 1.2] },
    gross: [{ k: 'traenke', ok: n => n >= 6, s: () => 1 }, { k: 'unterstand', ok: (n, lv) => n >= 25 && lv >= 2, s: () => 2 }, { k: 'heuraufe', ok: (n, lv) => n >= 6 && lv >= 2, s: () => 1 },
      { k: 'milchkannen', ok: (n, lv) => n >= 9 && lv >= 3, s: () => 1, rand: 1 }, { k: 'baum', ok: (n, lv) => n >= 12 && lv >= 3, s: () => 1, rand: 1 }], zaunAb: 1 },
  forst: { welle: 2, max: [25, 49, 100, 196], minBreite: 1, kostenFeld: 15, upFeld: [0.1, 0.1, 0.15, 0.2], lvKosten: [300, 600, 1000], holz: 0.2,
    wirk: { nRef: 9, rRef: 3, k: 0.4, au: [['gruen', 2, 3, 'wald'], ['laerm', 1, 2, 'daempft']], fx: { P: 0.6, r: 3 }, stufe: [1, 1.1, 1.2, 1.3] },
    weg: { P: 6, k: 'waldweg', ab: 49 },
    gross: [{ k: 'holzstapel', ok: n => n >= 16, s: () => 1 }, { k: 'hochsitz', ok: (n, lv) => n >= 36 && lv >= 2, s: () => 1 }, { k: 'foersterhuette', ok: (n, lv) => n >= 100 && lv >= 3, s: () => 2 },
      { k: 'futterkrippe', ok: (n, lv) => n >= 12 && lv >= 2, s: () => 1 }, { k: 'rastplatz', ok: (n, lv) => n >= 25 && lv >= 4, s: () => 1 }] },
  markt: { welle: 3, max: [6, 12, 20, 30], minBreite: 2, kostenFeld: 60, upFeld: [1.5, 1.8, 2.1, 2.5], lvKosten: [600, 1100, 1800], begehbar: 1,
    wirk: { nRef: 9, rRef: 4, k: 0.6, au: [['leben', 3, 4, 'markt'], ['laerm', -1, 2, 'markt']], fx: { P: 2, r: 4 }, stufe: [1, 1.15, 1.3, 1.5] },
    gross: [{ k: 'brunnen', ok: n => n >= 9, s: n => n >= 25 ? 2 : 1 }, { k: 'musikecke', ok: (n, lv) => n >= 12 && lv >= 4, s: () => 1, rand: 1 }] },
  // SPORT: Sportgelände (Rasen, Hauptsport f.hs) und Eis-Gelände (work61 Abschnitt 1/1a). Inhalt (Tribünen, Tore …) baut art-sport.js SPART.plan aus dem Rechteck → gross leer.
  sport: { welle: 3, max: [12, 24, 40, 60], minBreite: 3, start: 3, kostenFeld: 120, upFeld: [2, 3, 4.5, 6], lvKosten: [600, 1400, 3200], begehbar: 1,
    wirk: { nRef: 9, rRef: 5, k: 0.8, au: [['leben', 2, 4, 'sport'], ['laerm', -2, 3, 'jubel']], fx: { P: 1, r: 4 }, stufe: [1, 1.15, 1.3, 1.5] }, gross: [] },
  eis: { welle: 3, max: [12, 24, 40, 60], minBreite: 3, start: 3, kostenFeld: 140, upFeld: [1.5, 3, 6, 8], lvKosten: [700, 1800, 3800], begehbar: 1,
    wirk: { nRef: 9, rRef: 5, k: 0.8, au: [['leben', 2, 4, 'sport'], ['laerm', -2, 3, 'jubel']], fx: { P: 1, r: 4 }, stufe: [1, 1.15, 1.3, 1.5] }, gross: [] },
  // nur Migration (Option deko:'flaeche'): zusammenhängende gemalte Blumen ≥ 4 Felder
  beet: { welle: 0, max: [9, 16, 25, 36], minBreite: 1, kostenFeld: 20, upFeld: [0, 0, 0, 0], lvKosten: [100, 200, 300],
    wirk: { nRef: 1, rRef: 2, k: 0.3, au: [['gruen', 1, 2], ['geruch', -1, 1, 'pollen']], fx: { P: 1, r: 2 }, stufe: [1, 1, 1, 1] }, gross: [] }
};
// Alte Gebäude → Fläche (Migration). up = Unterhalt je Stufe aus sim.js BDEF (für den Ausgleich).
const ALT = { park: { typ: 'park', w: 2, h: 2, up: [10, 12, 14, 17] }, feld: { typ: 'feld', w: 1, h: 1, up: [0, 0, 0, 0], farm: 3 } };
const DEKO = { flowers: 'beet', baum: 'forst', pine: 'forst', bush: 'forst' };
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];   // Welt-Richtungen: 0 = +y (vorne), 1 = +x, 2 = −y, 3 = −x
const TEMP = 0xFFFF;
const TIER = { kuh: { je: 0.5, bild: 0.3 }, schaf: { je: 1, bild: 0.4 } }, HEU = 0.25;   /* 32-HOF [S] Heuwiese 25 % */

// ---------- Hilfen ----------
const h32 = (a, b, c) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663) ^ Math.imul(c | 0, 83492791)) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x846ca68b) >>> 0; h ^= h >>> 16; return h >>> 0; };
const hf = (a, b, c) => h32(a, b, c) / 4294967296;
const clampI = (v, a, b) => v < a ? a : v > b ? b : v;
const kh = k => { let h = 7; for (let i = 0; i < k.length; i++) h = Math.imul(h, 31) + k.charCodeAt(i) | 0; return h; };

let MW = 80, MH = 56, FL = new Uint16Array(MW * MH), D = { next: 1, salt: 1985, list: {} };
const VER = new Map(), CACHE = new Map(); let gver = 0;   // Inhalt-Cache (nicht gespeichert)
const touch = id => { VER.set(id, (VER.get(id) || 0) + 1); CACHE.delete(id); gver++; };
const inMap = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const get = id => D.list[id] || null;
const at = (x, y) => inMap(x, y) ? FL[y * MW + x] : 0;
const maxOf = f => FLDEF[f.typ].max[clampI(f.lv, 1, 4) - 1];

function neueId() { if (D.next >= TEMP - 1) kompakt(); return D.next++; }
function kompakt() {   // IDs neu vergeben, falls je ~65.000 erreicht (praktisch nie)
  const m = {}; let n = 1; for (const k of Object.keys(D.list).map(Number).sort((a, b) => a - b)) m[k] = n++;
  for (let i = 0; i < FL.length; i++) if (FL[i] && FL[i] !== TEMP) FL[i] = m[FL[i]] || 0;
  const L = {}; for (const k in D.list) L[m[k]] = D.list[k]; D.list = L; D.next = n; CACHE.clear(); VER.clear(); gver++; return m; }
function zellen(id) { const f = get(id); if (!f) return []; const o = [], [x0, y0, x1, y1] = f.box;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (FL[y * MW + x] === id) o.push(y * MW + x); return o; }
function setStats(f, cells) { let sx = 0, sy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (const i of cells) { const x = i % MW, y = (i / MW) | 0; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  f.n = cells.length; f.cx = f.n ? +(sx / f.n + 0.5).toFixed(2) : 0; f.cy = f.n ? +(sy / f.n + 0.5).toFixed(2) : 0; f.box = [x0, y0, x1, y1];
  if (f.alt && f.n <= maxOf(f)) delete f.alt; }
function neueFlaeche(typ, lv, seed) { const id = neueId(); D.list[id] = { typ, lv: lv || 1, seed: seed >>> 0, n: 0, cx: 0, cy: 0, box: [0, 0, 0, 0] }; return id; }
// Mindestbreite: Feld i bleibt nur, wenn ein b×b-Block mit i ganz in der Menge liegt (in(i) → bool)
function breitOk(i, b, inn) { if (b <= 1) return true; const x = i % MW, y = (i / MW) | 0;
  for (let oy = 0; oy < b; oy++) for (let ox = 0; ox < b; ox++) { let ok = true;
    for (let j = 0; j < b && ok; j++) for (let k = 0; k < b; k++) { const X = x - ox + k, Y = y - oy + j; if (!inMap(X, Y) || !inn(Y * MW + X)) { ok = false; break; } }
    if (ok) return true; } return false; }

// ---------- Einrichten / Speichern / Laden ----------
function init(mw, mh, S) { MW = mw | 0; MH = mh | 0; FL = new Uint16Array(MW * MH); CACHE.clear(); VER.clear(); gver++;
  if (S && S.fl && S.flR) return laden(S);
  D = { next: 1, salt: 1985, list: {} }; if (S) S.fl = D; return { ok: true, leer: true }; }
function rleEnc(a) { const o = []; let v = a[0], c = 0;
  for (let i = 0; i <= a.length; i++) { if (i < a.length && a[i] === v) { c++; continue; } o.push(c === 1 ? v.toString(36) : v.toString(36) + ':' + c.toString(36)); if (i < a.length) { v = a[i]; c = 1; } }
  return o.join(','); }
function rleDec(s, len) { const a = new Uint16Array(len); let p = 0;
  for (const t of String(s).split(',')) { if (!t) continue; const k = t.indexOf(':'), v = parseInt(k < 0 ? t : t.slice(0, k), 36), c = k < 0 ? 1 : parseInt(t.slice(k + 1), 36);
    if (!(v >= 0) || !(c > 0) || p + c > len) throw new Error('FLAECHE: RLE kaputt'); a.fill(v, p, p + c); p += c; }
  if (p !== len) throw new Error('FLAECHE: RLE Länge ' + p + ' statt ' + len); return a; }
function speichern(S) { const list = {}; for (const k in D.list) list[k] = JSON.parse(JSON.stringify(D.list[k]));
  const o = { flR: rleEnc(FL), fl: { next: D.next, salt: D.salt, list } }; if (S) { S.flR = o.flR; S.fl = D; } return o; }
function laden(S) { const fix = [];
  try { FL = rleDec(S.flR, MW * MH); } catch (e) {
    try { if (MW <= 80) throw e; const alt = rleDec(S.flR, 80 * MH); FL = new Uint16Array(MW * MH); for (let y = 0; y < MH; y++) FL.set(alt.subarray(y * 80, y * 80 + 80), y * MW); }   // K3KARTE K3-P2: Stand der Karte 80×56 → Zeilen umsetzen
    catch (e2) { fix.push(String(e.message)); FL = new Uint16Array(MW * MH); } }
  D = { next: S.fl.next || 1, salt: (S.fl.salt >>> 0) || 1985, list: {} };
  for (const k in S.fl.list || {}) { const f = S.fl.list[k]; if (FLDEF[f.typ]) D.list[k] = JSON.parse(JSON.stringify(f)); else fix.push('unbekannte Art ' + f.typ + ' (#' + k + ')'); }
  const cells = {}; for (let i = 0; i < FL.length; i++) { const v = FL[i]; if (!v) continue; if (!D.list[v]) { FL[i] = 0; fix.push('Feld ohne Fläche #' + v); continue; } (cells[v] || (cells[v] = [])).push(i); }
  for (const k in D.list) { if (!cells[k]) { delete D.list[k]; fix.push('leere Fläche #' + k + ' entfernt'); continue; } setStats(D.list[k], cells[k]); if (+k >= D.next) D.next = +k + 1; }
  for (const k in D.list) ankerPruefen(+k);   // repariert nur ungültige Anker, gültige bleiben
  S.fl = D; CACHE.clear(); VER.clear(); gver++; return { ok: true, fix }; }

// ---------- Malen: Rechteck prüfen (Vorschau für den Mal-Modus „zwei Tipps + Griffe“) ----------
// (ax, ay) = erster Tipp (Start), (bx, by) = zweiter Tipp/Griff. o.frei(x,y) → Aufrufer-Prüfung (freigeschaltet, kein Gebäude, kein Wasser/Straße)
// o.lv: Stufe neuer Flächen (1) · o.budget: Geld. Rückgabe: erlaubt (neue Felder), n/max/text („23/25“) der Gruppe am Start,
// ab (über Limit, rot), schmal (Mindestbreite), zuTeuer, blockiert, kosten. Abschneiden in Reihenfolge Abstand zum Start.
function pruefen(typ, ax, ay, bx, by, o) {
  o = o || {}; const def = FLDEF[typ]; if (!def) throw new Error('FLAECHE: unbekannte Art ' + typ);
  const x0 = clampI(Math.min(ax, bx), 0, MW - 1), x1 = clampI(Math.max(ax, bx), 0, MW - 1), y0 = clampI(Math.min(ay, by), 0, MH - 1), y1 = clampI(Math.max(ay, by), 0, MH - 1);
  const frei = o.frei || (() => true), lvP = clampI(o.lvPlus || 0, 0, 3), lvNeu = clampI((o.lv || 1) + lvP, 1, 4),   // MARKTZUG: o.lvPlus = Vorschau „nach dem Ausbauen“
    cand = [], blockiert = [], ab = [], zuTeuer = [], schmal = []; let schon = 0;
  const gleich = v => v && v !== TEMP && D.list[v] && D.list[v].typ === typ;
  // 42-FLAECHE: überlappt oder berührt das Rechteck schon eine Fläche dieser Art, wächst es von dort aus (nie ein zweites Stück daneben)
  { let bd = 1e9, bx0 = -1, by0 = -1; const nimm = (x, y, z) => { const d = Math.abs(x - ax) + Math.abs(y - ay) + z; if (d < bd) { bd = d; bx0 = x; by0 = y; } };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (gleich(FL[y * MW + x])) { nimm(x, y, 0); continue; } if ((x > x0 && x < x1 && y > y0 && y < y1) || FL[y * MW + x] || !frei(x, y)) continue; for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (inMap(X, Y) && gleich(FL[Y * MW + X])) { nimm(x, y, 1000); break; } } }
    if (bx0 >= 0) { ax = bx0; ay = by0; } }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * MW + x, v = FL[i];
    if (v) { if (gleich(v)) schon++; else blockiert.push([x, y, 'flaeche']); continue; }
    if (!frei(x, y)) { blockiert.push([x, y, 'frei']); continue; } cand.push(i); }
  const lang = x1 - x0 >= y1 - y0;   // MARKTZUG: bei Mindestbreite volle Reihen über die kurze Seite zuerst (3×3 auf Stufe 1 → 3×2 statt 2×2 + Reste)
  const key = def.minBreite > 1 ? (i => { const dx = Math.abs(i % MW - ax), dy = Math.abs(((i / MW) | 0) - ay); return (lang ? dx * 4096 + dy : dy * 4096 + dx); })
    : (i => { const dx = Math.abs(i % MW - ax), dy = Math.abs(((i / MW) | 0) - ay); return Math.max(dx, dy) * 4096 + (dx + dy) * 64; });
  cand.sort((a, b) => key(a) - key(b) || a - b);
  // Union-Find über bestehende Flächen ('e'+id) und neue Felder (Index) → Limit je zusammenwachsender Gruppe
  const par = new Map(), size = new Map(), lvG = new Map();
  const find = k => { let r = k; while (par.get(r) !== r) r = par.get(r); while (par.get(k) !== r) { const n = par.get(k); par.set(k, r); k = n; } return r; };
  const node = (k, s, l) => { if (!par.has(k)) { par.set(k, k); size.set(k, s); lvG.set(k, l); } return find(k); };
  const acc = new Set(), kf = def.kostenFeld;
  for (const i of cand) { const x = i % MW, y = (i / MW) | 0, roots = new Set();
    for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (!inMap(X, Y)) continue; const j = Y * MW + X;
      if (acc.has(j)) roots.add(find(j)); else if (gleich(FL[j])) { const f = D.list[FL[j]]; roots.add(node('e' + FL[j], f.n, Math.min(4, f.lv + lvP))); } }
    // neue Felder übernehmen die Stufe der Fläche, an die sie wachsen; o.lv gilt nur für ganz neue Flächen
    let tot = 1, lv = 0; for (const r of roots) { tot += size.get(r); lv = Math.max(lv, lvG.get(r)); } if (!lv) lv = lvNeu;
    if (tot > def.max[lv - 1]) { ab.push([x, y]); continue; }
    if (o.budget != null && (acc.size + 1) * kf > o.budget) { zuTeuer.push([x, y]); continue; }
    acc.add(i); let r = node(i, 1, 0);
    for (const q of roots) { const a = find(q), b = find(r); if (a === b) continue; par.set(a, b); size.set(b, size.get(a) + size.get(b)); lvG.set(b, Math.max(lvG.get(a), lvG.get(b))); r = b; } }
  // Ein Zug = eine Fläche: nur die Gruppe am Start (bzw. des ersten angenommenen Felds) bleibt, abgetrennte Inseln werden rot abgeschnitten
  if (acc.size) { const s0 = acc.has(ay * MW + ax) ? ay * MW + ax : acc.values().next().value, main = find(s0);
    for (const i of [...acc]) if (find(i) !== main) { acc.delete(i); ab.push([i % MW, (i / MW) | 0]); } }
  // Mindestbreite: schmale neue Felder wieder abschneiden (bis stabil)
  if (def.minBreite > 1) { const inn = j => acc.has(j) || gleich(FL[j]); let ch = true;
    while (ch) { ch = false; for (const i of [...acc]) if (!breitOk(i, def.minBreite, inn)) { acc.delete(i); schmal.push([i % MW, (i / MW) | 0]); ch = true; } } }
  // nach dem Abschneiden wieder nur das zusammenhängende Stück am Start behalten
  if (acc.size) { const inn0 = j => acc.has(j) || gleich(FL[j]), si0 = ay * MW + ax, s0 = acc.has(si0) ? si0 : acc.values().next().value, seen = new Set([s0]), st = [s0];
    while (st.length) { const i = st.pop(), x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (!inMap(X, Y)) continue; const j = Y * MW + X; if (!seen.has(j) && inn0(j)) { seen.add(j); st.push(j); } } }
    for (const i of [...acc]) if (!seen.has(i)) { acc.delete(i); ab.push([i % MW, (i / MW) | 0]); } }
  // Anzeige „n / max“: Gruppe am Startfeld (sonst größte neue Gruppe) – nach dem Abschneiden neu gezählt
  const inn = j => acc.has(j) || gleich(FL[j]), si = ay * MW + ax; let start = inMap(ax, ay) && inn(si) ? si : -1;
  const grp = s => { const seen = new Set([s]), st = [s]; let lv = 0, ids = new Set(); while (st.length) { const i = st.pop(); if (gleich(FL[i])) { ids.add(FL[i]); lv = Math.max(lv, Math.min(4, D.list[FL[i]].lv + lvP)); }
      const x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (!inMap(X, Y)) continue; const j = Y * MW + X; if (!seen.has(j) && inn(j)) { seen.add(j); st.push(j); } } }
    return { n: seen.size, lv: lv || lvNeu, ids, cells: seen }; };
  let g = null; if (start >= 0) g = grp(start); else { const seen = new Set(); for (const i of acc) { if (seen.has(i)) continue; const q = grp(i); for (const c of q.cells) seen.add(c); if (!g || q.n > g.n) g = q; } }
  const gn = g ? g.n : 0, gm = def.max[(g ? g.lv : lvNeu) - 1];
  return { typ, felder: [...acc].map(i => [i % MW, (i / MW) | 0]), erlaubt: acc.size, n: gn, max: gm, text: gn + '/' + gm, voll: ab.length > 0, gids: g ? [...g.ids] : [], glv: g ? g.lv : lvNeu,   // MARKTZUG: Flächen der Gruppe
    ab, schmal, zuTeuer, blockiert, schon, kosten: acc.size * kf, hinweis: ab.length ? 'ausbauen' : schmal.length ? 'mindestbreite' : zuTeuer.length ? 'geld' : null };
}

// ---------- Malen ausführen ----------
function malen(typ, ax, ay, bx, by, o) {
  o = o || {}; const p = pruefen(typ, ax, ay, bx, by, o); if (o.nurPruefen || !p.erlaubt) return Object.assign(p, { ids: [], neu: [], verschmolzen: [] });
  const lvNeu = clampI(o.lv || 1, 1, 4); for (const [x, y] of p.felder) FL[y * MW + x] = TEMP;
  const ids = [], neu = [], versch = [];
  for (const [sx0, sy0] of p.felder) { if (FL[sy0 * MW + sx0] !== TEMP) continue;
    const comp = [], st = [sy0 * MW + sx0], alt = new Set(), seen = new Set(st);
    while (st.length) { const i = st.pop(); comp.push(i); const v = FL[i]; if (v !== TEMP) alt.add(v); const x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (!inMap(X, Y)) continue; const j = Y * MW + X; if (seen.has(j)) continue; const w = FL[j];
        if (w === TEMP || (w && D.list[w] && D.list[w].typ === typ)) { seen.add(j); st.push(j); } } }
    let id;
    if (alt.size) { const a = [...alt].sort((p, q) => p - q); id = a[0]; const f = D.list[id];   // ältere ID bleibt, höchste Stufe, Name, Mittelpunkt der ältesten
      for (const k of a.slice(1)) { const g = D.list[k]; f.lv = Math.max(f.lv, g.lv); if (!f.name && g.name) f.name = g.name; if (g.herkunft) f.herkunft = mischHerkunft(f.herkunft, g.herkunft);
        f.an = Object.assign({}, g.an || {}, f.an || {}); if (g.q) f.q = (f.q || []).concat(g.q); herdeMisch(f, g); delete D.list[k]; CACHE.delete(k); VER.delete(k); versch.push([id, k]); }
    } else { id = neueFlaeche(typ, lvNeu, h32(D.next, D.salt, 7)); neu.push(id); }
    for (const i of comp) FL[i] = id; setStats(D.list[id], comp); ankerPruefen(id); touch(id); ids.push(id); }
  return Object.assign(p, { ids, neu, verschmolzen: versch });
}
// Start-Stück mit einem Tipp (wie Gebäude setzen): s×s ab (x, y) links oben, alle Felder müssen gehen (Park: 2×2)
function setzen(typ, x, y, o) { const s = FLDEF[typ].start || 2, p = pruefen(typ, x, y, x + s - 1, y + s - 1, o);
  if (p.erlaubt < s * s) return Object.assign(p, { ok: false, ids: [], neu: [], verschmolzen: [], grund: p.blockiert.length ? 'blockiert' : p.zuTeuer.length ? 'geld' : 'limit' });
  return Object.assign(malen(typ, x, y, x + s - 1, y + s - 1, o), { ok: true }); }
// 32-HOF: zwei Weiden wachsen zusammen – gleiche Art addiert, fremde Art wartet in fl.hX (wird verkauft, hof-tiere.js), Weide ohne Art übernimmt die andere
function herdeMisch(f, g) { if (f.typ !== 'weide' || !g.tier) return; if (!f.tier) { f.tier = g.tier; f.h = g.h || 0; f.hNeu = g.hNeu || 0; return; }
  if (f.tier === g.tier) { f.h = (f.h || 0) + (g.h || 0); if (g.hNeu) f.hNeu = (f.hNeu || 0) + g.hNeu; return; } f.hX = (f.hX || []).concat([[g.tier, (g.h || 0) + (g.hNeu || 0)]]); }
function mischHerkunft(a, b) { if (!a) return b; return { bids: (a.bids || []).concat(b.bids || []), earned: +((a.earned || 0) + (b.earned || 0)).toFixed(2), built: Math.min(a.built ?? 1e9, b.built ?? 1e9) }; }

// ---------- Entfernen (Rechteck) + Teilen per Flood-Fill ----------
// Mindestbreite: Restfelder ohne b×b-Block werden mit entfernt (mitEntfernt). Größtes Stück behält ID/Name/Anker/Mittelpunkt;
// weitere Stücke bekommen neue IDs mit gleicher Art, Stufe und gleichem Seed. o.nurPruefen → nichts ändern, nur zählen.
function entfernen(ax, ay, bx, by, o) {
  o = o || {}; const x0 = clampI(Math.min(ax, bx), 0, MW - 1), x1 = clampI(Math.max(ax, bx), 0, MW - 1), y0 = clampI(Math.min(ay, by), 0, MH - 1), y1 = clampI(Math.max(ay, by), 0, MH - 1);
  const betr = new Set(), weg = [], jeTyp = {}, raus = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * MW + x, v = FL[i]; if (!v || (o.typ && D.list[v].typ !== o.typ) || (o.nurId && v !== o.nurId)) continue; raus.push(i); betr.add(v); }
  const alt = raus.map(i => FL[i]); for (const i of raus) FL[i] = 0;
  const mit = [], mitId = [];
  for (const id of betr) { const b = FLDEF[D.list[id].typ].minBreite; if (b <= 1) continue; const cs = new Set(zellen(id)), inn = j => cs.has(j); let ch = true;
    while (ch) { ch = false; for (const i of [...cs]) if (!breitOk(i, b, inn)) { cs.delete(i); FL[i] = 0; mit.push(i); mitId.push(id); ch = true; } } }
  for (const v of alt) { const t = D.list[v].typ; jeTyp[t] = (jeTyp[t] || 0) + 1; }
  for (const v of mitId) { const t = D.list[v].typ; jeTyp[t] = (jeTyp[t] || 0) + 1; }
  if (o.nurPruefen) { for (let k = 0; k < raus.length; k++) FL[raus[k]] = alt[k]; for (let k = 0; k < mit.length; k++) FL[mit[k]] = mitId[k]; let e0 = 0; for (const t in jeTyp) e0 += jeTyp[t] * FLDEF[t].kostenFeld * (o.erstattung ?? 0.5); return { felder: raus.length, mitEntfernt: mit.length, jeTyp, nurPruefen: 1, betroffen: [...betr], mit: mit.map(i => [i % MW, (i / MW) | 0]), erstattung: Math.floor(e0) }; }   /* 42-FLAECHE: Vorschau zeigt Reste und Geld */
  const geteilt = [];
  for (const id of betr) { const r = teilen(id); if (r.weg) weg.push(id); else if (r.neu.length) geteilt.push({ id, neu: r.neu }); }
  let erstattung = 0; for (const t in jeTyp) erstattung += jeTyp[t] * FLDEF[t].kostenFeld * (o.erstattung ?? 0.5);
  return { felder: raus.length, mitEntfernt: mit.length, mit: mit.map(i => [i % MW, (i / MW) | 0]), jeTyp, betroffen: [...betr], geteilt, weg, erstattung: Math.floor(erstattung) };
}
function teilen(id) {
  const f = D.list[id], cells = zellen(id); if (!cells.length) { delete D.list[id]; CACHE.delete(id); VER.delete(id); gver++; return { weg: 1, neu: [] }; }
  const set = new Set(cells), seen = new Set(), comps = [];
  for (const s of cells) { if (seen.has(s)) continue; const c = [], st = [s]; seen.add(s);
    while (st.length) { const i = st.pop(); c.push(i); const x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (!inMap(X, Y)) continue; const j = Y * MW + X; if (set.has(j) && !seen.has(j)) { seen.add(j); st.push(j); } } }
    comps.push(c); }
  comps.sort((a, b) => b.length - a.length || Math.min(...a) - Math.min(...b));
  const h0 = f.h || 0, tot = cells.length;   /* 32-HOF: Herde nach Feldern aufteilen */
  setStats(f, comps[0]); ankerPruefen(id); touch(id); const neu = [];
  for (const c of comps.slice(1)) { const nid = neueFlaeche(f.typ, f.lv, f.seed), g = D.list[nid]; if (f.an) g.an = JSON.parse(JSON.stringify(f.an)); if (f.q) g.q = JSON.parse(JSON.stringify(f.q)); if (f.alt) g.alt = 1;
    if (f.tier) { g.tier = f.tier; g.h = Math.floor(h0 * c.length / tot); f.h = Math.max(0, (f.h || 0) - g.h); }   /* 32-HOF */
    for (const i of c) FL[i] = nid; setStats(g, c); ankerPruefen(nid); touch(nid); neu.push(nid); }
  return { weg: 0, neu };
}

// ---------- Stufe ----------
function ausbauKosten(id) { const f = get(id); if (!f || f.lv >= 4) return null; const d = FLDEF[f.typ]; return Math.round(d.lvKosten[f.lv - 1] * Math.max(1, Math.sqrt(f.n / d.wirk.nRef))); }
function ausbauen(id) { const f = get(id); if (!f || f.lv >= 4) return false; f.lv++; if (f.alt && f.n <= maxOf(f)) delete f.alt; ankerPruefen(id); touch(id); return true; }

// ---------- Anker: große Teile (fl.an = { teil: [x, y, s, dir] }), Tor (fl.an.tor = [x, y, 1, seite]) und Mittelpunkt (fl.mp) ----------
// Bestehender Anker bleibt, solange er ganz in der Fläche liegt und nichts überlappt. Neu gewählt nur, wenn er wegfällt oder die Größe wechselt.
// Neue große Teile meiden Felder mit festen Kleinteilen (Bank, Laterne) und bevorzugen Innenfelder.
function innenAbstand(cells) { const set = new Set(cells), dist = new Map(), q = [];
  for (const i of cells) { const x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (!inMap(X, Y) || !set.has(Y * MW + X)) { dist.set(i, 0); q.push(i); break; } } }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0, d = dist.get(i);
    for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (!inMap(X, Y)) continue; const j = Y * MW + X; if (set.has(j) && !dist.has(j)) { dist.set(j, d + 1); q.push(j); } } }
  return { set, dist }; }
function ankerPruefen(id) {
  const f = get(id); if (!f) return; const def = FLDEF[f.typ], cells = zellen(id), { set, dist } = innenAbstand(cells), alt = f.an || {}, an = {};
  // keine Lücken-Regel: Teile dürfen aneinander stoßen (sonst passen Teich/Spielecke in kleine Parks nicht)
  const frei = (x, y, s, bel) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (!inMap(x + i, y + j) || !set.has((y + j) * MW + x + i)) return false;
    for (const b of bel) if (x < b[0] + b[2] && x + s > b[0] && y < b[1] + b[2] && y + s > b[1]) return false; return true; };
  const ueber = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[2] && a[1] + a[2] > b[1];
  const suche = (g, s, bel) => { let best = null, bs = -Infinity;
    for (const i of cells) { const x = i % MW, y = (i / MW) | 0; if (!frei(x, y, s, bel)) continue; let md = 1e9, fest = 0;
      for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) { md = Math.min(md, dist.get((y + j) * MW + x + k)); if (!g.rand && (festesKleinteil(f, x + k, y + j) || qZellen.has((y + j) * MW + x + k))) fest++; }
      const sc = ((g.rand ? -md : md) - fest * 100) * 4294967296 + h32(x, y, f.seed ^ kh(g.k)); if (sc > bs) { bs = sc; best = [x, y, s, h32(x, y, f.seed) & 3]; } }
    return best; };
  const qAlt = (f.q || []).filter(q => set.has((q[2] >> 1) * MW + (q[1] >> 1))), qZellen = new Set(qAlt.map(q => (q[2] >> 1) * MW + (q[1] >> 1)));
  const aktiv = def.gross.filter(g => g.ok(f.n, f.lv)), gr = aktiv.filter(g => !g.rand), kl = aktiv.filter(g => g.rand);
  const big = [], klein = {};
  for (const g of gr) { const a = alt[g.k], s = g.s(f.n); if (a && a[2] === s && frei(a[0], a[1], s, big)) { an[g.k] = a; big.push(a); } }       // 1. gültige große bleiben
  for (const g of kl) { const a = alt[g.k]; if (a && frei(a[0], a[1], 1, big)) klein[g.k] = a; }                                              // 2. gültige kleine merken
  const kleinL = () => Object.values(klein);
  for (const g of gr) { if (an[g.k]) continue; const s = g.s(f.n), a = alt[g.k];                                                             // 3. fehlende große setzen
    let p = a && frei(a[0], a[1], s, big.concat(kleinL())) ? [a[0], a[1], s, a[3] | 0] : suche(g, s, big.concat(kleinL()));
    if (!p) { p = a && frei(a[0], a[1], s, big) ? [a[0], a[1], s, a[3] | 0] : suche(g, s, big); if (p) for (const k in klein) if (ueber(p, klein[k])) delete klein[k]; }   // kleine weichen
    if (p) { an[g.k] = p; big.push(p); } }
  const belegt = big.slice();
  viertelPruefen(f, def, set, cells, big, qAlt);                                                                                     // 3b. Viertel-Kleinteile
  const qK = new Set((f.q || []).map(q => q[0])); for (const q of f.q || []) belegt.push([q[1] >> 1, q[2] >> 1, 1]);
  for (const g of kl) { if (qK.has(g.k)) continue; const a = klein[g.k]; if (a && frei(a[0], a[1], 1, belegt)) { an[g.k] = a; belegt.push(a); continue; } const p = suche(g, 1, belegt); if (p) { an[g.k] = p; belegt.push(p); } }   // 4. kleine
  // Tor (Park Stufe 4): eine Außenkante, bleibt solange die Kante Außenkante ist
  if (def.tor && f.lv >= def.tor) { const t = alt.tor, istRand = (x, y, d) => set.has(y * MW + x) && !set.has((y + DIRS[d][1]) * MW + x + DIRS[d][0]) || (set.has(y * MW + x) && !inMap(x + DIRS[d][0], y + DIRS[d][1]));
    if (t && istRand(t[0], t[1], t[3])) an.tor = t; else { let best = null, bs = -1; for (const i of cells) { const x = i % MW, y = (i / MW) | 0; for (let d = 0; d < 4; d++) if (istRand(x, y, d)) { const sc = h32(x * 4 + d, y, f.seed ^ 0x707); if (sc > bs) { bs = sc; best = [x, y, 1, d]; } } } if (best) an.tor = best; } }
  if (Object.keys(an).length) f.an = an; else delete f.an;
  // Mittelpunkt: fest für Feste/Momente; bleibt beim Anbauen, neu nur wenn sein Feld wegfällt (dann innerstes Feld, Gleichstand per Hash)
  if (!(f.mp && set.has(f.mp[1] * MW + f.mp[0]))) { let best = null, bs = -1; for (const i of cells) { const x = i % MW, y = (i / MW) | 0, sc = dist.get(i) * 4294967296 + h32(x, y, f.seed ^ 0x3b); if (sc > bs) { bs = sc; best = [x, y]; } } f.mp = best; }
}
// Viertel-Kleinteile: f.q = [[k, ux, uy, dir], …] mit ux = 2·x + 0/1, uy = 2·y + 0/1 (Unterraster 2×2 je Feld).
// ≤ bisN Felder: fehlende Teile des Satzes setzen; größer: nur vorhandene behalten (nichts springt, nichts kommt dazu). Unter großen Teilen fallen sie weg.
function viertelPruefen(f, def, set, cells, big, qAlt) {
  const V = def.viertel; if (!V) { delete f.q; return; }
  const unterBig = (x, y) => big.some(b => x >= b[0] && x < b[0] + b[2] && y >= b[1] && y < b[1] + b[2]);
  const q = [], belegt = new Set();
  for (const e of qAlt) { const x = e[1] >> 1, y = e[2] >> 1, k = e[2] * 2 * MW + e[1]; if (unterBig(x, y) || belegt.has(k)) continue; q.push(e); belegt.add(k); }
  if (f.n <= V.bisN) {
    const br = f.an && f.an.brunnen, ziel = br ? [br[0] * 2 + br[2], br[1] * 2 + br[2]] : f.mp ? [f.mp[0] * 2 + 1, f.mp[1] * 2 + 1] : null;
    const offen = V.satz.slice(); for (const e of q) { const i = offen.indexOf(e[0]); if (i >= 0) offen.splice(i, 1); }
    const nahBrunnen = (ux, uy) => br && ux >= br[0] * 2 - 1 && ux <= (br[0] + br[2]) * 2 && uy >= br[1] * 2 - 1 && uy <= (br[1] + br[2]) * 2;
    for (const k of offen) { let best = null, bs = -Infinity;
      for (const i of cells) { const x = i % MW, y = (i / MW) | 0; if (unterBig(x, y)) continue;
        for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++) { const ux = x * 2 + sx, uy = y * 2 + sy, key = uy * 2 * MW + ux; if (belegt.has(key)) continue;
          const ox = sx ? x + 1 : x - 1, oy = sy ? y + 1 : y - 1, o = (!inMap(ox, y) || !set.has(y * MW + ox) ? 1 : 0) + (!inMap(x, oy) || !set.has(oy * MW + x) ? 1 : 0), nb = nahBrunnen(ux, uy) ? 1 : 0;
          const gleichZelle = q.some(e => e[0] === k && (e[1] >> 1) === x && (e[2] >> 1) === y) ? 1 : 0;
          const sc = (k === 'baum' ? o * 10 : k === 'bank' ? nb * 10 + (o === 1 ? 3 : 0) : k === 'laterne' ? o * 4 + nb * 2 : nb * 4 + 2) - gleichZelle * 20;
          const t = sc * 4294967296 + h32(ux, uy, f.seed ^ kh(k)); if (t > bs) { bs = t; best = [ux, uy]; } } }
      if (!best) break; let d = 0;
      if (ziel) { const dx = ziel[0] - (best[0] + 0.5), dy = ziel[1] - (best[1] + 0.5); d = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : 3) : (dy >= 0 ? 0 : 2); }
      q.push([k, best[0], best[1], d]); belegt.add(best[1] * 2 * MW + best[0]); } }
  if (q.length) f.q = q; else delete f.q;
}
// feste Kleinteile (Bank, Laterne) – gleiche Regel wie im Auto-Inhalt, damit große Teile sie nicht überdecken
function festesKleinteil(f, x, y) { if (f.typ !== 'park' || f.lv < 3) return false; const P = FLDEF.park.weg.P, ox = D.salt % P, oy = (D.salt >>> 4) % P;
  if ((x % P) === ox || (y % P) === oy) return false; const h = hf(x, y, D.salt ^ 0x9e37); return h < 0.24; }

// ---------- Auto-Inhalt (reine Daten) ----------
// { id, typ, lv, n, mp, gross:[{k,x,y,s,dir}], teile:[{k,x,y,dir,v}], boden:[{x,y,k,mask?,dir?,v}], kanten:[{x,y,seite,k}] }
// Weltfelder; dir/seite/mask in Welt-Richtungen (DIRS). Kleinteile hängen nur von (x, y, Welt-Salz, Stufe, Flächen-Seed) ab → stabil beim Anbauen.
function inhalt(id) { const f = get(id); if (!f) return null; const c = CACHE.get(id); if (c && c.ver === VER.get(id)) return c.plan;
  const plan = baueInhalt(f, id); CACHE.set(id, { ver: VER.get(id), plan }); return plan; }
function baueInhalt(f, id) {
  const def = FLDEF[f.typ], cells = zellen(id), set = new Set(cells), salt = D.salt, lv = f.lv, n = f.n;
  const out = { id, typ: f.typ, lv, n, mp: f.mp ? f.mp.slice() : null, gross: [], teile: [], boden: [], kanten: [] }, grossSet = new Set();
  for (const k of def.gross.map(g => g.k)) { if (!f.an || !f.an[k]) continue; const [x, y, s, d] = f.an[k]; out.gross.push({ k, x, y, s, dir: d }); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) grossSet.add((y + j) * MW + x + i); }
  if (f.an && f.an.tor) out.kanten.push({ x: f.an.tor[0], y: f.an.tor[1], seite: f.an.tor[3], k: 'tor' });
  const qSet = new Set(); const pav = !!(f.an && f.an.pavillon);
  for (const e of f.q || []) { const x = e[1] >> 1, y = e[2] >> 1; qSet.add(y * MW + x); const t = { k: e[0], x, y, ux: e[1], uy: e[2], q: 1, dir: e[3] | 0, v: h32(e[1], e[2], salt) & 3, fest: 1 }; if (e[0] === 'baum' && (pav || lv <= 2)) t.klein = 1; /* FLAECHE: Viertel-Bäume klein (Stufe 1–2 immer, ab Pavillon auch) */ out.teile.push(t); }
  const nb = (i, d) => { const x = i % MW + DIRS[d][0], y = ((i / MW) | 0) + DIRS[d][1]; return inMap(x, y) ? y * MW + x : -1; };
  // Wege: weltfestes Raster (Abstand P, Versatz aus Welt-Salz). Park immer (auch 2×2 kann einen Weg haben), Forst erst ab Größe weg.ab.
  const wegSet = new Set(), P = def.weg && def.weg.P, ox = P ? salt % P : 0, oy = P ? (salt >>> 4) % P : 0, gridWeg = (x, y) => P && ((x % P) === ox || (y % P) === oy);
  if (def.weg && n >= (def.weg.ab || 0)) for (const i of cells) if (!grossSet.has(i) && !qSet.has(i) && gridWeg(i % MW, (i / MW) | 0)) wegSet.add(i);
  const isWeg = j => j >= 0 && (wegSet.has(j) || grossSet.has(j));
  for (const i of wegSet) { let m = 0; for (let d = 0; d < 4; d++) if (isWeg(nb(i, d))) m |= 1 << d; out.boden.push({ x: i % MW, y: (i / MW) | 0, k: def.weg.k, mask: m }); }
  for (const g of out.gross) { let w = -1; for (let d = 0; d < 4 && w < 0; d++) for (let t = 0; t < g.s && w < 0; t++) { const ex = d === 1 ? g.x + g.s : d === 3 ? g.x - 1 : g.x + t, ey = d === 0 ? g.y + g.s : d === 2 ? g.y - 1 : g.y + t; if (inMap(ex, ey) && wegSet.has(ey * MW + ex)) w = d; } if (w >= 0) g.dir = w; }
  // Richtung zum nächsten Weg-Rasterstrich (weltfest, unabhängig von Flächenform)
  const zumWeg = (x, y) => { for (let d = 0; d < 4; d++) if (gridWeg(x + DIRS[d][0], y + DIRS[d][1])) return d; return h32(x, y, salt ^ 5) & 3; };
  const zaunK = def.zaunK || 'zaun', zaun = def.zaunAb && lv >= def.zaunAb;
  const furche = (f.seed >>> 3) & 1, herde = f.typ === 'weide' && TIER[f.tier] && (f.h || 0) > 0 ? f.tier : null, wFrei = [], laubAnteil = 0.35 + ((f.seed >>> 7) & 3) * 0.15;
  // Feld: Teilstücke (2 Felder breit quer zur Furche, 3–5 Felder lang) mit eigener Kultur ku 0–5 (Stufe schaltet weitere frei, bestehende bleiben); fr = einen Monat voraus
  const stueck = (s, l) => { const L = 3 + h32(s, 11, f.seed) % 3, g = Math.floor((l + h32(s, 12, f.seed) % L) / L), q = h32(s, g, f.seed ^ 0x6b); let ku = q % 3;
    if (lv >= 2 && (q >>> 8) % 4 === 0) ku = 3; if (lv >= 3 && (q >>> 12) % 4 === 0) ku = 4; if (lv >= 4 && (q >>> 16) % 4 === 0) ku = 5; return [ku, (q >>> 20) % 3 === 0 ? 1 : 0]; };
  const kultur = (x, y) => { const s = Math.floor(((furche ? x : y) + (f.seed & 1)) / 2), l = furche ? y : x, a = stueck(s, l); if (a[0] === stueck(s - 1, l)[0]) a[0] = (a[0] + 1) % 3; return a; };
  for (const i of cells) { const x = i % MW, y = (i / MW) | 0, h = hf(x, y, salt ^ 0x9e37), v = h32(x, y, salt) & 3;
    if (zaun) for (let d = 0; d < 4; d++) { const j = nb(i, d); if (j < 0 || !set.has(j)) out.kanten.push({ x, y, seite: d, k: zaunK }); }
    if (grossSet.has(i) || wegSet.has(i)) continue;
    if (qSet.has(i)) { if (f.typ === 'park') out.boden.push({ x, y, k: 'rasen', v }); continue; }
    const T = (k, dir, vv) => out.teile.push({ k, x, y, dir: dir < 0 ? 0 : dir, v: vv == null ? v : vv });
    switch (f.typ) {
      case 'park': out.boden.push({ x, y, k: 'rasen', v });
        // Stufe = Ausstattung: 3+ Bank/Laterne (h<0.24, fest), 2+ Beete, immer Bäume
        if (lv >= 3 && h < 0.14) T('bank', zumWeg(x, y)); else if (lv >= 3 && h < 0.24) T('laterne', zumWeg(x, y));
        else if (lv >= 2 && h < 0.24 + 0.06 * lv) T('beet', 0); else if (h > 0.78) T('baum', 0);   // ~22 % Bäume
        break;
      case 'feld': { const ku = kultur(x, y); out.boden.push({ x, y, k: 'acker', dir: furche, v: (f.seed + lv) & 3, ku: ku[0], fr: ku[1] }); if (lv >= 3 && h < (lv >= 4 ? 0.045 : 0.03)) T('heuballen', furche); break; }
      case 'weide': out.boden.push({ x, y, k: 'weide', v }); if (h > 0.97) T('busch', 0); else wFrei.push(i); break;   /* 32-HOF: Herde nach Tierart und Füllung (unten), leere Weide = Heuwiese mit ein paar Ballen */
      case 'forst': out.boden.push({ x, y, k: 'waldboden', v }); if (h < 0.66) T(hf(x, y, salt ^ 0x51) < laubAnteil ? 'laubbaum' : 'kiefer', 0); else if (h < 0.74) T('busch', 0); else if (h < 0.8) T('farn', 0);
        else if (h < 0.83) T('stumpf', 0); else if (h < 0.855) T('totholz', h32(x, y, salt ^ 9) & 3); else if (lv >= 3 && h < 0.875) T('reh', h32(x, y, salt ^ 9) & 3); else if (h > 0.975) T('pilze', 0); break;
      case 'markt': out.boden.push({ x, y, k: 'pflaster', v });
        // Standreihen: jede zweite Reihe, je zwei Stände und eine Gasse; alle Stände schauen nach vorne (+y). Dazwischen Laternen (ab Stufe 2), Bänke und Beiwerk
        if ((x % 3) !== (salt % 3) && (y % 2) === ((salt >>> 2) & 1)) T('marktstand', 0);
        else if (lv >= 2 && h > 0.86) T('laterne', h32(x, y, salt ^ 9) & 3); else if (h > 0.76) T('bank', h32(x, y, salt ^ 9) & 3); else if (h < 0.12 + 0.08 * lv) T('marktdeko', 0); break;
      case 'beet': out.boden.push({ x, y, k: 'beet', v }); T('blumen', 0); break;
      default: if (def.zelle) def.zelle(out, T, x, y, h, v, lv, f);   // 29-SCHULE: Flächen-Arten aus anderen Dateien (College-Gelände, js/schulen.js)
    }
  }
  // 32-HOF: sichtbare Herde = Tierart der Weide, Anzahl nach Füllung (voll ≈ 30 % der freien Felder Kühe, 40 % Schafe), feste Plätze (mehr Tiere = dieselben + neue)
  if (f.typ === 'weide' && !herde && n >= 4 && wFrei.length) { const ord = wFrei.slice().sort((a, b) => h32(b % MW, (b / MW) | 0, f.seed ^ 0x4e1) - h32(a % MW, (a / MW) | 0, f.seed ^ 0x4e1));   // Heuwiese: ein paar Heuballen (≈ 8 %)
    for (const i of ord.slice(0, Math.max(1, Math.round(wFrei.length * 0.08)))) { const x = i % MW, y = (i / MW) | 0; out.teile.push({ k: 'heuballen', x, y, dir: h32(x, y, f.seed) & 1, v: h32(x, y, salt) & 3 }); } }
  if (herde && wFrei.length) { const fu = fuell(f), N = Math.max(1, Math.min(wFrei.length, Math.round(wFrei.length * TIER[herde].bild * fu)));
    const ord = wFrei.slice().sort((a, b) => h32(b % MW, (b / MW) | 0, f.seed ^ 0x51ed) - h32(a % MW, (a / MW) | 0, f.seed ^ 0x51ed));
    for (const i of ord.slice(0, N)) { const x = i % MW, y = (i / MW) | 0; out.teile.push({ k: herde, x, y, dir: h32(x, y, f.seed) & 3, v: (h32(x, y, f.seed ^ 0x77) >>> 9) & 3 }); } }
  // Markt: mindestens zwei Stände bzw. knapp ein Drittel der Felder, auch wenn die Reihen ungünstig liegen (kleine Plätze)
  if (f.typ === 'markt') { let nS = out.teile.filter(t => t.k === 'marktstand').length; const frei = cells.filter(i => !grossSet.has(i) && !out.teile.some(t => t.k === 'marktstand' && t.y * MW + t.x === i)).sort((a, b) => h32(b % MW, (b / MW) | 0, salt ^ 0x4d) - h32(a % MW, (a / MW) | 0, salt ^ 0x4d));
    const soll = Math.max(2, Math.round(n * 0.3)); while (nS < soll && frei.length) { const i = frei.shift(), x = i % MW, y = (i / MW) | 0; out.teile = out.teile.filter(t => t.y * MW + t.x !== i); out.teile.push({ k: 'marktstand', x, y, dir: 0, v: h32(x, y, salt) & 3 }); nS++; } }
  return out;
}

// ---------- Ansicht drehen (4 Drehungen à 90°) ----------
// rot 0: (x,y) · 1: (MH−1−y, x) · 2: (MW−1−x, MH−1−y) · 3: (y, MW−1−x). Gedrehte Kartengröße: rot ungerade → MH×MW.
const rotP = (x, y, r) => r === 0 ? [x, y] : r === 1 ? [MH - 1 - y, x] : r === 2 ? [MW - 1 - x, MH - 1 - y] : [y, MW - 1 - x];
const rotU = (x, y, r) => { const W = MW * 2, H = MH * 2; return r === 0 ? [x, y] : r === 1 ? [H - 1 - y, x] : r === 2 ? [W - 1 - x, H - 1 - y] : [y, W - 1 - x]; };   // Unterraster
const dreheDir = (d, r) => { let v = DIRS[d].slice(); for (let k = 0; k < r; k++) v = [-v[1], v[0]]; return DIRS.findIndex(q => q[0] === v[0] && q[1] === v[1]); };
const DT = [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(d => dreheDir(d, r)));
function ansicht(plan, rot) { const r = ((rot | 0) % 4 + 4) % 4; if (!plan) return null;
  const rm = m => { let o = 0; for (let d = 0; d < 4; d++) if (m & (1 << d)) o |= 1 << DT[r][d]; return o; };
  const g1 = t => { if (t.ux != null) { const u = rotU(t.ux, t.uy, r); return Object.assign({}, t, { ux: u[0], uy: u[1], x: u[0] >> 1, y: u[1] >> 1, dir: DT[r][t.dir] }); }
    const s = t.s || 1, a = rotP(t.x, t.y, r), b = rotP(t.x + s - 1, t.y + s - 1, r); return Object.assign({}, t, { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), dir: t.dir == null ? t.dir : DT[r][t.dir] }); };
  return { id: plan.id, typ: plan.typ, lv: plan.lv, n: plan.n, rot: r, mp: plan.mp ? rotP(plan.mp[0], plan.mp[1], r) : null, gross: plan.gross.map(g1), teile: plan.teile.map(g1),
    boden: plan.boden.map(b => { const p = rotP(b.x, b.y, r), o = Object.assign({}, b, { x: p[0], y: p[1] }); if (b.mask != null) o.mask = rm(b.mask); if (b.k === 'acker') o.dir = (b.dir + r) & 1; return o; }),
    kanten: plan.kanten.map(k => { const p = rotP(k.x, k.y, r); return Object.assign({}, k, { x: p[0], y: p[1], seite: DT[r][k.seite] }); }) }; }

// ---------- Wirkung, Unterhalt, Ertrag ----------
function wirkung(id) { const f = get(id); if (!f) return null; const w = FLDEF[f.typ].wirk, n0 = w.nRef / Math.LN2;
  const fac = (1 - Math.exp(-f.n / n0)) / (1 - Math.exp(-w.nRef / n0)), st = w.stufe[f.lv - 1], r0 = w.rRef - w.k * Math.sqrt(w.nRef), r = +(r0 + w.k * Math.sqrt(f.n)).toFixed(2), rq = r / w.rRef;
  const au = w.au.map(a => { const o = [a[0], +(a[1] * fac * st).toFixed(2), Math.max(1, Math.round(a[2] * rq))]; if (a[3]) o.push(a[3]); return o; });
  const fx = w.fx ? { P: +((w.fx.P || 0) * fac * st).toFixed(2), L: +((w.fx.L || 0) * fac).toFixed(2), A: +((w.fx.A || 0) * fac).toFixed(2), r: Math.round(w.fx.r * rq) } : null;
  return { r, fac: +fac.toFixed(3), stufe: st, au, fx, lg: [Math.round(au.reduce((s, a) => s + a[1], 0)), Math.max(...au.map(a => a[2]))] }; }
function quellen() { const o = []; for (const k in D.list) { const f = D.list[k], [x0, y0, x1, y1] = f.box;
  o.push(Object.assign({ fl: +k, t: 'fl_' + f.typ, typ: f.typ, lv: f.lv, n: f.n, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: f.cx, cy: f.cy, mp: f.mp }, wirkung(+k))); } return o; }
function unterhalt(id) { const f = get(id); return f ? +(FLDEF[f.typ].upFeld[f.lv - 1] * f.n).toFixed(2) : 0; }
function unterhaltGesamt() { let s = 0; const je = {}; for (const k in D.list) { const u = unterhalt(+k), t = D.list[k].typ; s += u; je[t] = +((je[t] || 0) + u).toFixed(2); } return { summe: +s.toFixed(2), je }; }
function ertrag(id) { const f = get(id), d = f && FLDEF[f.typ]; return d && d.farm ? +(f.n * d.farm * d.ertragStufe[f.lv - 1] * faktor(f)).toFixed(2) : 0; }   /* 32-HOF: Weide × Füllung (leer = Heuwiese 25 %) */
// 32-HOF: Herde je Weide (fl.tier 'kuh'/'schaf', fl.h Tiere, fl.hNeu bestellt, fl.hX Rest fremder Art nach Verschmelzen). Plätze aus der Größe: Kuh 1 je 2 Felder, Schaf 1 je Feld.
function plaetze(f) { if (typeof f !== 'object') f = get(f); if (!f || f.typ !== 'weide' || !TIER[f.tier]) return 0; return f.n ? Math.max(1, Math.floor(f.n * TIER[f.tier].je)) : 0; }
function fuell(f) { if (typeof f !== 'object') f = get(f); const p = plaetze(f); return p ? Math.min(1, (f.h || 0) / p) : 0; }
function faktor(f) { if (!f || f.typ !== 'weide') return 1; return TIER[f.tier] ? HEU + (1 - HEU) * fuell(f) : HEU; }
function abstand(id, x, y, w, h) { let best = 1e9; for (const i of zellen(id)) { const X = i % MW, Y = (i / MW) | 0, dx = Math.max(0, x - X, X - (x + (w || 1) - 1)), dy = Math.max(0, y - Y, Y - (y + (h || 1) - 1)); if (dx + dy < best) best = dx + dy; } return best; }
function liste(typ) { const o = []; for (const k in D.list) if (!typ || D.list[k].typ === typ) o.push(+k); return o; }
const ersteVon = typ => { const l = liste(typ); return l.length ? Math.min(...l) : 0; };
const mittelpunkt = id => { const f = get(id); return f && f.mp ? [f.mp[0] + 0.5, f.mp[1] + 0.5] : null; };
const arten = welle => Object.keys(FLDEF).filter(k => FLDEF[k].welle >= 1 && (welle == null || FLDEF[k].welle <= welle));

// ---------- Migration alter Spielstände (SAVE_V 2 → 3) ----------
// Aufruf in boot() NACH genMap/saveTer, VOR buildOcc: FLAECHE.init(MW, MH, S); const r = FLAECHE.migrieren(S);
// Park 2×2 → Fläche park (Stufe bleibt), feld 1×1 → Fläche feld. Friedhof bleibt Gebäude.
// o.deko: 'bleiben' (Standard) | 'flaeche' (gemalte Blumen/Bäume in Gruppen ≥ o.dekoMin (4) → beet/forst)
function migrieren(S, o) {
  o = o || {}; S.flags = S.flags || {}; if (S.flags.flMig) return { schon: 1 };
  if (S.fl !== D) { D = { next: 1, salt: 1985, list: {} }; S.fl = D; FL = new Uint16Array(MW * MH); CACHE.clear(); VER.clear(); }
  const deko = o.deko === 'flaeche', dekoMin = o.dekoMin || 4;
  const vorher = { b: S.b.length, gold: S.gold, leute: (S.people || []).length, ansehen: S.ansehen, up: 0, ertrag: 0 };
  const typOf = b => ALT[b.t] ? ALT[b.t].typ : deko && DEKO[b.t] ? DEKO[b.t] : null;
  const TY = new Array(MW * MH), BID = new Int32Array(MW * MH), LV = new Uint8Array(MW * MH), bById = new Map();
  for (const b of S.b) { const ty = typOf(b); if (!ty) continue; const a = ALT[b.t] || { w: 1, h: 1 }; let ok = true;
    for (let j = 0; j < a.h && ok; j++) for (let i = 0; i < a.w; i++) { const X = b.x + i, Y = b.y + j; if (!inMap(X, Y) || TY[Y * MW + X] || FL[Y * MW + X]) { ok = false; break; } }
    if (!ok) continue;
    for (let j = 0; j < a.h; j++) for (let i = 0; i < a.w; i++) { const k = (b.y + j) * MW + b.x + i; TY[k] = ty; BID[k] = b.id; LV[k] = b.lv || 1; }
    bById.set(b.id, b); }
  const seen = new Uint8Array(MW * MH), comps = [];
  for (let s = 0; s < MW * MH; s++) { if (!TY[s] || seen[s]) continue; const ty = TY[s], c = [], st = [s]; seen[s] = 1;
    while (st.length) { const i = st.pop(); c.push(i); const x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy; if (!inMap(X, Y)) continue; const j = Y * MW + X; if (!seen[j] && TY[j] === ty) { seen[j] = 1; st.push(j); } } }
    const bids = [...new Set(c.map(i => BID[i]))].sort((a, b) => a - b);
    if (!ALT[bById.get(bids[0]).t] && c.length < dekoMin) continue;   // kleine Deko-Gruppen bleiben Gebäude
    comps.push({ ty, c, bids }); }
  comps.sort((a, b) => a.bids[0] - b.bids[0]);
  const idMap = {}, entfernt = new Set();
  for (const k of comps) { const lv = Math.max(...k.c.map(i => LV[i])), id = neueFlaeche(k.ty, clampI(lv, 1, 4), h32(k.bids[0], D.salt, 11)), f = D.list[id];
    for (const i of k.c) FL[i] = id; setStats(f, k.c); if (f.n > maxOf(f)) f.alt = 1;   // Max-Regel nicht rückwirkend
    let earned = 0, built = 1e9; for (const bid of k.bids) { const b = bById.get(bid); idMap[bid] = id; entfernt.add(bid); earned += b.earned || 0; built = Math.min(built, b.built ?? 1e9);
      const A = ALT[b.t]; if (A) { vorher.up += A.up[clampI(b.lv || 1, 1, 4) - 1]; if (A.farm) vorher.ertrag += A.farm; } if (b.name && !f.name) f.name = b.name; }
    f.herkunft = { bids: k.bids, earned: +earned.toFixed(2), built: built === 1e9 ? 0 : built };
    // Mittelpunkt = Feld vor der alten Park-Tür (unten Mitte) → Feste/Momente stehen wie bisher
    const b0 = bById.get(k.bids[0]); if (b0.t === 'park') f.mp = [b0.x + 1, b0.y + 1];
    ankerPruefen(id); touch(id); }
  S.b = S.b.filter(b => !entfernt.has(b.id));
  const bezuege = [], P = (S.people || []).concat(...(S.queue || []).map(q => q.members || []));
  for (const p of P) { for (const key of ['home', 'job']) if (idMap[p[key]]) { bezuege.push(`person ${p.id}.${key} ${p[key]} → 0`); p[key] = 0; }
    if (idMap[p.loc]) { bezuege.push(`person ${p.id}.loc ${p.loc} → 0 (draußen, flLoc ${idMap[p.loc]})`); p.flLoc = idMap[p.loc]; p.loc = 0; if (p.st === 'in') p.st = 'out'; }
    if (p.act && idMap[p.act.bid]) { bezuege.push(`person ${p.id}.act.bid ${p.act.bid} → act.fl ${idMap[p.act.bid]}`); p.act.fl = idMap[p.act.bid]; p.act.bid = 0; } }
  if (S.fest && idMap[S.fest.bid]) { bezuege.push(`fest.bid ${S.fest.bid} → fest.fl ${idMap[S.fest.bid]}`); S.fest.fl = idMap[S.fest.bid]; S.fest.bid = 0; }
  const vt = S.flags.viertel; if (vt) for (const k in vt) { const v = vt[k]; if (v && Array.isArray(v.ids)) { const a = v.ids.length; v.ids = v.ids.filter(i => !idMap[i]); if (v.ids.length !== a) bezuege.push(`viertel ${k}: ${a - v.ids.length} Mitglieder entfernt`); } }
  const verd = [], KEYS = /^(bid|b|at|to|target|home|job|loc|ort|haus)$/;
  (function walk(x, path, tiefe) { if (!x || typeof x !== 'object' || tiefe > 6) return; for (const k in x) { if (path === 'S' && /^(b|ter|fl|flR|ledger|stat)$/.test(k)) continue; const v = x[k];
    if (typeof v === 'number' && idMap[v] && KEYS.test(k)) verd.push(path + '.' + k + '=' + v); else if (v && typeof v === 'object') walk(v, path + '.' + k, tiefe + 1); } })(S, 'S', 0);
  const nachUp = unterhaltGesamt().summe; let nachErtrag = 0; for (const k in D.list) nachErtrag += ertrag(+k);
  S.flags.flMig = 1; speichern(S);
  return { flaechen: comps.length, idMap, entfernt: [...entfernt], bezuege, verdaechtig: verd,
    unterhalt: { vorher: vorher.up, nachher: nachUp, diff: +(nachUp - vorher.up).toFixed(2) }, ertrag: { vorher: vorher.ertrag, nachher: +nachErtrag.toFixed(2) },
    kennzahlen: { gold: [vorher.gold, S.gold], leute: [vorher.leute, (S.people || []).length], ansehen: [vorher.ansehen, S.ansehen], gebaeude: [vorher.b, S.b.length] },
    aufrufer: AUFRUFER.slice() };
}
const AUFRUFER = [
  'sim.js: SAVE_V = 3; load() akzeptiert v<=3; boot(): FLAECHE.init + migrieren (Flag S.flags.flMig) vor buildOcc; save(): FLAECHE.speichern(S)',
  'sim.js buildOcc/canPlace/canPaint: Flächenfelder nicht bebaubar, aber begehbar (park, markt)',
  'sim.js Fest im Park → S.fest.fl + FLAECHE.mittelpunkt(id) statt Gebäude-Tür',
  'sim.js ecoDay + KETTE: feld-Ertrag aus FLAECHE.ertrag, Hof-Nähe über FLAECHE.abstand',
  'Wünsche/Aktivitäten near([\'park\']) → Park-Flächen über mittelpunkt (sim.js, people.js, aktivitaet.js, stadtleben-katalog.js, momente.js)',
  'story.js Aufgabe park: Park-Fläche mit n ≥ 4; felder: Summe n der feld-Flächen ≥ 10',
  'ruf.js, brett.js, finder.js: park/feld-Zählungen auf Flächen umstellen',
  'Unterhalt-Ausgleich: unterhalt.diff > 0 → einmalig Fördergeld-Kiste'
];

const API = { FLDEF, ALT, DIRS, init, pruefen, malen, setzen, entfernen, teilen, ausbauen, ausbauKosten, inhalt, ansicht, dreheDir, wirkung, quellen, unterhalt, unterhaltGesamt,
  ertrag, plaetze, fuell, faktor, TIER, HEU, beruehren: id => touch(id), /* 32-HOF */ abstand, liste, ersteVon, mittelpunkt, arten, speichern, laden, migrieren, rleEnc, rleDec, hash: h32,
  at, get, zellen, maxOf: id => { const f = get(id); return f ? maxOf(f) : 0; }, version: id => VER.get(id) || 0,
  get gver() { return gver; }, get FL() { return FL; }, get D() { return D; }, get MW() { return MW; }, get MH() { return MH; } };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.FLAECHE = API;
})(typeof window !== 'undefined' ? window : globalThis);
