// Fogwick – 29-SCHULE Etappe 2 (Konzept „Schulen und Campus“ A.4, B, E.1): Schulkette.
// Hauptschule „Fogwick Junior High“ (4×3, 4 Stufen, Stufe 4 = Gymnasium „Fogwick High School“) für 12–17, Volksschule (alte `schule`) für 6–11.
// Solange keine Hauptschule steht, heißt die Volksschule „Fogwick School“ und alle 6–17 bleiben dort; danach „Fogwick Elementary“.
// Plätze je Stufe (B.1): Volksschule 12/18/28/40, Hauptschule 16/24/36/50. Wer einen Platz hat, behält ihn; Überzählige fahren Bus (wie heute „aussen“).
// Wer beim Bau der Hauptschule schon 15+ ist, macht im alten Haus fertig. Ab Hauptschule Stufe 2: Schulbus, Reichweite +50 %.
// Abschluss (bildung.js): Stufe der Oberschule zählt (12–17). Gymnasium (Stufe 4) → etwa die Hälfte Matura. Alte Schule Stufe 4 (Merker b.gymAlt) vergibt weiter
// Matura, bis eine Hauptschule Stufe 4 steht; dazu Brief + Gutschein „Hauptschule Stufe 1 kostenlos“. Alte Stände: 30 Tage Schonfrist für die Plätze.
// Lädt VOR sim.js (BDEF/CATS/Flächen-Art über window.SCHULEN_DEF, Haken in sim.js), Logik startet, sobald SIM da ist.
(() => {
'use strict';
const PL_VS = [12, 18, 28, 40], PL_HS = [16, 24, 36, 50];
// ---------- Definitionen (sim.js ruft reg() vor dem Aufbereiten der BDEF) ----------
const DEF = {
  hauptschule: { w: 4, h: 3, cost: 3200, tier: 0, cat: 'public', up: 110, jobs: 4, shift: [7, 14], days: 'mofr', schule: 1, hs: 1, cover: 30, platz: PL_HS[0], need: { pop: 80 }, fans: ['familie'],
    au: [['leben', 2, 4, 'kinder2'], ['verkehr', -1, 3, 'morgens']], lg: [1, 4],
    lvs: [{ cost: 2400, cover: 40, jobs: 6, up: 150, platz: PL_HS[1] }, { cost: 3800, cover: 52, jobs: 8, up: 200, platz: PL_HS[2] }, { cost: 6000, cover: 64, jobs: 10, up: 270, platz: PL_HS[3] }] },
  campusfl: { w: 1, h: 1, cost: 350, tier: 0, cat: 'public', paintObj: 1, flat: 1, fl: 'campus', need: { pop: 200 } }
};
let HOST = {};
function reg(BDEF, CATS, host) {
  HOST = host || {}; window.SCHULEN_DEF.host = HOST;
  for (const k in DEF) if (!BDEF[k]) BDEF[k] = JSON.parse(JSON.stringify(DEF[k]));
  const s = BDEF.schule; if (s) { s.platz = PL_VS[0]; (s.lvs || []).forEach((l, i) => { l.platz = PL_VS[i + 1]; }); }
  const pub = CATS.find(c => c.id === 'public'); if (pub) { const ins = (L, after, ids) => { const i = L.indexOf(after); L.splice(i < 0 ? L.length : i + 1, 0, ...ids.filter(x => !L.includes(x))); };
    ins(pub.items, 'schule', ['hauptschule', 'campusfl']); const fam = (pub.subs || []).find(x => x.id === 'familie'); if (fam) ins(fam.items, 'schule', ['hauptschule', 'campusfl']); }
}
// College-Gelände als Flächen-Art (wie Sportgelände: 12/24/40/60 Felder, mindestens 3 breit). Inhalt: Old Main (2×2, ab 18 Feldern 3×3), Uhrturm ab Stufe 3,
// Brunnen und Torbogen ab Stufe 4, Fahne/Fahrräder/Automat/Anschlagbrett am Rand, Rasen mit Wegen, Bänken, Laternen, Bäumen.
if (window.FLAECHE && FLAECHE.FLDEF && !FLAECHE.FLDEF.campus) FLAECHE.FLDEF.campus = { welle: 3, max: [12, 24, 40, 60], minBreite: 3, start: 3, kostenFeld: 350, upFeld: [6, 7, 8.5, 10], lvKosten: [4000, 7000, 11000], begehbar: 1,
  wirk: { nRef: 12, rRef: 5, k: 0.7, au: [['leben', 2, 4, 'campus'], ['laerm', -1, 2, 'campus']], fx: { P: 1.5, r: 4 }, stufe: [1, 1.15, 1.3, 1.5] }, weg: { P: 4, k: 'weg', ab: 16 }, tor: 4,
  gross: [{ k: 'oldmain', ok: () => true, s: n => n >= 18 ? 3 : 2 }, { k: 'uhrturm', ok: (n, lv) => lv >= 3, s: () => 1 }, { k: 'brunnen', ok: (n, lv) => lv >= 4 && n >= 30, s: () => 1 },
    { k: 'fahne', ok: () => true, s: () => 1, rand: 1 }, { k: 'fahrrad', ok: n => n >= 9, s: () => 1, rand: 1 }, { k: 'automat', ok: (n, lv) => lv >= 2, s: () => 1, rand: 1 }, { k: 'brett', ok: (n, lv) => lv >= 3, s: () => 1, rand: 1 }],
  zelle(out, T, x, y, h, v, lv) { out.boden.push({ x, y, k: 'rasen', v }); if (lv >= 2 && h < 0.07) T('bank', 0); else if (lv >= 2 && h < 0.12) T('laterne', 0); else if (lv >= 3 && h < 0.17) T('beet', 0); else if (h > 0.84) T('baum', 0); } };
window.SCHULEN_DEF = { reg, DEF, PL_VS, PL_HS };

// ---------- Logik ----------
const G_ = () => window.G, S = () => window.G && G.S, SIMX = () => window.SIM;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const X = (k, v) => window.CTX ? CTX(k, v) : k;
const DB = b => SIMX().DB(b);
const isVS = b => b && b.t === 'schule', isHS = b => b && b.t === 'hauptschule';
const open = b => b && !b.closed && (b.staff || 0) > 0;
const hasHS = () => S().b.some(b => isHS(b) && !b.closed);
const hs4 = () => S().b.some(b => isHS(b) && !b.closed && (b.lv || 1) >= 4);
const kapitel = () => +(S().flags && S().flags.kapitel) || 1;
const platz = b => DB(b).platz || (isHS(b) ? PL_HS[Math.min(4, b.lv || 1) - 1] : PL_VS[Math.min(4, b.lv || 1) - 1]);
const reach = b => { const c = DB(b).cover || 18; return isHS(b) && (b.lv || 1) >= 2 ? Math.round(c * 1.5) : c; };   // Schulbus ab Hauptschule Stufe 2
const jugend = () => S().people.filter(p => p.role === 'schueler' && (p.age || 0) >= 12).length;

// Namen der Volksschule: „Fogwick School“ (alle 6–17) bzw. „Fogwick Elementary“ (6–11), Stufen ohne „Mittelschule/Gymnasium“
let nameK = '';
function names() { if (!window.I18N || !S()) return; const k = hasHS() ? 'e' : 's'; if (k === nameK) return; nameK = k;
  for (const L of ['de', 'en']) { const T = window.CTX.both, n = T(k === 'e' ? 'elem' : 'school').en;   // Eigenname bleibt englisch
    Object.assign(I18N[L], { s_b_schule: n, s_b_schule_2: T('vsLv2', { n })[L], s_b_schule_3: T('vsLv3', { n })[L], s_b_schule_4: T('vsLv4', { n })[L], s_d_schule: T(k === 'e' ? 'vsD1' : 'vsD0')[L] }); }
  safe(() => window.ui && ui._bm && ui._bm.refresh && ui._bm.refresh()); }
const nameOf = b => !b ? X('bus') : isHS(b) ? X((b.lv || 1) >= 4 ? 'high' : 'junior') : (hasHS() ? X('elem') : X('school'));
const kenn = b => !b ? 'bus' : isHS(b) ? ((b.lv || 1) >= 4 ? 'high' : 'junior') : 'school';
// Stufe der Oberschule für den Abschluss: Hauptschule = ihre Stufe; alte Schule nur mit Merker (Gymnasium vor dem Update) und nur bis eine Hauptschule Stufe 4 steht
const stufe = b => !b ? 1 : isHS(b) ? (b.lv || 1) : (b.gymAlt && !hs4() ? 4 : 1);

// ---------- Platzvergabe (1× je Tag bzw. bei Änderungen; schoolFor liest nur nach) ----------
let aK = '', A = new Map(), CNT = new Map(), WANT = new Map(), aSv = null;
function key() { const s = S(); return (safe(() => SIMX().version(), 0)) + ':' + s.day + ':' + s.people.length + ':' + s.b.length; }
function assign(force) {
  const s = S(); if (!s) return; if (aSv !== s) { aSv = s; aK = ''; migrate(); } const k = key(); if (!force && k === aK) return; aK = k;
  A = new Map(); CNT = new Map(); WANT = new Map(); const grace = (s.schulGnade || 0) > s.day, hs = s.b.some(b => isHS(b) && open(b));
  const L = s.b.filter(b => (isVS(b) || isHS(b)) && open(b)), kids = s.people.filter(p => p.role === 'schueler' && (p.age || 0) >= 6 && p.home);
  const ok = (p, b, h) => { if (!b || !h) return false; const sec = (p.age || 0) >= 12 && hs; if (isHS(b) ? !sec : sec && !((p.age || 0) >= 15 && p.schP === b.id)) return false;
    return Math.abs(b.x - h.x) + Math.abs(b.y - h.y) <= reach(b); };
  const free = b => grace || (CNT.get(b.id) || 0) < platz(b), take = (p, b) => { A.set(p.id, b); CNT.set(b.id, (CNT.get(b.id) || 0) + 1); p.schP = b.id; };
  const rest = [];
  for (const p of kids.slice().sort((a, b) => a.id - b.id)) { const h = SIMX().bOf(p.home), cur = p.schP ? L.find(b => b.id === p.schP) : null; if (cur && ok(p, cur, h) && free(cur)) take(p, cur); else rest.push([p, h]); }
  for (const [p, h] of rest) { let best = null, bd = 1e9; for (const b of L) { if (!ok(p, b, h)) continue; const d = Math.abs(b.x - h.x) + Math.abs(b.y - h.y); if (!free(b)) { WANT.set(b.id, (WANT.get(b.id) || 0) + 1); continue; } if (d < bd) { bd = d; best = b; } }
    if (best) take(p, best); else { A.set(p.id, null); if (p.schP) p.schP = 0; } }
}
function schoolFor(p) { if (!p || p.role !== 'schueler' || !S()) return undefined; if ((p.age || 0) < 6) return null; assign(); return A.has(p.id) ? A.get(p.id) : undefined; }

// ---------- Freischaltung, Ausbau-Sperre, Brief, Gutschein ----------
function lock(tp) {
  const s = S(); if (!s) return '';
  if (tp === 'hauptschule') { if (s.b.some(b => isHS(b))) return ''; if (!s.flags.free && kapitel() < 2) return 's_req_kap2'; if (window.LEITER && LEITER.an()) { if (LEITER.popZu(tp)) return LEITER.lock(tp); } /* 69-LEITER */ else if (s.people.length < 80) return 's_req_pop80';
    if (!s.b.some(b => isVS(b) && !b.closed && (b.lv || 1) >= 2)) return 's_req_hs_vs2'; if (jugend() < 6) return 's_req_hs_jug'; return ''; }
  if (tp === 'campusfl') { if (window.FLAECHE && FLAECHE.liste('campus').length) return ''; if (!s.flags.free && kapitel() < 3) return 's_req_kap3'; if (window.LEITER && LEITER.an()) { if (LEITER.popZu(tp)) return LEITER.lock(tp); } /* 69-LEITER */ else if (s.people.length < 200) return 's_req_pop200';
    if (!s.b.some(b => !b.closed && (isHS(b) || (isVS(b) && (b.gymAlt || (b.lv || 1) >= 3))))) return 's_req_cp_hs'; return ''; }
  return null; }
function upLock(b) { if (isHS(b) && (b.lv || 1) === 3 && S().people.length < 130) return 's_req_pop130'; return ''; }
function brief(title, lines) { safe(() => { window.SND && SND.play && SND.play('brief'); }); return safe(() => G_().post.add({ kind: 'story', who: 'Rosie Crane', key: 'rosi', title, lines, mood: 'idee' }), null); }
function migrate() {
  const s = S(); if (!s || !s.people || s.schulV === 1) return; const alt = (s.day || 0) > 0; s.flags = s.flags || {};
  if (alt) { s.schulGnade = s.day + 30;   // Platz-Limits: 30 Tage Schonfrist
    for (const b of s.b) if (isVS(b) && !b.closed && (b.lv || 1) >= 4) { b.gymAlt = 1; if (!s.flags.hsGutschein) s.flags.hsGutschein = 1; }
    for (const p of s.people) if (p.role === 'schueler' && (p.age || 0) < 12) delete p.eduL;   // Etappe-1-Test: Grundschulstufe zählt nicht mehr
    if (s.flags.hsGutschein === 1) setTimeout(() => brief(X('gutT'), [X('gut1'), X('gut2')]), 4000); }
  s.schulV = 1; }
function tag() {
  const s = S(); if (!s) return; migrate(); names(); if (window.WG && WG.schulTag) safe(() => WG.schulTag());   /* LW3-2: mit 16 Lehre oder High School – Lehrlinge geben den Schulplatz frei (Rolle erwachsen) */ assign(true);
  // Überlast nach der Schonfrist: einmal Brief (nie mitten in einer Aktion – nur Postfach)
  if (s.schulGnade && s.day === s.schulGnade - 29 && [...WANT.values()].some(v => v > 0) && !s.flags.schulKapBrief) { s.flags.schulKapBrief = 1; brief(X('kapT'), [X('kap1'), X('kap2')]); }
  if (!s.flags.hsBrief && !hasHS() && !lock('hauptschule')) { s.flags.hsBrief = 1; brief(X('hsBriefT'), [X('hsBrief1', { n: jugend() }), X('hsBrief2')]); }
}
function built(b) { const s = S(); if (!b || !s) return; if (isHS(b) && s.flags.hsGutschein === 1) { const c = G_().BDEF.hauptschule.cost || 0; s.gold += c; s.flags.hsGutschein = 2; safe(() => ui.toast(X('gutOk'), true)); }
  if (isHS(b) || isVS(b)) { names(); assign(true); } }
// Gebäude-Karte (bildung.js): Plätze, Pendler, Altersgruppe, bei Stufe 4 die Matura-Bilanz
function cardLines(b) { if (!isVS(b) && !isHS(b)) return null; assign(true); const s = S(), n = CNT.get(b.id) || 0, w = WANT.get(b.id) || 0, grace = (s.schulGnade || 0) > s.day;
  const o = [X('platz', { n, m: platz(b) }) + (w ? X('pendeln', { k: w }) : '') + (grace ? X('schonung', { d: s.schulGnade - s.day }) : ''), X('alter', { a: isHS(b) ? '12–17' : hasHS() ? '6–11' : '6–17' })];
  if (stufe(b) >= 4) { const KEY2 = window.BILDUNG ? BILDUNG.keyReq : null; let st = 0; for (const x of s.b) if (KEY2 && KEY2(x) === 2 && (x.staff || 0) < (DB(x).jobs || 0) + 1) st++; const g = s.people.filter(p => p.role === 'schueler' && (p.age || 0) === 17 && A.get(p.id) === b).length; o.push(X('matura', { s: st, g })); }
  return o; }
const boot = () => { if (!window.SIM || !window.G || !G.on || !S()) return setTimeout(boot, 100);
  if (SIMX().LVA && !SIMX().LVA.hauptschule) SIMX().LVA.hauptschule = 'jhs';
  migrate(); names();
  G.on('event', e => { if (!e) return; if (e.type === 'day') safe(tag); else if (e.type === 'built' || e.type === 'upgraded') safe(() => built(e.b)); }); };
window.SCHULEN = { schoolFor, lock, upLock, nameOf, kenn, stufe, platz, assign, cardLines, migrate, tag, names, hasHS, hs4, get counts() { return { A, CNT, WANT }; } };
boot();
})();
