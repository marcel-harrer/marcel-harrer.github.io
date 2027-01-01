// Nebeltal '85 – Darstellung: isometrische Pixelwelt mit berechnetem Licht.
// Statisches (Boden, Gebäude, Bäume) wird einmal in einen Welt-Puffer „gebacken“ (Grundfarbe, Normale, Tiefe,
// Sonnenschatten, Umgebungsverdeckung, Lampenlicht). Pro Bild: nur Summen + Figuren + Nebel + Regen + Tonwert.
{
'use strict';
const { T, MW, MH, TER } = SIM;
const A = WART, SUN = A.SUN, lin = A.lin, clamp = A.clamp, vnoise = A.vnoise, hash = A.hash;
const W = (MW + MH) * 16, OX = MH * 16, OY = 112, H = (MW + MH) * 8 + OY + 24, N = W * H;
const HMW = MW * 8, HMH = MH * 8;
// ---------- Welt-Puffer ----------
const ALB = new Uint8Array(N * 3), NRM = new Int8Array(N * 3), EMI = new Uint8Array(N * 3), DEP = new Float32Array(N).fill(-1e9);
const SPC = new Uint8Array(N), SHN = new Uint8Array(N), WETB = new Uint8Array(N), KIND = new Uint8Array(N), SKY = new Uint8Array(N), SUNB = new Uint8Array(N);
const LD = new Uint16Array(N * 3), LS = new Uint16Array(N * 3), GH = new Float32Array(N), HM = new Float32Array(HMW * HMH);
// Boden-Zwischenspeicher (damit beim Bauen der Boden nicht neu berechnet werden muss)
const NEU = !!(A.RUHE && A.RUHE.an);   /* 57-STIL: Zeichenstil „Gezeichnet“ (false = „Klassisch“) */
const SF = NEU && window.SCHATTEN57 ? new Uint16Array(N) : null;   /* 57-SCHATTEN: Bodenschatten in 4×4 feinen Punkten je Bildpunkt (js/schatten57.js) */
const UMR = new Uint8Array(NEU ? N : 1);   /* 57-RUHE: Umriss der Modelle (kein Schnee darauf) */
const SNW = new Uint8Array(N);   // 28-WINTER: Schnee-Schwelle je Bildpunkt (0 = nie, 1–210 = ab dieser Schneehöhe ×255 weiß, 212–254 = Straße/Weg: nur grauer Matsch)
const GALB = new Uint8Array(N * 3), GNRM = new Int8Array(N * 3), GSPC = new Uint8Array(N), GSHN = new Uint8Array(N), GWET = new Uint8Array(N), GKIND = new Uint8Array(N);
const ALIN = new Float32Array(256); for (let i = 0; i < 256; i++) ALIN[i] = (i / 255) ** 2;
const enc = v => v <= 0 ? 0 : v >= 1 ? 255 : Math.round(Math.sqrt(v) * 255);
const LSC = 2048, ESC = 48;
const FW4 = Math.ceil(W / 4) + 1, FH4 = Math.ceil(H / 4) + 1;
const FLM = new Float32Array(FW4 * FH4 * 3), LKM = new Float32Array(FW4 * FH4), FMM = new Float32Array(FW4 * FH4);
let inst = [], LIGHTS = [];

// ---------- Instanzen (Gebäude + Natur) ----------
// Logik-Kennung → Grafik-Kennung (ART2 von Agent KUNST kennt die meisten deutschen Namen selbst)
const LVC = { studentenheim: 'dorm', seniorenheim: 'senior', saegewerk: 'saw', schreinerei: 'join', moebelhaus: 'furn', steinbruch: 'quarry', baufirma: 'build', autohaendler: 'dealer', werkstatt: 'garage', taxi: 'taxi', eisdiele: 'ice', kino: 'cine', disco: 'disco', bowling: 'bowl', rollschuh: 'rink', spielhalle: 'arc', videothek: 'vid' };
const ARTMAP = { studentenheim: 'dorm1', seniorenheim: 'senior1', schreinerei: 'join1', moebelhaus: 'furn1', steinbruch: 'quarry1', baufirma: 'build1', autohaendler: 'dealer1', werkstatt: 'garage1', taxi: 'taxi1', eisdiele: 'ice1', kino: 'cine1', disco: 'disco1', bowling: 'bowl1', rollschuh: 'rink1', muehle: 'mill1', molkerei: 'dairy1', metzgerei: 'butch1', spedition: 'cargo1', supermarkt: 'mart1', spielplatz: 'play1', kindergarten: 'kiga1', schule: 'school1', feuerwehr: 'fire1', wohnwagen: 'wagen1', huette: 'haus1', baeckerei: 'bak1', baumarkt: 'diy', bank: 'bench', baum: 'tree', brunnen: 'fountain', gemischt: 'general', huehner: 'henhouse', lamp: 'slamp', bushalt: 'busstop', arzt: 'med1', siedlung: 'apt1', polizei: 'pol1' };
const ARTID = window.ARTID = id => { const k = ARTMAP[id] || id; if (k === 'busstop' && !A.has('busstop')) return A.has('bench') ? 'bench' : 'lamp'; if (k === 'slamp' && !A.has('slamp')) return 'lamp'; return k; };
// TEMPO: Bau-Thread – gleiche Bau-Dateien in einem Worker (js/hdworker.js). req(k, K, cb): cb(S | null). Ohne Worker: ok = false → wie bisher im Hauptprogramm.
const ARTW = window.ARTW = (() => { let w = null, n = 0; const cb = new Map();
  try { if (window.Worker && !/[?&]artw=0/.test(location.search)) { const src = (document.currentScript && document.currentScript.src) || 'js/render.js'; w = new Worker(src.replace(/render\.js/, 'hdworker.js') + (window.G36 ? (src.indexOf('?') < 0 ? '?' : '&') + 'g36t=' + Object.keys(G36.teile).filter(k => G36.teile[k]).join(',') + '&stil=' + (window.FOGSTIL || 'neu') /* 57-STIL */ : '') /* 36-GRAFIK: Bau-Thread rechnet mit denselben Teil-Schaltern */ + (A.figPx ? (src.indexOf('?') < 0 && !window.G36 ? '?' : '&') + 'figur=' + A.figPx : '') /* 47-MASS: gleiches Figuren-Maß im Bau-Thread */);
    w.onmessage = ev => { const m = ev.data, f = cb.get(m.id); cb.delete(m.id); if (f) try { f(m.S || null, m.err); } catch (e) { console.warn('ARTW', e); } };
    w.onerror = er => { console.warn('ARTW aus', er && er.message); w = null; const fs = [...cb.values()]; cb.clear(); for (const f of fs) try { f(null, 'worker'); } catch (e) { /* egal */ } }; } } catch (e) { w = null; }
  return { get ok() { return !!w; }, get busy() { return cb.size; }, req(k, K, f, kp) { if (!w) return false; const id = ++n; cb.set(id, f); try { w.postMessage({ id, k, K, kp: kp || null /* 34-FEIN: fertig verpackt zurück */ }); return true; } catch (e) { cb.delete(id); return false; } },
    reqV(v, f) { if (!w) return false; const id = ++n; cb.set(id, f); try { w.postMessage({ id, volk: v }); return true; } catch (e) { cb.delete(id); return false; } } }; })();   // NA26: Ränge-Füllbild im Bau-Thread
const AWP = new Map();   // TEMPO: Modell-Schlüssel → 1 unterwegs, 2 = Worker konnte nicht (dann im Hauptprogramm)
function artReq(k) { const key = k[0] + ':' + k[1] + ':' + k[2]; const st = AWP.get(key); if (st === 1) return true; if (st === 2 || !ARTW.ok || !A.put) return false;
  AWP.set(key, 1); if (!ARTW.req(k, 1, S => { if (S && A.put(k[0], k[1], k[2], S)) AWP.delete(key); else AWP.set(key, 2); })) { AWP.set(key, 2); return false; } return true; }
let MISS = null;
// TEMPO: nach dem Laden – Grundmodelle aller Bauteile (Baumenü-Bild, Bau-Vorschau) im Bau-Thread bestellen; das erste Porträt einmal zeichnen (Einrichtung ~60 ms bei 4× sonst im ersten Dialog)
function prewarm() {
  try { const PA = window.PEOPLEART, p0 = SIM.S && SIM.S.people[0]; if (PA && PA.portrait && p0 && window.PEOPLE && PEOPLE.lookNow) PA.portrait(PEOPLE.lookNow(p0), 'neutral', 48, { age: p0.age, sex: p0.sex }); } catch (e) { /* egal */ }
  if (!ARTW.ok || !A.cached || !G.BDEF) return; const seen = new Set();
  for (const id in G.BDEF) { const d = G.BDEF[id]; if (!d || d.paint || d.fl || d.flAb) continue; const ks = [ARTID(id)]; try { if (SIM.LVA && SIM.LVA[id]) ks.push(SIM.artOf(id, 1)); } catch (e) { /* egal */ }
    for (const k of ks) { if (!k || seen.has(k) || !A.has(k)) continue; seen.add(k); if (!A.cached(k, 0, 0)) artReq([k, 0, 0]); } }
  // Baumenü-Bilder selbst (Beleuchtung je Bild ein paar ms) in Häppchen, sobald das Modell da ist
  const L = [...seen], A2 = window.ART2; let i = 0, tries = 0; if (!A2 || !A2.thumb || !VIEW.idle) return;
  VIEW.idle(ms => { const t0 = performance.now(); while (i < L.length && performance.now() - t0 < ms) { const k = L[i]; if (A.cached(k, 0, 0)) { try { A2.thumb(k, 0); } catch (e) { /* egal */ } i++; } else if (AWP.get(k + ':0:0') === 1 && tries++ < 3000) return true; else i++; } return i < L.length; }, 'thumbs'); }
const closedC = new Map();
function closedSpr(sp) { let c = closedC.get(sp); if (!c) { c = Object.assign({}, sp, { emi: new Float32Array(sp.emi.length), lights: [], smoke: [], steam: [] }); closedC.set(sp, c); } return c; } // geschlossen: dunkle Fenster, kein Rauch
function modelOf(kind, v, ref, mirG) {
  if (kind === 'hof' && ref && ref.skin === 'stall') kind = 'dairyfarm';   /* 32-HOF: umgebauter Kuhstall behält sein Bild */
  if (kind === 'dead') return A.model('dead', v & 1);
  if (kind === 'pine' || kind === 'rock' || kind === 'bush') return A.model(kind, v & 3);
  const mir = ref ? (ref.r || ref.q ? SIM.rotOf(ref) : 0) : (mirG ? SIM.rotOf({ t: kind }) : 0), /* DREH: b.q = Richtung 0–3 */ AM = (id, vv2) => MPROBE && A.cached && !A.cached(id, vv2, mir) ? (MISS = [id, vv2, mir], null) : A.model(id, vv2, mir), /* TEMPO: MPROBE = nur Fertiges, MISS = was fehlt */ lv = ref && ref.lv || 1, g = ref && ref.garden || [], vv = v & 3; let sp;
  if (kind === 'wohnwagen') sp = AM('wagen' + lv, vv | (ref && ref.id && SIM.tpSign(ref) ? 4 : 0) | (g[0] || 0) << 3 | (g[1] || 0) << 7);
  else if (kind === 'huette') sp = AM('haus' + lv, vv | (g[0] || 0) << 2 | (g[1] || 0) << 6 | (g[2] || 0) << 10);
  else if (kind === 'siedlung') sp = AM('apt' + lv, lv === 1 ? (ref ? SIM.unitMask(ref) : 15) : (ref ? SIM.litLevel(ref) : 3));
  else if (kind === 'studentenheim' && ref && ref.hall && A.has('hall' + lv)) sp = AM('hall' + lv, vv | ((ref.hall - 1) & 7) << 2);   // 29-SCHULE: Hall am College (Name, Farbe, Wimpel – js/art-campus.js)
  else if (LVC[kind]) sp = AM(LVC[kind] + lv, vv);
  else if (kind === 'muehle') sp = AM('mill' + lv, vv); else if (kind === 'molkerei') sp = AM('dairy' + lv, vv); else if (kind === 'metzgerei') sp = AM('butch' + lv, vv); else if (kind === 'spedition') sp = AM('cargo' + lv, vv); else if (kind === 'supermarkt') sp = AM('mart' + lv, vv);
  else if (kind === 'spielplatz') sp = AM('play' + lv, vv); else if (kind === 'kindergarten') sp = AM('kiga' + lv, vv); else if (kind === 'schule') sp = AM('school' + lv, vv); else if (kind === 'feuerwehr') sp = AM('fire' + lv, vv);
  else if (kind === 'polizei') sp = AM('pol' + lv, vv); else if (kind === 'arzt') sp = AM('med' + lv, vv); else if (kind === 'baeckerei') sp = AM('bak' + lv, vv);
  else if ((kind === 'bahnsteig' || kind === 'sternwarte') && A.has(kind + lv)) sp = AM(kind + lv, vv);   // K2: Kapitel-2-Gebäude mit 4 Stufen (js/art-k2.js)
  else if (SIM.LVA && SIM.LVA[kind] && A.has(SIM.LVA[kind] + lv)) sp = AM(SIM.LVA[kind] + lv, vv);   // STUFEN: Grafik je Ausbaustufe (sim.js LVA; Stufe 1 = Grundbild bzw. savings1)
  else sp = AM(ARTID(kind), kind === 'baum' && window.WINTERLAUB ? vv | 4 : vv);   /* 48-FEHLER: gepflanzte Laubbäume im Winter kahl */
  if (!sp) return null;   // TEMPO: (nur bei MPROBE) Modell noch nicht gebaut
  return ref && (ref.closed || ref.ohneWeg || ref.betrieb === 'leer' || (ref.id && LITS.get(ref.id) === false)) ? closedSpr(sp) : sp;   // dunkel: geschlossen, leer, niemand (wach) zuhause / Betrieb zu
}
// ---------- Fensterlicht nach Bewohnern ----------
// Wohnhaus: Licht nur, wenn ein Bewohner zuhause und wach ist (abends gehen die Lichter nach und nach an, beim Schlafengehen aus).
// Betrieb: Licht nur, wenn geöffnet oder jemand drin ist. Rathaus/Haltestelle/Deko bleiben wie sie sind. Änderungen backen nur das betroffene Gebäude nach (verteilt).
const LITS = new Map(); let litT = 0, OCC = null;
function litOf(b) {
  if (window.REPARATUR && REPARATUR.dunkel(b)) return false;   // REPARATUR R11: Laterne kaputt / Stromausfall → dunkel
  const d = SIM.DB(b); if (!d || d.decor || d.flat || d.land || b.t === 'rathaus' || b.t === 'bushalt') return true;
  if (d.cap) return !!(OCC && OCC.has(b.id));   // Wohnhaus: Licht, sobald jemand dort wohnt (Marcel: auf einen Blick sehen, was bewohnt ist)
  if (d.jobs) { try { return !!SIM.isOpen(b); } catch (e) { return true; } }   // Betrieb: Licht nach Öffnungszeit (nicht bei jedem Kunden umschalten – spart Neu-Backen)
  return true;
}
function litPoll(real) {
  litT -= real; if (litT > 0) return; litT = 0.6; const S = SIM.S; if (!S || !S.b) return;
  OCC = new Set(); for (const q of S.people || []) if (q && q.home != null) OCC.add(q.home);
  for (const b of S.b) { if (!b.id) continue; const v = litOf(b), o = LITS.get(b.id); if (o === v) continue; LITS.set(b.id, v); if (o !== undefined || !v) simCh.push(b); }
}
function mkInst(spr, tx, ty, ref, isB) {
  const bx = Math.round(OX + (tx - ty) * 16 - spr.ax), by = Math.round(OY + (tx + ty) * 8 - spr.ay);   // STUFEN: ganze Pixel (Stufe-2-Grafiken haben ay = x,5 → sonst unsichtbar)
  return { spr, tx, ty, bx, by, ref, isB, base: (tx + ty) * 16 };
}
// ---------- FLAECHE: Flächen (js/flaechen.js + js/flaechen-art.js) ----------
// Boden-Zellen (FLART.bodenPlan) liegen in FLB und werden beim Backen statt des Geländes gezeichnet; Teile (Bäume, Bänke, Teich …) sind normale Instanzen
// (Tiefe (tx+ty)·16, gebrochene tx/ty bei Viertel-Feld-Teilen, Licht/Schatten/HD wie Gebäude). Neu nur, wenn sich Flächen ändern oder die Jahreszeit wechselt.
const FLB = new Array(MW * MH).fill(null); let flKey = -1, flJz = -1, flInst = [], flSn = -1;
// 28-WINTER: liegt Schnee? (mit Abstand zwischen Ein/Aus, damit Flächen nicht hin und her wechseln) – Felder/Bäume/Sportplätze zeigen Schnee nur dann
let snowOnV = 0; const snowOn = () => { const v = (SIM.S && SIM.S.snow) || 0; if (v >= 0.3) snowOnV = 1; else if (v < 0.18) snowOnV = 0; return snowOnV; }, flSnOf = jz => jz === 3 ? snowOn() : 1;
function flBuild(force) {
  const F = window.FLAECHE, R = window.FLART; if (!F || !R || F.MW !== MW) { flInst = []; return false; }
  const jz = SIM.season ? SIM.season() : 1, sn = flSnOf(jz); if (!force && F.gver === flKey && jz === flJz && sn === flSn) return false; flKey = F.gver; flJz = jz; flSn = sn; R.jz = jz; R.sn = sn;   // 28-WINTER: sn
  FLB.fill(null); flInst = []; spPlan.clear();
  for (const id of F.liste()) { const plan = F.inhalt(id); if (!plan) continue; if ((plan.typ === 'sport' || plan.typ === 'eis') && window.SPART) { spBuild(id, plan); continue; }   /* SPORT */ const bp = R.bodenPlan(plan), ref = { fl: id, flT: plan.typ };
    const add = (q, tx, ty) => { if (!q) return; const sp = A.model(q.id, q.v, q.rot); if (sp) flInst.push(mkInst(sp, tx, ty, ref, false)); };
    for (const z of bp.values()) { if (z.x < 0 || z.y < 0 || z.x >= MW || z.y >= MH) continue; FLB[z.y * MW + z.x] = z; if (z.k === 'acker') add(R.ackerTeil(z), z.x, z.y); }
    for (const t of plan.teile.concat(plan.gross)) { const zc = bp.get(t.x + ',' + t.y), q = R.teil(t, plan.typ, null, null, { klein: !t.q && !!(zc && zc.rand) }); if (q) add(q, q.tx, q.ty); }
    for (const k of plan.kanten) add(R.kante(k), k.x, k.y); }
  return true;
}
// ---------- SPORT: Sportgelände/Eis-Gelände (js/art-sport.js SPART, Daten js/talente.js TALENT) ----------
// Plan aus dem Rechteck der Fläche (SPART.plan), Teile als gebackene Instanzen, Boden über SPART.boden. Neu gebaut nur, wenn sich Fläche, Licht, Schnee, Modus oder Spielstand ändern
// (fehlende Modelle vorher im Bau-Thread). Je Bild nur: Füllbilder der Ränge (Spieltag), Spieler + Ball, erste Reihe (≤ 20 echte Bewohner), Flutlicht-Schein.
const spPlan = new Map(); let spKey = '', spT = 0, spMiss = 0, spZc = null, spZt = -1;
// NA26: Füllbild-Modelle der Ränge im Bau-Thread rechnen (einmal abholen); 1 = unterwegs, 2 = Bau-Thread konnte nicht (dann wie bisher im Hauptprogramm)
const SPQ = new Map();
function spQuelle(id, v, rot, K) { if (K !== 1 || !ARTW.ok) return undefined; const k = id + ':' + v + ':' + rot, q = SPQ.get(k); if (q === 2) return undefined; if (q === 1) return null; if (q) { SPQ.delete(k); return q; }
  if (SPQ.size > 240) { for (const [k2, q2] of SPQ) { if (q2 !== 1) SPQ.delete(k2); if (SPQ.size < 200) break; } if (SPQ.size > 240) return undefined; }
  SPQ.set(k, 1); if (!ARTW.req([id, v, rot], 1, S => SPQ.set(k, S || 2))) { SPQ.set(k, 2); return undefined; } return null; }
if (window.SPART && SPART.setQuelle) SPART.setQuelle(spQuelle);
const SPZ = new Map();   // NA26: fertig gerechnete Atlas-Zellen aus dem Bau-Thread (einmal abholen)
function spZelle(A, fr, vb1) { if (!ARTW.ok || !ARTW.reqV || A.K !== 1) return undefined; const k = A.id + ':' + vb1 + ':' + A.rot + ':' + A.nacht, q = SPZ.get(k); if (q === 2) return undefined; if (q === 1) return null; if (q) { SPZ.delete(k); return q; }
  if (SPZ.size > 300) { for (const [k2, q2] of SPZ) { if (q2 !== 1) SPZ.delete(k2); if (SPZ.size < 240) break; } if (SPZ.size > 300) return undefined; }
  SPZ.set(k, 1); if (!ARTW.reqV({ id: A.id, vb0: A.vb | (15 << 5), vb1, rot: A.rot, nacht: A.nacht }, z => SPZ.set(k, z && z.px ? z : 2))) { SPZ.set(k, 2); return undefined; } return null; }
if (window.SPART && SPART.setZellQuelle) SPART.setZellQuelle(spZelle);
// NA26: Heimspiele der nächsten 4 Stunden (für die Vorarbeit): Ort, Füllstufe (geschätzt, wenn noch offen), Kader, Gastfarbe
function spVorList(h) { const S = SIM.S, out = []; try { const d = S.day | 0, TK = window.TALENTE;
  for (const e of (S.tal && S.tal.plan) || []) { if (e.d !== d || !e.heim || e.fertig || !(e.std - h < 4 && e.std - h > -0.5)) continue; const tm = S.tal.teams && e.team && S.tal.teams[e.team];
    const g = e.art === 'spiel' ? ((e.tier >= 2 ? window.TALENT && TALENT.LANDES : TK && TK.ORTE) || []).find(x => x.id === e.geg) : null;
    out.push({ ort: e.ort, art: e.art, fb: e.fb, tier: e.tier | 0, gross: e.gross ? 1 : 0, team: e.team || 'fussball', kader: e.kader || (tm && tm.sp) || [], gf: g && g.farbe }); } } catch (er) { /* egal */ } return out; }
const spZ = () => { const now = performance.now(); if (spZt < 0 || now - spZt > 900) { spZt = now; try { const h = SIM.S.time * 24; spZc = window.TALENT && TALENT.an ? TALENT.zeichnen(h) : null; if (spZc) { const sl = TALENT.stadtleben(); spZc.bald = sl ? sl.heute.filter(e => e.heim && !e.fertig && e.std - h < 1.5 && e.std - h > -0.5).map(e => e.ort) : []; spZc.vor = spVorList(h); }   /* NA26 */ } catch (e) { spZc = null; } } return spZc; };
function spOpt(id, f) { const Z = spZ(), gl = Z && Z.gelaende.find(g => g.id === 'f' + id), s = Z && Z.spiel && Z.spiel.ort === 'f' + id && Z.spiel.heim ? Z.spiel : null, jz = SIM.season ? SIM.season() : 1, dark = SIM.dayLight ? SIM.dayLight().dark : 0;
  return { id, art: f.typ, lv: f.lv, hs: f.hs || 'fussball', box: f.box.slice(), modus: gl ? gl.modus : undefined, schnee: snowOn() && !(f.typ === 'eis' && f.lv >= 4) ? 1 : 0,   /* 28-WINTER: nur bei liegendem Schnee */ licht: dark > 0.45 ? 1 : 0,
    team: gl && gl.team && gl.team.farbe != null ? gl.team.farbe : undefined, stand: s ? [s.stand[0] | 0, s.stand[1] | 0] : [0, 0], tor: 0, bild: 0, spiel: s ? 1 : 0, jz }; }
// NA26: Flutlicht: je Mast ein Licht, dazu eines hoch über der Feldmitte (die Masten stehen nur noch links, rechts und hinten – die Spieler vorne sollen nicht im Dunkeln laufen)
function spLichter(P) { const out = [], c = lin('#fff0d8').map(v => v * 1.5); let n = 0; for (const t of P.teile) if (t.k === 'flutlicht') { n++; out.push({ X: t.tx * 16 + 8, Y: t.ty * 16 + 8, Z: 44, r: 120, c, kind: 'lamp', sport: 1 }); }
  const f = P.feld; if (n && f) out.push({ X: f.mitte[0], Y: f.mitte[1], Z: 60, r: Math.max(90, Math.hypot(f.x1 - f.x0, f.y1 - f.y0) * 0.62), c: lin('#fff4e0').map(v => v * 1.1), kind: 'lamp', sport: 1 }); return out; }
function spBuild(id, plan) { const F = window.FLAECHE, f = F.get(id); if (!f) return; const o = spOpt(id, f), P = SPART.plan(o), ref = { fl: id, flT: plan.typ }, cells = new Set(F.zellen(id)); spPlan.set(id, { P, o, gver: F.gver });
  for (const z of P.boden) { const i = z.y * MW + z.x; if (z.x < 0 || z.y < 0 || z.x >= MW || z.y >= MH || !cells.has(i)) continue; FLB[i] = z; }
  for (const t of P.teile) { if (t.dach === 'haut') continue;   // Hallendach-Haut bleibt weg: man sieht immer hinein (Binder bleiben)
    if (ARTW.ok && A.cached && !A.cached(t.id, t.v, t.rot) && artReq([t.id, t.v, t.rot])) { spMiss = 1; continue; }
    const sp = A.model(t.id, t.v, t.rot); if (!sp) continue; const I = mkInst(sp, t.tx, t.ty, ref, false); I.sp = t; if (t.gross) I.base += 8; if (t.id === 'sp_bande') I.base -= 4; flInst.push(I); } }
function spKeyNow() { const F = window.FLAECHE; if (!F || !window.SPART) return ''; let k = F.gver + ''; for (const id of F.liste()) { const f = F.get(id); if (!f || (f.typ !== 'sport' && f.typ !== 'eis')) continue; const o = spOpt(id, f); k += '|' + id + ':' + o.hs + o.lv + (o.modus || '') + o.schnee + o.licht + o.team + o.stand + o.spiel; } return k; }
function spPoll(real) { spT -= real; if (spT > 0) return; spT = 0.5; const F = window.FLAECHE; if (!F || !window.SPART || !F.liste().some(id => { const f = F.get(id); return f && (f.typ === 'sport' || f.typ === 'eis'); })) { spKey = ''; return; }
  const k = spKeyNow(); if (k === spKey && !spMiss) return;
  if (ARTW.ok && A.cached) { let wait = false; for (const id of F.liste()) { const f = F.get(id); if (!f || (f.typ !== 'sport' && f.typ !== 'eis')) continue; for (const t of SPART.plan(spOpt(id, f)).teile) if (t.dach !== 'haut' && !A.cached(t.id, t.v, t.rot) && artReq([t.id, t.v, t.rot])) wait = true; }
    if (wait) { spT = 0.2; return; } }
  if (!spMiss && spSwap()) { spKey = k; return; }   // nur Tafel/Bänke/Licht anders: einzelne Bilder tauschen statt alles neu
  spKey = k; spMiss = 0; flBuild(true); buildInst();
  for (const id of F.liste()) { const f = F.get(id); if (!f || (f.typ !== 'sport' && f.typ !== 'eis')) continue; const b = tileBox(f.box[0] - 1, f.box[1] - 1, f.box[2] + 1, f.box[3] + 1); queueBake(b[0] - 24, b[1] - 120, b[2] + 24, b[3] + 24, [b[0] - 40, b[1] - 130, b[2] + 90, b[3] + 30], true); } }
function spSwap() { const F = window.FLAECHE, jobs = []; let lichtNeu = false;
  for (const id of F.liste()) { const f = F.get(id); if (!f || (f.typ !== 'sport' && f.typ !== 'eis')) continue; const E = spPlan.get(id); if (!E || E.gver !== F.gver) return false; const o = spOpt(id, f);
    if (o.lv !== E.o.lv || o.hs !== E.o.hs || o.schnee !== E.o.schnee || o.modus !== E.o.modus || String(o.box) !== String(E.o.box)) return false;
    const P2 = SPART.plan(o), T1 = E.P.teile, T2 = P2.teile; if (T1.length !== T2.length) return false;
    for (let i = 0; i < T1.length; i++) { const a = T1[i], b = T2[i]; if (a.id !== b.id || a.rot !== b.rot || a.tx !== b.tx || a.ty !== b.ty) return false; if (a.v !== b.v && b.dach !== 'haut') jobs.push([a, b]); }
    if (o.licht !== E.o.licht) lichtNeu = true; jobs.push([E, { P: P2, o }]); }
  const sw = new Map(); for (const I of flInst) if (I.sp) sw.set(I.sp, I);
  for (const [a, b] of jobs) { if (a.P) continue; const sp = A.model(b.id, b.v, b.rot), I = sw.get(a); if (!sp || !I) continue; if (sp.w !== I.spr.w || sp.h !== I.spr.h || sp.ax !== I.spr.ax) return false; }
  for (const [a, b] of jobs) { if (a.P) { a.P = b.P; a.o = b.o; continue; } const I = sw.get(a); if (!I) continue; I.spr = A.model(b.id, b.v, b.rot); I.sp = b; I.bx = Math.round(OX + (I.tx - I.ty) * 16 - I.spr.ax); I.by = Math.round(OY + (I.tx + I.ty) * 8 - I.spr.ay);
    const bb = tileBox(Math.floor(b.tx) - 1, Math.floor(b.ty) - 1, Math.floor(b.tx) + (b.gross ? 2 : 1), Math.floor(b.ty) + 1); queueBake(bb[0] - 16, bb[1] - 90, bb[2] + 16, bb[3] + 16, [bb[0] - 30, bb[1] - 100, bb[2] + 60, bb[3] + 24], false); }
  if (lichtNeu) { LIGHTS = LIGHTS.filter(l => !l.sport); for (const [, E] of spPlan) if (E.P.licht) LIGHTS.push(...spLichter(E.P));   // NA26: Masten + Feldlicht
    for (const [, E] of spPlan) { const b = E.o.box, bb = tileBox(b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2); queueBake(bb[0] - 24, bb[1] - 120, bb[2] + 24, bb[3] + 24, [bb[0] - 40, bb[1] - 130, bb[2] + 90, bb[3] + 30], true); } }
  return true; }
// Füllbilder: Bild aus einem Canvas-Atlas in den Licht-Puffer (Farben sind fertig beleuchtet → umgekehrter Tonwert, ohne Belichtung), Tiefe wie fahrende Dinge
const PROFS = window.__spP = {}; let spGet = 0, spNew = 0, spTk = 0; const spPix = new WeakMap(), spInv = new Float32Array(256); for (let c = 0; c < 256; c++) { const v = Math.min(0.995, Math.pow(c / 255, 2.2)); spInv[c] = -Math.log(1 - v); }
function spBlit(cv, sx, sy, w, h, bx, by, cx, cy, occD) { let M = spPix.get(cv); if (!M) spPix.set(cv, M = new Map()); const ck = sx + ',' + sy + ',' + w + ',' + h; let d = M.get(ck);   // je Zelle einmal auslesen (Atlas wächst häppchenweise)
  if (!d) { if (spGet++ > 2) return; try { d = cv.getContext('2d').getImageData(sx, sy, w, h); } catch (e) { return; } M.set(ck, d); } sx = 0; sy = 0;
  const px = d.data, cw = d.width, ik = 1 / (F.exp || 1.2);
  for (let y = 0; y < h; y++) { const vy = by + y - cy; if (vy < 0 || vy >= VH) continue; const wrow = (vy + cy) * W; for (let x = 0; x < w; x++) { const vx = bx + x - cx; if (vx < 0 || vx >= VW) continue;
    const q = ((sy + y) * cw + sx + x) * 4, a = px[q + 3] / 255; if (a < 0.05) continue; const wi = wrow + vx; if (KIND[wi] === 2 && DEP[wi] > occD + 3) continue;
    const o = vy * VW + vx; fR[o] = fR[o] * (1 - a) + spInv[px[q]] * ik * a; fG[o] = fG[o] * (1 - a) + spInv[px[q + 1]] * ik * a; fB[o] = fB[o] * (1 - a) + spInv[px[q + 2]] * ik * a; } } }
const spEnt = new Map();   // Figuren am Spieltag (Spieler, erste Reihe) – bleiben zwischen den Bildern bestehen
// NA26: Vorarbeit je Gelände (VIEW.idle, Häppchen): Füllbilder aller Ränge in der erwarteten Füllstufe, Spieler-Bilder beider Teams
const spVorS = new Map(), spSp = (t, nacht) => (t._spv && t._spv.n === nacht ? t._spv : (t._spv = { n: nacht, sp: SPART.teilVolk(t, { K: 1, nacht }) })).sp;   // Füllbild-Angaben je Rang-Teil merken
function spFbSchaetz(id, e, Z) { try { const gl = Z && Z.gelaende.find(g => g.id === 'f' + id), pl = (gl && gl.plaetze) || 40; let n = SIM.S.people.length * 0.16 * (0.6 + 0.15 * e.tier) * (e.gross ? 1.3 : 0.8); if ((SIM.S.flags.kapitel | 0) >= 3) n *= 1.25; n = Math.max(6, Math.min(pl, n)); return Math.round(Math.min(1, n / pl) * 8); } catch (er) { return 8; } }
function spVor(id, P, e, nacht, Z) { const fb = e.fb != null ? e.fb | 0 : spFbSchaetz(id, e, Z), key = fb + '|' + nacht + '|' + P.raenge.length; let st = spVorS.get(id); if (st && st.key === key && (st.fertig || st.lauf)) return;
  if (!st || st.key !== key) spVorS.set(id, st = { key, i: 0, fertig: 0, lauf: 0 }); if (!fb || !window.VIEW || !VIEW.idle) return; st.lauf = 1;
  VIEW.idle(ms => { const t0 = performance.now(); let offen = 0;
    for (const t of P.raenge) { if (!t.volk) continue; const sp = spSp(t, nacht); if (SPART.bereit(sp, fb)) continue; offen++; try { for (let b = 0; b < 4; b++) SPART.volk(sp, fb, b, 0); SPART.volk(sp, fb, 0, 1); SPART.volk(sp, fb, 1, 1); } catch (er) { /* egal */ } if (performance.now() - t0 > ms) return true; }
    if (e.art === 'spiel') { const sport = e.team === 'eishockey' ? 'eishockey' : e.team || 'fussball', ids = (e.kader || []).slice(0, 6), nT = Math.min(6, Math.max(3, ids.length || 5));
      while (st.i < nT * 2) { const side = st.i >= nT ? 1 : 0, i = st.i % nT, pid = side === 0 ? ids[i] : 0, pp = pid ? SIM.personById(pid) : null;   // je Aufruf nur einzelne Bilder (je ~3 ms), nie ein ganzer Spieler auf einmal
        try { if (!st.fg) st.fg = SPART.figur({ sport, rolle: i === 0 ? 'torwart' : 'feld', team: side === 0 ? (P.tf != null ? P.tf : 0) : e.gf || 'rot', look: pp && window.PEOPLE ? PEOPLE.lookNow(pp) : undefined, nr: i + 1 });
          const j = st.j | 0; if (st.fg) { if (j < 16) st.fg.get('lauf', j >> 2, j & 3, 1); else st.fg.get('steh', j - 16, 0, 1); } st.j = j + 1; } catch (er) { st.j = 99; }
        if (!st.fg || st.j >= 20) { st.i++; st.j = 0; st.fg = null; }
        if (performance.now() - t0 > ms) return true; } }
    if (offen) return true; st.fertig = 1; st.lauf = 0; return false; }, 'spVor' + id); }
function spFigWrap(fg, key) { return { key, look: fg.look, get: (a, d, f) => typeof a === 'number' ? fg.get('lauf', d, a, 1) : fg.get(a === 'idle' || a === 'talk' ? 'steh' : a, d, f | 0, 1) }; }
// NA26: Aufstellung je Teamgröße [längs, quer] (eigenes Tor bei längs −0,5) und wie stark jeder dem Ball folgt
const SP_FORM = { 3: [[-0.46, 0], [-0.22, 0], [0.14, 0]], 4: [[-0.46, 0], [-0.27, -0.22], [-0.27, 0.22], [0.12, 0]], 5: [[-0.46, 0], [-0.28, -0.24], [-0.28, 0.24], [-0.04, -0.06], [0.18, 0.14]], 6: [[-0.46, 0], [-0.29, -0.24], [-0.29, 0.24], [-0.07, -0.3], [-0.07, 0.3], [0.17, 0]] };
const SP_ZUG = { 3: [0, 0.2, 0.3], 4: [0, 0.15, 0.15, 0.3], 5: [0, 0.12, 0.12, 0.25, 0.3], 6: [0, 0.12, 0.12, 0.22, 0.22, 0.3] };
function spFrame(list, cx, cy, dyn) {
  if (!spPlan.size || !window.SPART) return; spGet = 0; spNew = 0; const t0 = performance.now(), Z = spZ(), tk = performance.now() / 1000, nacht = F.dark > 0.45 ? 1 : 0, seen = new Set(); if (window.VIEW && VIEW.idle && SPART.wartend && SPART.wartend() > 0) VIEW.idle(ms => { if (spTk++ % 3) return SPART.wartend() > 0; try { SPART.takt(Math.min(2, ms)); } catch (e) { return false; } return SPART.wartend() > 0; }, 'spTakt');   // Füllbilder in Häppchen (höchstens jedes 3. Bild)
  for (const [id, E] of spPlan) { const P = E.P, f = P.feld; if (!f) continue;
    const [ax, ay] = toScreen(f.mitte[0], f.mitte[1], 0); if (ax - cx < -420 || ax - cx > VW + 420 || ay - cy < -320 || ay - cy > VH + 320) continue;   // Gelände nicht im Bild
    if (P.licht && F.dark > 0.2) for (const t of P.teile) if (t.k === 'flutlicht') { const [sx, sy] = toScreen(t.tx * 16 + 8, t.ty * 16 + 8, 40); dyn.push([Math.round(sx - cx), Math.round(sy - cy), 18, [1.4, 1.35, 1.2], 0.9 * F.dark]); }   // Schein am Mast
    const s = Z && Z.spiel && Z.spiel.ort === 'f' + id && Z.spiel.heim ? Z.spiel : null;
    if (!s) { const vb = Z && Z.vor && Z.vor.find(e => e.ort === 'f' + id); if (vb) spVor(id, P, vb, nacht, Z); continue; }   // NA26: Füllbilder + Spieler-Bilder vor dem Anpfiff im Leerlauf vorbereiten (nie im Bild selbst)
    // Ränge: Füllbilder
    const fb = Math.max(0, Math.min(8, s.fuellBild | 0)), jubel = (s.tore || []).some(x => x.wir && Math.abs(x.t - s.fortschritt) < 0.012) ? 1 : 0;
    const q0 = performance.now(); let qb = 0; if (fb > 0) for (const t of P.raenge) { if (!t.volk) continue; let v = null; try { const sp = spSp(t, nacht), fr = (window.GQ && GQ.low) ? 0 : ((tk * 3) | 0) & 3; v = SPART.volk(sp, fb, fr, jubel); if (!v && SPART.volkDa) for (const d of [-1, 1, -2, 2, -3, 3]) { v = SPART.volkDa(sp, fb + d, fr, jubel); if (v) break; } } catch (e) { v = null; } if (!v || !v.cv) continue;   // NA26: noch nicht fertig → nächste fertige Füllstufe
      const kx = OX + (t.tx - t.ty) * 16, ky = OY + (t.tx + t.ty) * 8; const qb0 = performance.now(); spBlit(v.cv, v.sx, v.sy, v.w, v.h, Math.round(kx - v.ax), Math.round(ky - v.ay), cx, cy, (t.tx + t.ty + 1) * 16 + 8); qb += performance.now() - qb0; }
    PROFS.volk = (PROFS.volk || 0) * 0.9 + (performance.now() - q0 - qb) * 0.1; PROFS.blit = (PROFS.blit || 0) * 0.9 + qb * 0.1; const q1 = performance.now();
    if (!(s.fortschritt > 0 && s.fortschritt < 1)) continue;
    // Spieler: je Seite bis 6, laufen um ihre Plätze dem Ball nach
    const sport = s.sport === 'eishockey' ? 'eishockey' : (s.sport || 'fussball'), L = f.lang, B = f.breit, nT = Math.min(6, Math.max(3, (s.spieler || []).length || 5));
    const loc = (u, v) => f.ax ? [f.mitte[0] + v * B, f.mitte[1] + u * L] : [f.mitte[0] + u * L, f.mitte[1] + v * B];   // u längs (−0,5 … 0,5), v quer
    const bu = Math.sin(tk * 0.37) * 0.3 + Math.sin(tk * 1.3) * 0.06, bv = Math.sin(tk * 0.61 + 1) * 0.26, [bx, by] = loc(bu, bv);
    // NA26: feste Positionen (Tor, Abwehr, Mitte, Sturm), Gast spiegelbildlich; die Mannschaft rückt mit dem Ball, je Team geht nur der Nächste richtig hin
    const FORM = SP_FORM[nT], ZUG = SP_ZUG[nT], cl = (x, a) => Math.max(-a, Math.min(a, x)), jag = [-1, -1];
    for (let side = 0; side < 2; side++) { const sg = side ? -1 : 1; let bd = 1e9; for (let i = 1; i < nT; i++) { const d = Math.hypot(sg * FORM[i][0] - bu, sg * FORM[i][1] - bv); if (d < bd) { bd = d; jag[side] = i; } } }
    for (let side = 0; side < 2; side++) for (let i = 0; i < nT; i++) { const k = id + ':' + side + ':' + i; seen.add(k); let e = spEnt.get(k);
      if (!e && spNew++ >= 2) continue;   // höchstens 2 neue Spieler-Figuren je Bild
      if (!e) { const pid = side === 0 ? (s.spieler || [])[i] : 0, pp = pid ? SIM.personById(pid) : null; let fg = null; try { fg = SPART.figur({ sport, rolle: i === 0 ? 'torwart' : 'feld', team: side === 0 ? (P.tf != null ? P.tf : 0) : (s.gegner && s.gegner.farbe) || 'rot', look: pp && window.PEOPLE ? PEOPLE.lookNow(pp) : undefined, nr: i + 1 }); } catch (er) { fg = null; } if (!fg) continue;
        const h0 = loc((side ? -1 : 1) * FORM[i][0], FORM[i][1]); e = { kind: 'sport', id: 'sp' + k, st: 'out', talkT: 0, anim: 0, moving: false, x: h0[0], y: h0[1], age: 25, look: fg.look || (pp && pp.look) }; e._fig = spFigWrap(fg, 'sp|' + k); e._figL = window.PEOPLE && PEOPLE.lookNow ? PEOPLE.lookNow(e) : null; spEnt.set(k, e); }
      const sg = side ? -1 : 1, fu = sg * FORM[i][0] + bu * 0.3, fv = sg * FORM[i][1], zug = i === jag[side] ? 0.8 : ZUG[i], [tx, ty] = loc(i === 0 ? sg * -0.46 : cl(fu + (bu - fu) * zug, 0.46), cl(i === 0 ? bv * 0.25 : fv + (bv - fv) * zug, 0.42)), dx = tx - e.x, dy = ty - e.y, dd = Math.hypot(dx, dy);   // NA26
      if (dd > 1.5) { const v = Math.min(dd, 0.5); e.x += dx / dd * v; e.y += dy / dd * v; e.moving = true; e.anim = tk * 8 + i; } else { e.moving = false; e._px = e.x; e._py = e.y; const [gx, gy] = [bx - e.x, by - e.y]; e._dir = Math.abs(gx) > Math.abs(gy) ? (gx > 0 ? 0 : 3) : (gy > 0 ? 1 : 2); }
      list.push(e); }
    PROFS.fig = (PROFS.fig || 0) * 0.9 + (performance.now() - q1) * 0.1; const q2 = performance.now();
    // Ball
    try { const b2 = SPART.ball(sport === 'eishockey' ? 'puck' : sport, ((tk * 8) | 0) & 3, 1); if (b2 && b2.alb) { const [sx, sy] = toScreen(bx, by, 0); drawSpriteFast(b2, Math.round(sx - b2.ax), Math.round(sy - b2.ay), cx, cy, bx + by); } } catch (e) { /* egal */ }
    PROFS.ball = (PROFS.ball || 0) * 0.9 + (performance.now() - q2) * 0.1;
    // erste Reihe: echte Bewohner auf den Plätzen (höchstens 20)
    const R1 = (s.ersteReihe || []).slice(0, Math.min(20, P.sitze.length));
    R1.forEach((pid, i) => { const pp = SIM.personById(pid), st = P.sitze[i]; if (!pp || !st) return; const k = id + ':r' + i + ':' + pid; seen.add(k); let e = spEnt.get(k);
      if (!e && spNew++ >= 2) return;   // höchstens 2 neue Figuren je Bild
      if (!e) { e = { kind: 'zuschauer', id: 'spr' + k, st: 'out', talkT: 0, anim: 0, moving: false, x: st.x, y: st.y + 3, look: pp.look, age: pp.age, sex: pp.sex, lift: st.z | 0 }; spEnt.set(k, e); }
      e._px = e.x; e._py = e.y; e._dir = [1, 0, 2, 3][st.dir & 3]; e.anim = jubel ? tk * 6 : 0; e.talkT = jubel ? 1 : 0; list.push(e); });
  }
  for (const k of spEnt.keys()) if (!seen.has(k)) spEnt.delete(k);
  PROFS.ges = (PROFS.ges || 0) * 0.9 + (performance.now() - t0) * 0.1;
}
// Boden an Weltpunkt (X, Y): Flächen-Boden, sonst Gelände (auch für js/nahdetail.js über NAPI.ground)
const gAt = (X, Y, sx, sy) => { const tx = Math.floor(X / 16), ty = Math.floor(Y / 16); if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) { const z = FLB[ty * MW + tx]; if (z) { const g = z.k === 'sport' && window.SPART ? SPART.boden(X, Y, sx, sy, z) : FLART.boden(X, Y, sx, sy, z); if (g) return g; }   /* SPORT */ } return A.ground(X, Y, sx, sy, terrF); };
// Jahreszeit gewechselt → Flächen (Laub, Acker) neu und dort nachbacken (verteilt)
let flPollT = 0;
let flWarm = null;   // TEMPO: { jz, list, i } – Modelle der neuen Jahreszeit
function flWarmList(jz, sn) { const F = window.FLAECHE, R = window.FLART, out = [], seen = new Set(), j0 = R.jz, s0 = R.sn; R.jz = jz; R.sn = sn;   // 28-WINTER: sn
  const add = q => { if (!q) return; const k = q.id + ':' + q.v + ':' + q.rot; if (!seen.has(k)) { seen.add(k); out.push([q.id, q.v, q.rot]); } };
  try { for (const id of F.liste()) { const plan = F.inhalt(id); if (!plan || plan.typ === 'sport' || plan.typ === 'eis') continue; const bp = R.bodenPlan(plan);   /* SPORT: eigener Weg (spPoll) */
    for (const z of bp.values()) if (z.k === 'acker') add(R.ackerTeil(z));
    for (const t of plan.teile.concat(plan.gross)) { const zc = bp.get(t.x + ',' + t.y); add(R.teil(t, plan.typ, null, null, { klein: !t.q && !!(zc && zc.rand) })); }
    for (const k of plan.kanten) add(R.kante(k)); } } finally { R.jz = j0; R.sn = s0; }
  return out; }
/* 48-FEHLER: Laubbäume (gepflanzt, Allee) folgen dem Winter – Wechsel einmal, nur ihre Felder neu backen */
let wlT = 0; window.WINTERLAUB = 0;
function wlPoll(real) { wlT -= real; if (wlT > 0) return; wlT = 2; if (!SIM.season || !SIM.S) return; const w = SIM.season() === 3 ? 1 : 0; if (w === window.WINTERLAUB) return; window.WINTERLAUB = w;
  const L = SIM.S.b.filter(b => b.t === 'baum').map(b => [b.x, b.y]); for (const s of inst) if (s.ref && s.ref.strasse === 'w32_baum') L.push([s.tx, s.ty]); if (!L.length) return; if (OVR) dirty = null; buildInst();
  for (const [x, y] of L) { const b = tileBox(x, y, x, y); queueBake(b[0] - 24, b[1] - 72, b[2] + 40, b[3] + 24, [b[0] - 30, b[1] - 80, b[2] + 60, b[3] + 24]); } }
function flPoll(real) { flPollT -= real; if (flPollT > 0) return; flPollT = 2; const F = window.FLAECHE; if (!F || !window.FLART || !SIM.season || (SIM.season() === flJz && flSnOf(flJz) === flSn) || !F.liste().length) return;   // 28-WINTER: auch beim Wechsel Schnee/kein Schnee
  { const jz = SIM.season(), sn = flSnOf(jz); if (!flWarm || flWarm.jz !== jz || flWarm.sn !== sn) flWarm = { jz, sn, list: flWarmList(jz, sn), i: 0 };
    if (ARTW.ok && A.cached) { let wait = false; for (const w of flWarm.list) if (!A.cached(w[0], w[1], w[2]) && artReq(w)) wait = true; if (wait) { flPollT = 0.2; return; } }   // TEMPO: im Bau-Thread
    const t0 = performance.now(); while (flWarm.i < flWarm.list.length && performance.now() - t0 < 6) { const w = flWarm.list[flWarm.i++]; try { A.model(w[0], w[1], w[2]); } catch (e) { /* egal */ } }
    if (flWarm.i < flWarm.list.length) { flPollT = 0; return; } flWarm = null; }   // fertig vorbereitet → jetzt umschalten (wie bisher)
  flBuild(); buildInst(); for (const id of F.liste()) { const f = F.get(id), b = tileBox(f.box[0] - 1, f.box[1] - 1, f.box[2] + 1, f.box[3] + 1); queueBake(b[0] - 24, b[1] - 96, b[2] + 24, b[3] + 24, [b[0] - 40, b[1] - 110, b[2] + 90, b[3] + 30], true); } }
let MPROBE = false;
// BAUMOMENT: frisch gebaute Gebäude, deren Bau-Moment noch läuft (nie gespeichert – nach dem Laden gibt es keine laufenden Momente)
const mvRef = () => { const b = ghost && SIM.movingB; return b && b.t === ghost.t ? Object.assign({}, b, { q: SIM.rot }) : null; };   /* 48-FEHLER: beim Verschieben das Haus selbst (Stufe, Garten, Halle), gedreht wie der Schatten */
const GBL = { k: '', o: null };   /* 32-FERN: ghostBild-Zwischenspeicher */
const BORN = new WeakSet(); let BAPI = null, BMRUN = false; const BMB = new Map();   /* 32-FERN: laufende Bau-Momente id → Gebäude (zum Abschließen in der Übersicht) */
// 32-FERN: In der Übersicht läuft render() nicht → BAUMOMENT.anfang() tickt nicht, onDone käme erst nach dem Hineinzoomen und das Haus bliebe ungebacken (unsichtbar). Dort Momente sofort beenden und das Haus gleich backen.
function bmFlush() { if (!BMB.size) return; for (const [id, b] of BMB) { BMB.delete(id); BORN.delete(b); try { BAUMOMENT.abbruch(id); } catch (e) { /* egal */ } if (SIM.S.b.includes(b) && !plCh.includes(b)) plCh.push(b); } }
function bmStart(b) { const d = SIM.DB(b); if (!d || d.land || d.flat || d.paint) return false; BORN.add(b); BMB.set(b.id, b); /* 32-FERN */
  BAUMOMENT.start({ id: b.id, tx: b.x, ty: b.y, w: d.w, h: d.h, dreh: b.r ? SIM.rotOf(b) : 0, spr: modelOf(b.t, b.v || 0, b), art: d.decor ? 'deko' : 'haus',
    warteAufFertig: true, onFinale: () => { try { window.BAUMOMENT && BAUMOMENT.jubel && BAUMOMENT.jubel(b); } catch (e) { /* egal */ } }, onDone: () => { BORN.delete(b); BMB.delete(b.id); /* 32-FERN */ if (SIM.S.b.includes(b)) simCh.push(b); /* schneller Weg in simChanges: nur die Kacheln des Hauses nachbacken, verteilt */ } }); return true; }
(function strHook() { if (!window.G || !G.on) return setTimeout(strHook, 300); G.on('event', e => { if (e && e.type === 'kreuzung' && e.back) for (const q of e.back) VIEW.changed('t', { x: q[0], y: q[1] }); }); })();   // WEG: Zebra/Schatten liegen im Boden
const wegModus = g => !!(g && SIM.canPlaceWeg && (!SIM.relocating || SIM.moveMitWeg /* 29-H1: Verschieben mit Auto-Weg */) && !SIM.canPlace(g.t, g.x, g.y));   // WEG: nur wenn das Haus selbst passt und nur der Anschluss fehlt
// MEHRFACH: nach dem Setzen bleibt der Bau-Schatten, wenn dasselbe Gebäude nochmal gebaut werden darf und das Geld reicht
let mfS = null;
const mfWeiter = tp => { const d = G.BDEF[tp]; if (!d || d.fixed || d.hidden || d.fl || d.flAb || d.paint || d.paintObj) return 'aus';
  try { if (window.ui && ui._bm && ui._bm.lockOf(d)) return 'aus'; if (SIM.reqLock && SIM.reqLock(tp)) return 'aus'; if ((d.rights || 0) > (G.S.rights || 0)) return 'aus'; } catch (e) { return 'aus'; }
  return G.S.gold >= (d.cost || 0) ? '' : 'geld'; };
const mfNext = (px, py) => { const tp = ghost.t, d = SIM.PD(tp), ok = (x, y) => { try { return SIM.canPlace(tp, x, y); } catch (e) { return false; } };
  let ax = [1, 0]; if (!d.decor && !d.flat) { try { const dr = SIM.doorOf({ t: tp, x: px, y: py }), cx = px + d.w / 2, cy = py + d.h / 2; if (Math.abs(dr[0] + 0.5 - cx) > Math.abs(dr[1] + 0.5 - cy)) ax = [0, 1]; } catch (e) { /* egal */ } }   // Eingang unten/oben → Straße läuft waagrecht → entlang x
  const dirs = []; const add = v => { if (!dirs.some(q => q[0] === v[0] && q[1] === v[1])) dirs.push(v); };
  if (mfS.dir) add(mfS.dir); add(ax); add([-ax[0], -ax[1]]); add([ax[1], ax[0]]); add([-ax[1], -ax[0]]);
  for (let gap = 0; gap <= 2; gap++) for (const [ux, uy] of dirs) { const x = px + ux * (d.w + gap), y = py + uy * (d.h + gap); if (ok(x, y)) { ghost.x = x; ghost.y = y; snapT = 0.14; return true; } }
  let best = null, bd = 1e9; for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const m = Math.abs(dx) + Math.abs(dy); if (m && m < bd && ok(px + dx, py + dy)) { bd = m; best = [px + dx, py + dy]; } }
  if (best) { ghost.x = best[0]; ghost.y = best[1]; snapT = 0.14; return true; } return false; };   // nichts frei in der Nähe → Schatten bleibt (rot), bis man ihn verschiebt
let strStand = 0, strWarm = 0;   /* STRASSEN G2 */
function buildInst() {
  const prev = new Map(); for (const s of inst) if (s.ref) prev.set(s.ref, s.spr);   // TEMPO: alte Bilder (Ersatz, solange ein neues Modell noch fehlt)
  let mt = 0; const mo = (kind, v, ref) => {
    if ((mt > 8 || ARTW.ok) && prev.has(ref)) { MPROBE = true; let sp = null; try { sp = modelOf(kind, v, ref); } finally { MPROBE = false; } if (sp) return sp; if (!simCh.includes(ref)) simCh.push(ref); return prev.get(ref); }
    const a = performance.now(), sp = modelOf(kind, v, ref); mt += performance.now() - a; return sp; };
  inst = []; flBuild();
  for (const o of SIM.objs) inst.push(mkInst(mo(o.kind, o.v || 0, o), o.x, o.y, o, false));
  for (const s of flInst) inst.push(s);   // FLAECHE
  if (window.ORTSSCHILD) { const o = ORTSSCHILD.inst(); if (o && o.spr) inst.push(mkInst(o.spr, o.x, o.y, o, false)); }   // ORTSSCHILD: Tafel am Ortseingang (js/story.js + js/art-moment.js)
  if (window.FREIZIEL) for (const o of FREIZIEL.inst()) inst.push(mkInst(o.spr, o.x, o.y, o.ref, false));   /* 33-ZIEL: Wimpelkette, City-Fahne */
  if (window.VIERTEL && VIERTEL.insts) for (const o of VIERTEL.insts()) inst.push(mkInst(o.spr, o.x, o.y, o.ref, false));   // VIERTEL: kleines Viertel-Schild als Welt-Objekt (js/viertel.js + js/viertel-art.js)
  for (const b of SIM.S.b) inst.push(mkInst(mo(b.t, b.v || 0, b), b.x, b.y, b, true));
  if (window.STRASSENART) { const R = STRASSENART, add = q => { const sp = A.model(q.id, q.v, q.rot); if (sp) inst.push(mkInst(sp, q.x, q.y, { strasse: q.id, x: q.x, y: q.y }, false)); };   /* STRASSEN G2 */ // WEG
    for (const q of R.instanzen(window.VERKEHR)) add(q); strStand = window.VERKEHR ? VERKEHR.stand : 0;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = SIM.ter(x, y); if (t === R.TER.BRUECKE || t === R.TER.STEG) add(R.bruecke(SIM.ter, x, y)); }
    if (SIM.S.flags && SIM.S.flags.wegeFrei) for (const q of R.gatter()) if (SIM.ter(q.x, q.y) === 3) add(q);
    if (window.__ALTSCHILD) for (const b of SIM.S.b) if (b.ohneWeg || b.keinWeg) { const d = SIM.DB(b), dr = SIM.doorOf(b); const q = R.keinWeg(b, null, SIM.rotOf(b), Math.min(d.w, d.h) < 2); q.x = dr[0]; q.y = dr[1]; add(q); } }   // WEG: Schild „NO ROAD YET“ (G6)
  hmUpdate();   // TEMPO: Höhenkarte nur im geänderten Bereich neu (gleiches Ergebnis)
  LIGHTS = [];
  for (const s of inst) if (!(s.isB && s.ref.dark)) for (const l of s.spr.lights) LIGHTS.push({ X: s.tx * 16 + l.X, Y: s.ty * 16 + l.Y, Z: l.Z, r: l.r, c: l.c, kind: l.kind });
  for (const [, E] of spPlan) if (E.P.licht) LIGHTS.push(...spLichter(E.P));   // NA26: Masten + Feldlicht   /* SPORT: Flutlicht beleuchtet Feld und Spieler */
}
// TEMPO: Höhenkarte HM = Maximum aller Teile. Neu nur im Rechteck der hinzugekommenen/weggefallenen Teile (Vergleich über Bild + Lage); Maximum ist reihenfolgefrei → bitgleich
const HMID = new WeakMap(); let hmIdN = 0, hmPrev = null;
function hmKeyOf(s) { const sp = s.spr; let id = HMID.get(sp.hmap); if (!id) HMID.set(sp.hmap, id = ++hmIdN); return id + ',' + s.tx + ',' + s.ty; }
function hmStamp(s, R) { const sp = s.spr, ox = s.tx * 8 - 16, oy = s.ty * 8 - 16; if (R && (ox + sp.hw - 1 < R[0] || oy + sp.hh - 1 < R[1] || ox > R[2] || oy > R[3])) return;
  for (let cy = 0; cy < sp.hh; cy++) for (let cx = 0; cx < sp.hw; cx++) { const h = sp.hmap[cy * sp.hw + cx]; if (!h) continue; const X = s.tx * 8 + cx - 16, Y = s.ty * 8 + cy - 16; if (X < 0 || Y < 0 || X >= HMW || Y >= HMH) continue; if (R && (X < R[0] || Y < R[1] || X > R[2] || Y > R[3])) continue; const k = Y * HMW + X; if (h > HM[k]) HM[k] = h; } }
function hmUpdate() {
  const now = new Map(); for (const s of inst) { const k = hmKeyOf(s); const e = now.get(k); if (e) e.n++; else now.set(k, { n: 1, s }); }
  let R = null, ch = 0; const box = s => { const sp = s.spr, ox = s.tx * 8 - 16, oy = s.ty * 8 - 16, b = [Math.floor(ox), Math.floor(oy), Math.ceil(ox + sp.hw - 1), Math.ceil(oy + sp.hh - 1)]; R = R ? [Math.min(R[0], b[0]), Math.min(R[1], b[1]), Math.max(R[2], b[2]), Math.max(R[3], b[3])] : b; ch++; };
  if (hmPrev) { for (const [k, e] of now) { const o = hmPrev.get(k); if (!o || o.n !== e.n) box(e.s); } for (const [k, o] of hmPrev) if (!now.has(k)) box(o.s); }
  const full = !hmPrev || ch > 120; hmPrev = now;
  if (full) { HM.fill(0); for (const s of inst) hmStamp(s, null); return; }
  if (!R) return;
  R = [Math.max(0, R[0]), Math.max(0, R[1]), Math.min(HMW - 1, R[2]), Math.min(HMH - 1, R[3])]; if (R[2] < R[0] || R[3] < R[1]) return;
  for (let y = R[1]; y <= R[3]; y++) HM.fill(0, y * HMW + R[0], y * HMW + R[2] + 1);
  for (const s of inst) hmStamp(s, R);
}
const instBox = s => [s.bx, s.by, s.bx + s.spr.w, s.by + s.spr.h];

// ---------- Backen ----------
function shadow(px, py, pz, dx, dy, dz, maxd) {
  let vis = 1;
  for (let t = 1; t < maxd; t += 1.5) {
    const x = px + dx * t, y = py + dy * t, z = pz + dz * t; if (z > 62 || x < 0 || y < 0) break;
    const cx = (x * 0.5) | 0, cy = (y * 0.5) | 0; if (cx >= HMW || cy >= HMH) break;
    const h = HM[cy * HMW + cx] - z; if (h > 0.3) { vis = Math.min(vis, 1 - Math.min(1, h * 0.45)); if (vis <= 0) return 0; }
  }
  return vis;
}
const terrF = (x, y) => SIM.ter(x, y);
const DL = new Uint8Array(MW * MH); let dlKey = '';
function deepLock() {   // Felder, die samt 2 Feldern Umkreis gesperrt sind (dichter Nebel)
  const k = SIM.S.ring + ',' + ((SIM.S.gebiete || []).join('|')); if (k === dlKey) return; dlKey = k;
  const L = new Uint8Array(MW * MH); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) L[y * MW + x] = SIM.unlocked(x, y) ? 0 : 1;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let d = 1; for (let j = -2; j <= 2 && d; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < MW && Y < MH && !L[Y * MW + X]) { d = 0; break; } } DL[y * MW + x] = d; }
}
const WB0 = { key: '', r: null, g: null, b: null, wl: null, wn: 0, hit: 0, full: 0, x0: 0, y0: 0, x1: -1, y1: -1 };   /* 32-FPS: Grundbild der statischen Welt (letztes ruhiges Bild) + sein Ausschnitt */
let bakeVer = 0; const WS = { sig: '', ver: 1, r: null }, FC = { k: '', n: 0 };   // WS: fertig beleuchtete Welt (Weltkoordinaten), gültig je Bildpunkt über Versionsnummer
// 28-WINTER: wo Schnee liegen bleibt – einmal beim Backen (nicht je Bild). Wiese/Erde zuerst, flache Dächer und Kronen-Oberseiten je nach Neigung,
// Straßen/Pflaster werden geräumt (nur grauer Rand-Matsch bei dicker Decke), Wasser, Fenster, Lampen und Sportplätze (eigener Schnee) nie.
function snowMask(x0, y0, x1, y1) {
  for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) {
    const i = by * W + bx, k = KIND[i]; if (!k || k === 3 || WETB[i] > 200) { SNW[i] = 0; continue; }
    const j = i * 3; if (EMI[j] | EMI[j + 1] | EMI[j + 2]) { SNW[i] = 0; continue; }
    const nz = NRM[j + 2] * (1 / 127); if (nz < 0.42) { SNW[i] = 0; continue; }
    if (NEU && k === 2 && UMR[i]) { SNW[i] = 0; continue; }   /* 57-RUHE: Umriss bleibt auch im Schnee sichtbar */
    const fine = NEU ? 0 : ((Math.imul(bx >> 1, 73856093) ^ Math.imul(by, 19349663)) >>> 0) % 1000 * 0.001, n = NEU ? vnoise(bx * 0.055, by * 0.1, 2801) : vnoise(bx * 0.055, by * 0.1, 2801) * 0.72 + fine * 0.28;   /* 57-RUHE: Schneedecke ohne Einzelpunkte */
    let th;
    if (k === 1) { const sx = bx - OX, sy = by - OY, tx = Math.floor((sy + sx / 2) / 16), ty = Math.floor((sy - sx / 2) / 16);
      if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) { const z = FLB[ty * MW + tx]; if (z && z.k === 'sport') { SNW[i] = 0; continue; } }
      const t = SIM.ter(tx, ty); th = t === TER.STREET || t === TER.CROSS || t === TER.COBBLE || t === TER.BRUECKE ? 222 + n * 32 : Math.min(205, t === TER.STEG ? 120 + n * 80 : (t === TER.DIRT ? 24 : 4) + n * 150 + (1 - nz) * 120);
      if (t !== TER.COBBLE && th > 211 && window.WINTERD) { const sx2 = sy + sx / 2, sy2 = sy - sx / 2, w = WINTERD.th(tx, ty, sx2 - tx * 16, sy2 - ty * 16, n); if (w != null) th = w; } }   /* 32-WINTER: Straße ungeräumt (Decke + Reifenspuren) bzw. geräumt (Schneewall am Rand) – js/winter-dienst.js */
    else { th = 10 + (1 - nz) * 190 + n * 95;
      if (nz > 0.9 && window.WINTERD) { const z = DEP[i] * 0.5 - (by - OY); if (z > 0 && z < 2.2) { const sx = bx - OX, sy = by - OY + z, X = sy + sx / 2, Y = sy - sx / 2, tx = Math.floor(X / 16), ty = Math.floor(Y / 16);   /* 48-FEHLER: Fahrbahn der Brücke wie die Straße davor (geräumt / Reifenspuren) */
        if (tx >= 0 && ty >= 0 && tx < MW && ty < MH && SIM.ter(tx, ty) === TER.BRUECKE) { const w = WINTERD.th(tx, ty, X - tx * 16, Y - ty * 16, n); if (w != null) { SNW[i] = Math.max(1, Math.min(254, w | 0)); continue; } } } } }
    SNW[i] = th >= 211 && k !== 1 ? 0 : Math.max(1, Math.min(254, th | 0));
  }
}
/* 32-WINTER: Schnee-Maske einzelner Straßenfelder neu (Schneepflug war da / neuer Schneefall) – nur SNW + Licht-Zwischenspeicher dieser Bildpunkte, kein Neu-Backen */
window.WD_REMASK = cells => { let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9; for (const [tx, ty] of cells) { const b = tileBox(tx, ty, tx, ty), x0 = Math.max(1, b[0] - 1), y0 = Math.max(1, b[1] - 1), x1 = Math.min(W - 2, b[2] + 1), y1 = Math.min(H - 2, b[3] + 1); if (x1 < x0 || y1 < y0) continue;
  snowMask(x0, y0, x1, y1); if (WS.v) for (let y = y0; y <= y1; y++) WS.v.fill(0, y * W + x0, y * W + x1 + 1); u0 = Math.min(u0, x0); v0 = Math.min(v0, y0); u1 = Math.max(u1, x1); v1 = Math.max(v1, y1); if (window.NAH && NAH.dirty && cells.length <= 8) NAH.dirty(x0, y0, x1, y1, false); }
  if (u1 < u0) return; if (WB0.key && !(u1 < WB0.x0 || u0 > WB0.x1 || v1 < WB0.y0 || v0 > WB0.y1)) WB0.key = ''; if (window.NAH && NAH.dirty && cells.length > 8 && (u1 - u0) * (v1 - v0) < 400000) NAH.dirty(u0, v0, u1, v1, false); };
function bakeRegion(x0, y0, x1, y1, ground, sr, gyTop) { bakeVer++; miNeu(x0, y0, x1, y1);
  x0 = Math.max(1, Math.floor(x0)); y0 = Math.max(1, Math.floor(y0)); x1 = Math.min(W - 2, Math.ceil(x1)); y1 = Math.min(H - 2, Math.ceil(y1));
  if (x1 < x0 || y1 < y0) return;
  if (window.NAH) NAH.dirty(x0, y0, x1, y1, ground);   // NAH: feine Ansicht dort neu aufbauen
  if (window.GRAFIK36 && G36.nebelDirty) G36.nebelDirty(x0, y0, x1, y1);   /* 36-GRAFIK */
  if (WS.v) for (let y = y0; y <= y1; y++) WS.v.fill(0, y * W + x0, y * W + x1 + 1);
  if (WB0.key && !(x1 < WB0.x0 || x0 > WB0.x1 || y1 < WB0.y0 || y0 > WB0.y1)) WB0.key = '';   /* 32-FPS: Backen im Bildausschnitt → Grundbild ungültig */
  let _b = performance.now(); const BT = k => { const n = performance.now(); BPROF[k] = Math.round(n - _b); _b = n; };
  // 1) Boden (neu berechnen oder aus dem Zwischenspeicher)
  deepLock();
  if (ground) {
    // Boden mit 1 px Rand rechnen, damit die Neigung (Nachbarn) an Kachelgrenzen stimmt; tief im Nebel nur jeden 2. Punkt (Rest kopiert – unter dichtem Nebel unsichtbar, beim Freischalten neu)
    const gx0 = Math.max(1, x0 - 1), gy0 = Math.max(1, y0 - 2) /* 44-WEGE: die Uferkante schaut 2 Zeilen nach oben – mit 1 Zeile Rand blieben dunkle Striche quer übers Wasser an den Kachelgrenzen */, gx1 = Math.min(W - 2, x1 + 1), gy1 = Math.min(H - 2, y1 + 1);
    for (let by = gy0; by <= gy1; by++) for (let bx = gx0; bx <= gx1; bx++) {
      const i = by * W + bx, sx = bx - OX, sy = by - OY, X = sy + sx / 2, Y = sy - sx / 2, j = i * 3;
      if (X < 0 || Y < 0 || X >= MW * 16 || Y >= MH * 16) { GKIND[i] = 0; GH[i] = 0; continue; }
      if ((bx & 1 || by & 1) && bx > gx0 && by > (gyTop != null ? gyTop : gy0) && DL[Math.floor(Y / 16) * MW + Math.floor(X / 16)]) { const s2 = (by & ~1) * W + (bx & ~1), j2 = s2 * 3; if (GKIND[s2]) { GALB[j] = GALB[j2]; GALB[j + 1] = GALB[j2 + 1]; GALB[j + 2] = GALB[j2 + 2]; GH[i] = GH[s2]; GSPC[i] = GSPC[s2]; GSHN[i] = GSHN[s2]; GWET[i] = GWET[s2]; GKIND[i] = GKIND[s2]; continue; } }
      const g = gAt(X, Y, sx, sy);   // FLAECHE: Flächen-Boden
      GALB[j] = enc(g.c[0]); GALB[j + 1] = enc(g.c[1]); GALB[j + 2] = enc(g.c[2]);
      GH[i] = g.h; GSPC[i] = Math.min(255, g.sp * 255); GSHN[i] = Math.min(255, g.sh); GWET[i] = Math.min(255, g.wet * 255); GKIND[i] = g.kind;
    }
    for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) {
      const i = by * W + bx, j = i * 3; if (!GKIND[i]) continue;
      if (GKIND[i] === 3) { GNRM[j] = 0; GNRM[j + 1] = 0; GNRM[j + 2] = 127; if (GH[i - W] > -1.5 || GH[i - 2 * W] > -1.5) { const up = GH[i - W] > -1.5; GALB[j] = up ? 66 : 50; GALB[j + 1] = up ? 56 : 46; GALB[j + 2] = up ? 42 : 38; GWET[i] = 90; GSPC[i] = 60; GSHN[i] = 20; GNRM[j + 1] = 100; GNRM[j + 2] = 78; } continue; }
      const g0 = GH[i], gl = Math.max(GH[i - 1], g0 - 1), gr = Math.max(GH[i + 1], g0 - 1), gu = Math.max(GH[i - W], g0 - 1), gd = Math.max(GH[i + W], g0 - 1);
      const a = (gr - gl) * 0.5, b = (gd - gu) * 0.5, hX = a + b / 2, hY = b / 2 - a, l = Math.hypot(hX, hY, 1);
      GNRM[j] = (-hX / l * 127) | 0; GNRM[j + 1] = (-hY / l * 127) | 0; GNRM[j + 2] = (1 / l * 127) | 0;
    }
  }
  for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) {
    const i = by * W + bx, j = i * 3, k = GKIND[i];
    EMI[j] = EMI[j + 1] = EMI[j + 2] = 0; KIND[i] = k;
    if (!k) { DEP[i] = -1e9; continue; }
    DEP[i] = 2 * (by - OY);
    ALB[j] = GALB[j]; ALB[j + 1] = GALB[j + 1]; ALB[j + 2] = GALB[j + 2]; NRM[j] = GNRM[j]; NRM[j + 1] = GNRM[j + 1]; NRM[j + 2] = GNRM[j + 2];
    SPC[i] = GSPC[i]; SHN[i] = GSHN[i]; WETB[i] = GWET[i];
  }
  BT('ground');
  // 2) Gebäude und Natur stempeln
  for (const s of inst) {
    if (s.isB && BORN.has(s.ref)) continue;   // BAUMOMENT: Haus wird erst nach dem Bau-Moment gebacken
    const sp = s.spr, ix0 = Math.max(x0, s.bx), iy0 = Math.max(y0, s.by), ix1 = Math.min(x1, s.bx + sp.w - 1), iy1 = Math.min(y1, s.by + sp.h - 1);
    if (ix1 < ix0 || iy1 < iy0) continue; const um = sp.um;
    for (let y = iy0; y <= iy1; y++) for (let x = ix0; x <= ix1; x++) {
      const k = (y - s.by) * sp.w + (x - s.bx), d = sp.dep[k]; if (d < -1e8) continue;
      const D = d + s.base, i = y * W + x; if (D < DEP[i] - 0.6) continue;
      const j = i * 3, k3 = k * 3;
      ALB[j] = enc(sp.alb[k3]); ALB[j + 1] = enc(sp.alb[k3 + 1]); ALB[j + 2] = enc(sp.alb[k3 + 2]);
      NRM[j] = sp.nrm[k3] * 127; NRM[j + 1] = sp.nrm[k3 + 1] * 127; NRM[j + 2] = sp.nrm[k3 + 2] * 127;
      EMI[j] = Math.min(255, sp.emi[k3] * ESC); EMI[j + 1] = Math.min(255, sp.emi[k3 + 1] * ESC); EMI[j + 2] = Math.min(255, sp.emi[k3 + 2] * ESC);
      SPC[i] = Math.min(255, sp.sp[k] * 255); SHN[i] = Math.min(255, sp.sh[k]); WETB[i] = sp.wet[k] * 255; KIND[i] = 2; DEP[i] = D; if (NEU) UMR[i] = um ? um[k] : 0;
    }
  }
  BT('stamp');
  snowMask(x0, y0, x1, y1); BT('snow');   // 28-WINTER
  // 3) Sonne (mit Schatten) und Himmelslicht (mit Verdeckung)
  const g36 = !!window.GRAFIK36;   /* 36-GRAFIK */
  const sx0 = sr ? Math.max(x0, sr[0]) : x0, sy0 = sr ? Math.max(y0, sr[1]) : y0, sx1 = sr ? Math.min(x1, sr[2]) : x1, sy1 = sr ? Math.min(y1, sr[3]) : y1;
  if (SF) SCHATTEN57.stempeln(SF, W, inst, OX, OY, sx0, sy0, sx1, sy1);   /* 57-SCHATTEN */
  for (let by = sy0; by <= sy1; by++) for (let bx = sx0; bx <= sx1; bx++) {
    const i = by * W + bx, k = KIND[i]; if (!k) { SUNB[i] = 0; SKY[i] = 0; continue; }
    const sx = bx - OX, sy = by - OY; let X, Y, Z;
    if (k !== 2) { X = sy + sx / 2; Y = sy - sx / 2; Z = 0; } else { const s = (DEP[i] + sy) / 1.5; Z = DEP[i] - s; X = (s + sx) / 2; Y = (s - sx) / 2; }
    const j = i * 3, nx = NRM[j] / 127, ny = NRM[j + 1] / 127, nz = NRM[j + 2] / 127;
    const nl = nx * SUN[0] + ny * SUN[1] + nz * SUN[2];
    { const tX = Math.floor(X / 16), tY = Math.floor(Y / 16); if (tX >= 0 && tY >= 0 && tX < MW && tY < MH && DL[tY * MW + tX]) { SUNB[i] = nl > 0 ? Math.min(255, nl * (SF ? 255 : 235)) : 0; if (SF) SF[i] = 0; SKY[i] = Math.min(255, (0.5 + 0.4 * nz) * 255); continue; } }   // tief im Nebel: ohne Schatten/Verdeckung (spart Ladezeit; wird beim Freischalten neu gebacken)
    const eben = SF !== null && (k !== 2 || (Z < 1.3 && nz > 0.9));   /* 57-SCHATTEN: ebener Boden (auch Hof und Vorplatz) nimmt die gezeichnete Form, Wände und Dächer den Strahl */
    const vs = nl <= 0 ? 0 : eben ? (SF[i] & 32 ? 0 : 1) : (g36 && G36.teile.licht ? G36.schatten(shadow, X + nx * 1.6, Y + ny * 1.6, Z + nz * 1.6 + 0.3, SUN, 130) /* 36-GRAFIK */ : shadow(X + nx * 1.6, Y + ny * 1.6, Z + nz * 1.6 + 0.3, SUN[0], SUN[1], SUN[2], 130)) ; SUNB[i] = nl > 0 ? Math.min(255, nl * 255 * (NEU ? (vs > 0.5 ? 1 : 0) : vs)) : 0;   /* 57-RUHE: Schlagschatten mit klarer Kante (Sonne an oder aus) */
    let sky = 0.55 + 0.45 * nz;
    if (Z < 4) {
      let occ = 0;
      for (let a = 0; a < 8; a++) { const dx = Math.cos(a * 0.785 + 0.3), dy = Math.sin(a * 0.785 + 0.3); for (let r = 3; r <= 15; r += 6) { const cx = Math.floor((X + dx * r) * 0.5), cy = Math.floor((Y + dy * r) * 0.5); if (cx < 0 || cy < 0 || cx >= HMW || cy >= HMH) continue; const h = HM[cy * HMW + cx] - Z; if (h > 0) occ += Math.min(1, h / r) / 8 / 1.7; } }
      sky *= 1 - Math.min(0.7, occ);
    }
    if (k === 2 && Z < 7) sky *= 0.72 + 0.28 * Z / 7;
    if (g36 && k === 1 && G36.teile.licht) sky *= G36.fuss(HM, HMW, HMH, X, Y);   /* 36-GRAFIK: enger Schatten am Hausfuß */
    SKY[i] = Math.min(255, sky * 255);
  }
  BT('sun');
  // 4) Lampen, Fenster, Feuer
  for (let i = y0; i <= y1; i++) { const a = (i * W + x0) * 3; LD.fill(0, a, a + (x1 - x0 + 1) * 3); LS.fill(0, a, a + (x1 - x0 + 1) * 3); }
  for (const L of LIGHTS) bakeLight(L, x0, y0, x1, y1);
  if (window.GRAFIK36) { if (G36.kann.bahnen) glanzSpalten(x0, y0, x1, y1); else if (!SPG) SPG = new Uint8Array(N); }   /* 36-GRAFIK Glanz: Lichtbahnen aus (wirkten wie lose Farbflecken); nasser Himmelsglanz, Pfützen und Modell-Glanz bleiben */
  BT('lights'); BPROF.px = (x1 - x0 + 1) * (y1 - y0 + 1);
}
const BPROF = {};
let SPG = null;   /* 36-GRAFIK Glanz: Lichtbahnen auf nassem, hartem Boden – 1 Byte je Welt-Punkt (4 Bit Stärke weich, 4 Bit Farb-Nummer), nur mit Teil glanz */
/* Drei Quellen je Spalte, von oben nach unten (nur beim Backen):
   1) Lampen- und Fensterlicht, das schon auf dem Boden liegt (LD): mitlaufendes Maximum, klingt über rund 15 Punkte aus – jeder Glanz hängt sichtbar an seiner Quelle.
   2) Direktes Spiegelbild warmer Fenster, nur nahe am Fuß der Quelle (höchstens 24 Punkte = 1,5 Felder), schwach, nach unten breiter.
   3) Neon (alles Leuchtende, das nicht warm-orange ist): eigenes, kräftiges Spiegelfeld in der Farbe der Quelle, läuft über rund 30 Punkte aus. */
function glanzSpalten(x0, y0, x1, y1) { if (!SPG) SPG = new Uint8Array(N); const ya = Math.max(1, y0 - 64), S = SPG, fa = G36.bahnF, br = G36.bahnB, LQ = 0;   /* 1) gestrecktes Lampenlicht: nach zwei Versuchen gestrichen (Stärke 0) – es stand als loser Farbfleck auf der Straße */
  for (let y = y0; y <= y1; y++) S.fill(0, y * W + x0, y * W + x1 + 1);
  for (let x = Math.max(1, x0 - 1), xe = Math.min(W - 2, x1 + 1); x <= xe; x++) { let lr = 0, lg = 0, lb = 0, er = 0, eg = 0, eb = 0, d = 99, nr = 0, ng = 0, nb = 0, dn = 99;
    for (let y = ya, i = ya * W + x; y <= y1; y++, i += W) { const k = KIND[i], j = i * 3;
      if (k === 2) { const e0 = EMI[j], e1 = EMI[j + 1], e2 = EMI[j + 2], es = e0 + e1 + e2;
        if (es > 24) { if (e0 >= e1 && e1 >= e2 && e1 < e0 * 0.72 && e1 > e0 * 0.22) { if (d > 0 || es > er + eg + eb) { er = e0; eg = e1; eb = e2; } d = 0; } else if (es > 90) { if (dn > 0 || es > nr + ng + nb) { nr = e0; ng = e1; nb = e2; } dn = 0; } }
        else { er *= 0.93; eg *= 0.93; eb *= 0.93; nr *= 0.97; ng *= 0.97; nb *= 0.97; } lr *= 0.8; lg *= 0.8; lb *= 0.8; continue; }
      if (!k) { lr = lg = lb = er = eg = eb = nr = ng = nb = 0; d = dn = 99; continue; }
      const a0 = LD[j], a1 = LD[j + 1], a2 = LD[j + 2]; if (a0 + a1 + a2 >= lr + lg + lb) { lr = a0; lg = a1; lb = a2; } else { lr *= 0.9; lg *= 0.9; lb *= 0.9; }
      d++; dn++; if (y < y0 || k !== 1 || SPC[i] < 16) continue;
      const lm = lr > lg ? (lr > lb ? lr : lb) : lg > lb ? lg : lb; let vl = lm * LQ; if (vl > 1) vl = 1;
      let ve = 0; if (d <= 24) { const em = er > eg ? (er > eb ? er : eb) : eg > eb ? eg : eb; ve = Math.pow(em > 80 ? 1 : em * (1 / 80), 0.7) * (1 - d * (1 / 26)) * 0.4; }   /* schwach: nur Stufen 20 und 45 % */
      let vn = 0; if (dn <= 30) { const em = nr > ng ? (nr > nb ? nr : nb) : ng > nb ? ng : nb; vn = Math.pow(em > 60 ? 1 : em * (1 / 60), 0.6) * (1 - dn * (1 / 32)); }
      const b = br(x, y); let v, f, breit = 0;
      if (vn > 0.12 && vn * 1.5 >= vl && vn >= ve) { v = (vn * (0.45 + 0.55 * b) * 15 + 0.5) | 0; f = fa(nr, ng, nb, 1); breit = dn > 5 ? 1 : 0; }
      else if (ve > vl) { v = (ve * b * 15 + 0.5) | 0; f = fa(er, eg, eb, 0); breit = d > 7 ? 1 : 0; }
      else { v = (vl * b * 15 + 0.5) | 0; f = fa(lr, lg, lb, 0); }
      if (v < 2) continue; if (v > 15) v = 15; f <<= 4;
      if (x >= x0 && x <= x1 && v > (S[i] & 15)) S[i] = v | f;
      if (breit) { const v2 = (v * 0.6) | 0; if (v2 >= 2) { if (x - 1 >= x0 && KIND[i - 1] === 1 && SPC[i - 1] >= 16 && v2 > (S[i - 1] & 15)) S[i - 1] = v2 | f; if (x + 1 <= x1 && KIND[i + 1] === 1 && SPC[i + 1] >= 16 && v2 > (S[i + 1] & 15)) S[i + 1] = v2 | f; } } } } }
const VX = 1 / Math.sqrt(3);
function bakeLight(L, rx0, ry0, rx1, ry1) { bakeVer++; miNeu(rx0, ry0, rx1, ry1);
  const r = L.r, lsx = OX + L.X - L.Y, gy = OY + (L.X + L.Y) / 2, lsy = gy - L.Z;
  const x0 = Math.max(rx0, Math.floor(lsx - r * 1.45)), x1 = Math.min(rx1, Math.ceil(lsx + r * 1.45));
  const y0 = Math.max(ry0, Math.floor(gy - r * 0.75 - 64)), y1 = Math.min(ry1, Math.ceil(gy + r * 0.75 + L.Z + 24));
  const c = L.c, ry = gy + L.Z, g36L = !!(window.GRAFIK36 && G36.teile.licht);
  for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) {
    const i = by * W + bx, k = KIND[i]; if (!k) continue;
    const sx = bx - OX, sy = by - OY; let X, Y, Z;
    if (k !== 2) { X = sy + sx / 2; Y = sy - sx / 2; Z = 0; } else { const s = (DEP[i] + sy) / 1.5; Z = DEP[i] - s; X = (s + sx) / 2; Y = (s - sx) / 2; }
    const j = i * 3; let addS = 0;
    // Spiegelbild in Pfützen und Wasser
    const wet = WETB[i]; if (wet > 60 && k !== 2) { const g = Math.exp(-((bx - lsx) ** 2) / 6 - ((by - ry) ** 2) / (30 + L.Z * 1.5)); addS = wet / 255 * g * 0.75; }
    const dx = L.X - X, dy = L.Y - Y, dz = L.Z - Z, dist = Math.sqrt(dx * dx + dy * dy + dz * dz);   // TEMPO: sqrt statt hypot
    let dd = 0, ss = 0;
    if (dist < r && dist > 0.01) {
      const nx = NRM[j] / 127, ny = NRM[j + 1] / 127, nz = NRM[j + 2] / 127, ux = dx / dist, uy = dy / dist, uz = dz / dist;
      const nl = nx * ux + ny * uy + nz * uz;
      if (nl > 0) {
        const att = (1 - dist / r) ** 2 / (1 + dist * dist / (r * r * 0.1));
        const vis = shadow(X + nx * 1.2, Y + ny * 1.2, Z + nz * 1.2 + 0.3, ux, uy, uz, dist - 4);
        if (vis > 0) {
          dd = nl * att * vis; if (g36L) dd *= k === 2 ? 1.1 : 1.4;   /* 36-GRAFIK */   /* 36-GRAFIK */
          const hx = ux + VX, hy = uy + VX, hz = uz + VX, hl = Math.sqrt(hx * hx + hy * hy + hz * hz), sp = SPC[i] / 255;
          if (sp > 0.02) ss = Math.min(k === 2 ? 3 : 0.5, Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), SHN[i] || 1) * sp * att * vis * 1.3);
        }
      }
    }
    if (g36L && k !== 2) { const h2 = dx * dx + dy * dy; if (h2 < 500) dd += G36.kreis(L, h2); }   /* 36-GRAFIK: Lichtkreis unter Laternen, weiche Form vor Fenstern (ohne Schattenprüfung – der Lampenkopf selbst würde ihn sonst verdecken) */
    if (dd > 0) { LD[j] = Math.min(65535, LD[j] + c[0] * dd * LSC); LD[j + 1] = Math.min(65535, LD[j + 1] + c[1] * dd * LSC); LD[j + 2] = Math.min(65535, LD[j + 2] + c[2] * dd * LSC); }
    ss += addS; if (ss > 0) { LS[j] = Math.min(65535, LS[j] + c[0] * ss * LSC); LS[j + 1] = Math.min(65535, LS[j + 1] + c[1] * ss * LSC); LS[j + 2] = Math.min(65535, LS[j + 2] + c[2] * ss * LSC); }
  }
}
// Nebel-Karten (Auflösung 4 px): Lampenschein im Nebel, gesperrtes Land, Nebelmaschinen
// TEMPO: B = Teilrechteck [x0, y0, x1, y1] (4-px-Zellen) – nur dort neu, gleiche Rechnung und Reihenfolge je Zelle (bitgleich). Ohne B: alles.
let FLL = null; const FLQ = [];
// eine Zeile y eines Rechtecks neu: Zelle für Zelle dieselbe Rechnung und Lampen-Reihenfolge wie bakeFogLights
function fogRow(f, y) { const x0 = f.b[0], x1 = f.b[2] + 1; FLM.fill(0, (y * FW4 + x0) * 3, (y * FW4 + x1) * 3);
  for (const L of f.Ls) { const lsx = (OX + L.X - L.Y) / 4, lsy = (OY + (L.X + L.Y) / 2 - L.Z) / 4, R = L.r * 1.3 / 4; if (y < Math.floor(lsy - R * 1.2) || !(y < lsy + R * 1.2)) continue;
    for (let x = Math.max(x0, Math.floor(lsx - R * 1.2)); x < Math.min(x1, lsx + R * 1.2); x++) {
      const ex = x - lsx, ey = (y - lsy) * 1.15, dd = Math.sqrt(ex * ex + ey * ey) / R; if (dd > 1.2) continue;
      const v = Math.max(0, 1 - dd) ** 2.2 + 0.12 / (1 + dd * dd * 14), k = (y * FW4 + x) * 3;
      FLM[k] += L.c[0] * v; FLM[k + 1] += L.c[1] * v; FLM[k + 2] += L.c[2] * v; } } }
const flKeyL = L => L.X + ',' + L.Y + ',' + L.Z + ',' + L.r + ',' + L.c[0] + ',' + L.c[1] + ',' + L.c[2];
function fogLightsSync() {   // TEMPO: nur dort neu, wo Lampen dazukamen/wegfielen (statt der ganzen Karte bei jedem Fensterlicht)
  if (!FLL) { bakeFogLights(); return; }
  const now = new Map(); for (const L of LIGHTS) { const k = flKeyL(L); const e = now.get(k); if (e) e.n++; else now.set(k, { n: 1, L }); }
  const BX = []; const add = L => { const lsx = (OX + L.X - L.Y) / 4, lsy = (OY + (L.X + L.Y) / 2 - L.Z) / 4, R = L.r * 1.3 / 4; let b = [Math.floor(lsx - R * 1.2) - 1, Math.floor(lsy - R * 1.2) - 1, Math.ceil(lsx + R * 1.2) + 1, Math.ceil(lsy + R * 1.2) + 1];
    const ar = q => (q[2] - q[0] + 1) * (q[3] - q[1] + 1);
    for (let i = BX.length - 1; i >= 0; i--) { const a = BX[i], u = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; if (ar(u) <= (ar(a) + ar(b)) * 1.15) { b = u; BX.splice(i, 1); i = BX.length; } }   // nur zusammenlegen, wenn es kaum größer wird
    BX.push(b); };
  for (const [k, e] of now) { const o = FLL.get(k); if (!o || o.n !== e.n) add(e.L); } for (const [k, o] of FLL) if (!now.has(k)) add(o.L);
  FLL = now; for (const b of BX) FLQ.push({ b: [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(FW4 - 1, b[2]), Math.min(FH4 - 1, b[3])], y: Math.max(0, b[1]) });   // verteilt in flushQueue (Zeile für Zeile, bitgleich)
}
function bakeFogLights(B) {
  if (!B) { FLM.fill(0); FLQ.length = 0; FLL = new Map(); for (const L of LIGHTS) { const k = flKeyL(L); const e = FLL.get(k); if (e) e.n++; else FLL.set(k, { n: 1, L }); } }
  else { B = [Math.max(0, B[0]), Math.max(0, B[1]), Math.min(FW4 - 1, B[2]), Math.min(FH4 - 1, B[3])]; if (B[2] < B[0] || B[3] < B[1]) return; for (let y = B[1]; y <= B[3]; y++) FLM.fill(0, (y * FW4 + B[0]) * 3, (y * FW4 + B[2] + 1) * 3); }
  const bx0 = B ? B[0] : 0, by0 = B ? B[1] : 0, bx1 = B ? B[2] + 1 : FW4, by1 = B ? B[3] + 1 : FH4;
  for (const L of LIGHTS) {
    const lsx = (OX + L.X - L.Y) / 4, lsy = (OY + (L.X + L.Y) / 2 - L.Z) / 4, R = L.r * 1.3 / 4;
    for (let y = Math.max(by0, Math.floor(lsy - R * 1.2)); y < Math.min(by1, lsy + R * 1.2); y++) for (let x = Math.max(bx0, Math.floor(lsx - R * 1.2)); x < Math.min(bx1, lsx + R * 1.2); x++) {
      const ex = x - lsx, ey = (y - lsy) * 1.15, dd = Math.sqrt(ex * ex + ey * ey) / R; if (dd > 1.2) continue;
      const v = Math.max(0, 1 - dd) ** 2.2 + 0.12 / (1 + dd * dd * 14), k = (y * FW4 + x) * 3;
      FLM[k] += L.c[0] * v; FLM[k + 1] += L.c[1] * v; FLM[k + 2] += L.c[2] * v;
    }
  }
}
function bakeLock() { if (window.GRAFIK36 && G36.teile.rand) WS.sig = '';   /* 36-GRAFIK */
  const S = SIM.S, lk = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? 1 : SIM.unlocked(x, y) ? 0 : 1;
  for (let y = 0; y < FH4; y++) for (let x = 0; x < FW4; x++) {
    const sx = x * 4 + 2 - OX, sy = y * 4 + 2 - OY, X = sy + sx / 2, Y = sy - sx / 2;
    const u = X / 16 - 0.5, v = Y / 16 - 0.5, i0 = Math.floor(u), j0 = Math.floor(v), fu = u - i0, fv = v - j0, s = t => t * t * (3 - 2 * t);
    const a = lk(i0, j0) + (lk(i0 + 1, j0) - lk(i0, j0)) * s(fu), b = lk(i0, j0 + 1) + (lk(i0 + 1, j0 + 1) - lk(i0, j0 + 1)) * s(fu);
    LKM[y * FW4 + x] = a + (b - a) * s(fv);
  }
  lockSoft();
}
// NEBELRAND: Nebelrand weich über ~1,5 Felder (2× Kastenfilter, einmal je Gebietsänderung – nicht pro Bild); Rand leicht ins gesperrte Land verschoben, damit eigenes Land frei bleibt
let LKT = null;
function lockSoft() {
  if (!LKT || LKT.length !== LKM.length) LKT = new Float32Array(LKM.length);
  const blur = (src, dst, r, dx, dy, n, m) => {   // n Linien zu je m Werten, Schritt dx in der Linie, dy zwischen Linien; Rand = gesperrt (1)
    const w = 2 * r + 1;
    for (let l = 0; l < n; l++) { const b0 = l * dy; let acc = 0; for (let k = -r; k <= r; k++) acc += k < 0 || k >= m ? 1 : src[b0 + k * dx];
      for (let k = 0; k < m; k++) { dst[b0 + k * dx] = acc / w; const a = k - r, b = k + r + 1; acc += (b >= m ? 1 : src[b0 + b * dx]) - (a < 0 ? 1 : src[b0 + a * dx]); } }
  };
  for (let p = 0; p < 2; p++) { blur(LKM, LKT, 5, 1, FW4, FH4, FW4); blur(LKT, LKM, 3, FW4, 1, FW4, FH4); }
  for (let i = 0; i < LKM.length; i++) { const v = (LKM[i] - 0.18) / 0.82; LKM[i] = v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v); }
}
let fmKey = null;
function bakeFogMachines() {
  { let k = ''; for (const b of SIM.S.b) if (b.t === 'fog') k += b.x + ',' + b.y + ';'; if (k === fmKey) return; fmKey = k; }   // TEMPO: gleiche Maschinen → gleiche Karte
  FMM.fill(0);
  for (const b of SIM.S.b) if (b.t === 'fog') {
    const cx = b.x * 16 + 16, cy = b.y * 16 + 16;
    for (let y = 0; y < FH4; y++) for (let x = 0; x < FW4; x++) { const sx = x * 4 + 2 - OX, sy = y * 4 + 2 - OY, X = sy + sx / 2, Y = sy - sx / 2, d = Math.hypot(X - cx, Y - cy) / 64; if (d < 1) FMM[y * FW4 + x] = Math.min(1.2, FMM[y * FW4 + x] + (1 - d) ** 1.5); }
  }
}
let dirty = null, dirtyG = false, dirtyS = null;
const uni = (a, b) => !a ? b.slice() : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
function markDirty(x0, y0, x1, y1, ground, sunR) { dirty = uni(dirty, [x0, y0, x1, y1]); if (ground) dirtyG = true; dirtyS = uni(dirtyS, sunR || [x0, y0, x1, y1]); }
// Änderungen aus der Simulation (Tageswechsel: Fensterlicht, Umzüge, Gärten …) werden gesammelt und in kleinen Kacheln über mehrere Bilder nachgebacken – kein Hänger um Mitternacht.
// Änderungen durch den Spieler (Bauen, Abreißen) backen sofort wie bisher.
let inSim = false; const simCh = [], bakeQ = new Map(); const BQW = 48, BQH = 24, BQ_MS = 4;
function queueBake(x0, y0, x1, y1, sr, gr) {
  x0 = Math.max(1, Math.floor(x0)); y0 = Math.max(1, Math.floor(y0)); x1 = Math.min(W - 2, Math.ceil(x1)); y1 = Math.min(H - 2, Math.ceil(y1)); if (x1 < x0 || y1 < y0) return;
  for (let ty = Math.floor(y0 / BQH); ty <= Math.floor(y1 / BQH); ty++) for (let tx = Math.floor(x0 / BQW); tx <= Math.floor(x1 / BQW); tx++) {
    const r = [Math.max(x0, tx * BQW), Math.max(y0, ty * BQH), Math.min(x1, tx * BQW + BQW - 1), Math.min(y1, ty * BQH + BQH - 1)], k = tx + ',' + ty, q = bakeQ.get(k);
    if (q) { q.r = uni(q.r, r); q.s = uni(q.s, sr); if (gr) q.g = 1; q.gt = null; } else bakeQ.set(k, { r, s: sr.slice(), tx, ty, g: gr ? 1 : 0 });
  }
}
function simChanges() {
  if (!simCh.length) return; const objs = [...new Set(simCh)];
  { let wait = false;   // TEMPO: fehlende Modelle im Bau-Thread bestellen; bis alle da sind, bleibt das alte Bild
    if (ARTW.ok) for (const o of objs) { MISS = null; MPROBE = true; let sp = null; try { if (o.t && SIM.S.b.includes(o)) sp = modelOf(o.t, o.v || 0, o); else if (o.kind) sp = modelOf(o.kind, o.v || 0); else sp = 1; } catch (e) { sp = 1; } finally { MPROBE = false; } if (!sp && MISS && artReq(MISS)) wait = true; }
    if (wait) return; }
  { const t0 = performance.now(); let built = 0;   // TEMPO: Modell bauen kostet bis ~130 ms (4× gedrosselt) – je Bild nur so viele, wie ins Budget passen; der Rest zeigt bis dahin das alte Bild
    for (const o of objs) { const a = performance.now(); try { if (o.t && SIM.S.b.includes(o)) modelOf(o.t, o.v || 0, o); else if (o.kind) modelOf(o.kind, o.v || 0); } catch (e) { /* egal */ } if (performance.now() - a > 1) built++; if (built && performance.now() - t0 > 8) return; } }
  simCh.length = 0;
  const old = inst.filter(s => objs.includes(s.ref)).map(s => [s.ref, instBox(s)]);
  // schneller Weg: nur Licht/Fenster eines bestehenden Gebäudes geändert (gleiche Form) → Bild tauschen statt alle Instanzen neu aufzubauen
  let fast = old.length === objs.length && objs.every(o => SIM.S.b.includes(o));
  if (fast) { const sw = []; for (const s of inst) if (objs.includes(s.ref)) { const ns = modelOf(s.ref.t, s.ref.v || 0, s.ref); if (ns.hmap !== s.spr.hmap || ns.w !== s.spr.w || ns.h !== s.spr.h || ns.ax !== s.spr.ax) { fast = false; break; } sw.push([s, ns]); } if (fast) { for (const [s, ns] of sw) s.spr = ns; LIGHTS = []; for (const s of inst) for (const l of s.spr.lights) LIGHTS.push({ X: s.tx * 16 + l.X, Y: s.ty * 16 + l.Y, Z: l.Z, r: l.r, c: l.c, kind: l.kind }); } }
  if (!fast) buildInst();
  const now = inst.filter(s => objs.includes(s.ref)).map(s => [s.ref, instBox(s)]);
  for (const o of objs) { let bx = [1e9, 1e9, -1e9, -1e9]; for (const [r, q] of [...old, ...now]) if (r === o) bx = [Math.min(bx[0], q[0]), Math.min(bx[1], q[1]), Math.max(bx[2], q[2]), Math.max(bx[3], q[3])];
    if (bx[0] > bx[2]) continue; const pad = 72; queueBake(bx[0] - pad, bx[1] - pad, bx[2] + pad, bx[3] + pad, [bx[0] - 20, bx[1] - 34, bx[2] + 70, bx[3] + 20]); }
  fogLightsSync(); bakeFogMachines();   // TEMPO
}
// TEMPO: Spieler-Änderungen eines Bildes zusammen: ein buildInst, je Objekt sofort das Haus selbst, Schatten-/Licht-Umfeld über die Warteschlange
const plCh = [];
function plChanges() {
  if (!plCh.length) return; const objs = plCh.slice(), set = new Set(objs); plCh.length = 0;
  const old = inst.filter(s => set.has(s.ref)).map(s => [s.ref, instBox(s)]);
  buildInst();
  const now = inst.filter(s => set.has(s.ref)).map(s => [s.ref, instBox(s)]);
  for (const o of objs) { let bx = [1e9, 1e9, -1e9, -1e9]; for (const [r, q] of [...old, ...now]) if (r === o) bx = [Math.min(bx[0], q[0]), Math.min(bx[1], q[1]), Math.max(bx[2], q[2]), Math.max(bx[3], q[3])];
    if (bx[0] > bx[2]) continue;
    const pad = 72, sr = [bx[0] - 20, bx[1] - 34, bx[2] + 70, bx[3] + 20]; markDirty(bx[0] - 4, bx[1] - 4, bx[2] + 4, bx[3] + 4, false, sr); queueBake(bx[0] - pad, bx[1] - pad, bx[2] + pad, bx[3] + pad, sr, false); }
  fogLightsSync(); bakeFogMachines();
}
/* 44-WEGE: Stege, Brücken, Schilder, Allee-Bäume nach einer Gelände-Änderung. Früher wurde der Boden sofort gebacken, die Teile kamen aber erst ein Bild später dazu
   (VERKEHR.stand) und nie mehr aufs Bild, außer ein anderes Backen streifte sie zufällig – daher die schräg/gerade abgeschnittenen Stege. Jetzt: erst Teile neu, dann backen, geänderte Teile gezielt nach. */
let terNeu44 = null; const kStr44 = s => s.ref.strasse + ',' + s.spr.w + ',' + s.spr.h + ',' + s.bx + ',' + s.by + ',' + hmKeyOf(s);
function strNeu44(spaeter) { const alt = new Map(); for (const s of inst) if (s.ref && s.ref.strasse) alt.set(kStr44(s), s);
  buildInst(); const weg = [], wo = s => { const b = instBox(s); weg.push(s.spr.lights && s.spr.lights.length ? [b[0] - 70, b[1] - 50, b[2] + 70, b[3] + 70, b] : [b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 4, b]); };
  for (const s of inst) if (s.ref && s.ref.strasse) { const k = kStr44(s); if (alt.has(k)) alt.delete(k); else wo(s); } for (const s of alt.values()) wo(s); if (!weg.length) return;
  for (const [x0, y0, x1, y1, b] of weg) { const sr = [b[0] - 20, b[1] - 34, b[2] + 70, b[3] + 20]; if (!spaeter) markDirty(b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2, false, [b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2]); queueBake(Math.min(x0, sr[0]), Math.min(y0, sr[1]), Math.max(x1, sr[2]), Math.max(y1, sr[3]), sr, false); }
  fogLightsSync(); }
function terFertig44() { const L = terNeu44; terNeu44 = null; if (!window.STRASSENART) return; strNeu44(false); const W4 = window.W32GROUND; if (!W4 || !W4.anders) return; const da = new Set();
  for (const [x, y] of L.slice(0, 400)) for (const q of W4.anders(SIM.ter, x, y)) { const k = q[1] * 4096 + q[0]; if (da.has(k)) continue; da.add(k); const b = tileBox(q[0], q[1], q[0], q[1]), r = [b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2]; queueBake(r[0], r[1], r[2], r[3], r, true); } }
function flushDirty() { if (terNeu44) terFertig44();   /* 44-WEGE */
  if (window.BAUMOMENT && BAUMOMENT.n && !simCh.length && !bakeQ.size && !dirty) for (const id of BAUMOMENT.wartend) BAUMOMENT.fertig(id);   // BAUMOMENT: gebackenes Bild steht → unser Haus-Bild blendet aus
  plChanges(); simChanges();
  if (dirty) { const d = dirty, g = dirtyG, sr = dirtyS; dirty = null; dirtyG = false; dirtyS = null; const t0 = performance.now(); bakeRegion(d[0], d[1], d[2], d[3], g, sr); VIEW.lastBake = Math.round(performance.now() - t0);
    for (const [k, q] of bakeQ) if ((g || !q.g) /* 75-BODEN: wartet die Kachel noch auf ihren Boden (Start), bleibt sie in der Schlange – sonst blieb dort für immer der grobe Ersatz-Boden als Rechteck stehen */ && q.r[0] >= d[0] && q.r[1] >= d[1] && q.r[2] <= d[2] && q.r[3] <= d[3]) bakeQ.delete(k); }   // schon mit erledigt
}
// TEMPO: Warteschlange am Bildende mit Zeitbudget nach der schon verbrauchten Bildzeit (Ziel ≤ 30 ms je Bild, sichtbare Lücken ≤ 42 ms);
// eine Kachel wird in Zeilen-Scheiben gebacken (gerade Startzeilen + gyTop → bitgleich wie ungeteilt), Kosten je Bildpunkt gelernt (BK.ms).
const BK = { ms: 0.004 };
// TEMPO: VIEW.idle(fn, key) – Häppchen-Arbeit für alle Module (requestIdleCallback-Ersatz), läuft jedes Bild (auch in der Pause) mit dem Rest der Bildzeit (2–6 ms, Ziel ≤ 30 ms je Bild).
// fn(ms) → true = noch nicht fertig. key: gleiche Aufgabe nicht doppelt einreihen.
const IDLEQ = []; const IDLEK = new Set();
function runIdle(ts0) { if (!IDLEQ.length) return; const t0 = performance.now(), lim = Math.max(2, Math.min(6, 30 - (t0 - ts0))); let n = 0;
  let sp = null;   /* 58-TEMPO: fn → 2 = „diesmal nichts, nächstes Bild wieder“ (vorher drehte die Schleife leer, bis die Zeit um war: 2–6 ms je Bild) */
  while (IDLEQ.length && (!n || performance.now() - t0 < lim)) { const e = IDLEQ.shift(); n++; let more = false; try { more = e.fn(Math.max(1, lim - (performance.now() - t0))); } catch (er) { console.warn('VIEW.idle', er); }
    if (more === true) IDLEQ.push(e); else if (more === 2) (sp || (sp = [])).push(e); else if (e.k) IDLEK.delete(e.k); } if (sp) IDLEQ.push(...sp); }
function flushQueue(ts0) {
  if (FLQ.length) { const t0 = performance.now(), lim = Math.max(1.5, Math.min(8, 28 - (t0 - ts0)));   // Nebel-Lampenschein (unauffällig, darf ein paar Bilder später kommen)
    while (FLQ.length) { const f = FLQ[0]; if (!f.Ls) { const B = f.b; f.Ls = LIGHTS.filter(L => { const lsx = (OX + L.X - L.Y) / 4, lsy = (OY + (L.X + L.Y) / 2 - L.Z) / 4, R = L.r * 1.3 / 4; return lsx + R * 1.2 > B[0] && lsx - R * 1.2 < B[2] + 1 && lsy + R * 1.2 > B[1] && lsy - R * 1.2 < B[3] + 1; }); }
      while (f.y <= f.b[3]) { fogRow(f, f.y++); if (performance.now() - t0 > lim) break; }
      if (f.y > f.b[3]) FLQ.shift(); if (performance.now() - t0 > lim) break; } }
  if (!bakeQ.size) { VIEW.bakeQ = 0; return; }
  const t0 = performance.now(), mx = cam.x + (OVR ? innerWidth / SCALE : VW) / 2, my = cam.y + (OVR ? innerHeight / SCALE : VH) / 2, vx0 = cam.x, vy0 = cam.y, vx1 = cam.x + (OVR ? innerWidth / SCALE : VW), vy1 = cam.y + (OVR ? innerHeight / SCALE : VH);   /* 48-FEHLER: Übersicht: wirklicher Ausschnitt */
  // nächste Kachel ohne Sortieren der ganzen Schlange (bei 2000 Kacheln kostete das Sortieren selbst mehrere ms je Bild)
  const vis = q => q.r[2] >= vx0 - 24 && q.r[0] <= vx1 + 24 && q.r[3] >= vy0 - 24 && q.r[1] <= vy1 + 48;
  const dq = a => { const x = a.tx * BQW - mx, y = (a.ty * BQH - my) * 2; return x * x + y * y + (vis(a) ? 0 : 1e12); };   // 31-PERF: sichtbare Kacheln immer zuerst (vorher nur nach Abstand zur Mitte – bei Hochformat kamen seitliche unsichtbare vor sichtbaren oben/unten)
  const next = () => { let b = null, bd = 1e30; for (const a of bakeQ.values()) { const d = dq(a); if (d < bd) { bd = d; b = a; } } return b; };
  let q = next(); const boot = !!(bootQ && t0 < bootQ) || (!!q.g && vis(q) && KIND[(q.r[1] + ((q.r[3] - q.r[1]) >> 1)) * W + ((q.r[0] + q.r[2]) >> 1)] === 0) /* 48-FEHLER: sichtbare Lücken zuerst und zügig füllen */, spent = t0 - ts0;
  // 31-PERF: Zeitdeckel – sichtbar höchstens 8 ms (Bild bleibt ≤ ~36 ms JS), unsichtbar nur 1,5–2,5 ms (vorher 6–20 bzw. 3–12 ms → Ruckler beim Tag/Nacht-Wechsel); Start-Warteschlange wie bisher großzügig
  const limV = boot ? Math.max(6, Math.min(20, 42 - spent)) : Math.max(3, Math.min(8, 36 - spent)), limI = boot ? Math.max(3, Math.min(12, 30 - spent)) : Math.max(1.5, Math.min(2.5, 32 - spent));
  let n = 0, lim = vis(q) ? limV : limI;
  for (; q; q = bakeQ.size ? next() : null) {
    if (n && !vis(q)) lim = Math.min(lim, limI);   // 31-PERF: nach den sichtbaren nur noch der kleine Deckel
    const el = performance.now() - t0; if (n && el > lim) break;
    const w = q.r[2] - q.r[0] + 1, rows = q.r[3] - q.r[1] + 1; let y1 = q.r[3];
    const can = Math.floor((lim - el) / (BK.ms * w));
    if (can < rows) { y1 = q.r[1] + Math.max(6, can) - 1; if ((y1 + 1) & 1) y1--; if (y1 < q.r[1]) y1 = q.r[1] + 1; if (y1 >= q.r[3] - 1) y1 = q.r[3]; }   // nächste Scheibe beginnt auf gerader Zeile
    if (q.gt == null) q.gt = Math.max(1, q.r[1] - 1);
    const a = performance.now(); bakeRegion(q.r[0], q.r[1], q.r[2], y1, !!q.g, q.s, q.gt); const d = performance.now() - a, px = w * (y1 - q.r[1] + 1);
    { const m = d / px; BK.ms = m > BK.ms ? BK.ms * 0.4 + m * 0.6 : BK.ms * 0.9 + m * 0.1; }
    n++;
    if (y1 >= q.r[3]) { bakeQ.delete(q.tx + ',' + q.ty); } else { q.r = [q.r[0], y1 + 1, q.r[2], q.r[3]]; break; }   // Rest der Kachel im nächsten Bild
  }
  VIEW.lastSlice = Math.round(performance.now() - t0); VIEW.bakeQ = bakeQ.size; if (!bakeQ.size) bootQ = 0;
}
function tileBox(x0, y0, x1, y1) { const xs = [], ys = []; for (const [x, y] of [[x0, y0], [x1 + 1, y0], [x0, y1 + 1], [x1 + 1, y1 + 1]]) { xs.push(OX + (x - y) * 16); ys.push(OY + (x + y) * 8); } return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }

// ---------- Kamera, Canvas ----------
const cvs = document.getElementById('game'); let ctx = cvs.getContext('2d'); const cvs0ctx = ctx;   // ZOOMSCHARF: Haupt-Leinwand (Blasen nur dort sammeln)   // NAH: let – die Anzeigen (overlays) werden für die Nah-Ebene ein zweites Mal auf deren Leinwand gezeichnet
let VW = 320, VH = 180, SCALE = 3, img, buf, buf32, VXT, FROW, fR, fG, fB, NOF, bloomCv, bloomX, bloomImg, fogD, fw = 0, fh = 0, smk;
const cam = { x: 0, y: 0 };
// Bildpuffer mit Vorrat: Zoomen ändert nur die Ansicht (subarray) statt jedes Mal neue Großpuffer anzulegen – sonst sammelt sich Speicher-Müll an und die Müllabfuhr hält das Bild an (Ruckler beim Zoomen)
const VB = { cap: 0, fcap: 0 };
function viewBufs() {
  const n = VW * VH; fw = Math.ceil(VW / 4) + 2; fh = Math.ceil(VH / 4) + 2; const nf = fw * fh;
  if (n > VB.cap) { VB.cap = Math.ceil(n * 1.3); VB.r = new Float32Array(VB.cap); VB.g = new Float32Array(VB.cap); VB.b = new Float32Array(VB.cap); VB.nof = new Uint8Array(VB.cap); VB.px = new ArrayBuffer(VB.cap * 4); }
  if (nf > VB.fcap) { VB.fcap = Math.ceil(nf * 1.3); VB.fog = new Float32Array(VB.fcap * 4); VB.smk = new Float32Array(VB.fcap); VB.blo = new ArrayBuffer(VB.fcap * 4); }
  fR = VB.r.subarray(0, n); fG = VB.g.subarray(0, n); fB = VB.b.subarray(0, n); NOF = VB.nof.subarray(0, n);
  buf = new Uint8ClampedArray(VB.px, 0, n * 4); buf32 = new Uint32Array(VB.px, 0, n); img = new ImageData(buf, VW, VH);
  fogD = VB.fog.subarray(0, nf * 4); smk = VB.smk.subarray(0, nf);
  if (!bloomCv) { bloomCv = A.cv(fw, fh); bloomX = bloomCv.getContext('2d'); } else { bloomCv.width = fw; bloomCv.height = fh; }
  bloomImg = new ImageData(new Uint8ClampedArray(VB.blo, 0, nf * 4), fw, fh); drops.length = 0;
}
// Stufenloser Zoom: SCALE ist eine Kommazahl. Die Kamera wird auf ganze Bildpunkte des Spielbilds gerundet (kein Zittern);
// in Ruhe rastet der Zoom sanft auf ein Vielfaches von 1/Gerätepixel ein, damit alle Pixel gleich groß und scharf sind.
let zsBase = 3, zsCv = null, zsG = null, zsDirty = []; const ZSQ = [], ZSE = [];   // ZOOMSCHARF: Blasen-Leinwand (siehe zsDraw), ZSQ = Blasen dieses Bildes, ZSE = von außen (stadtleben.js)
let zf = 0, zMin = 1, zFar = 0.3, OVR = false, zSettleT = 0; let ZMAX = 12, NAHQ = null;   // NAH: doppelt so weit hinein (vorher fest 6; Handy je nach Bildschirm, siehe zoomLimits); NAHQ = Liste der gezeichneten Figuren/Autos für js/nahdetail.js
/* 58-RASTER: Jeder Spielpunkt ist genau n Gerätepunkte breit, n ganzzahlig und durch die Feinheit K der HD-Ebene teilbar – auch bei 110/125/150/175 % (Windows-Skalierung, Browser-Zoom).
   Erlaubte Zoomstufen sind darum n / devicePixelRatio. rast(z, r): nächste Stufe, r < 0 abrunden, r > 0 aufrunden, 0 = nächste. */
const DPR = () => Math.max(0.5, devicePixelRatio || 1), teilK = z => (window.NAH && NAH.zTeiler ? NAH.zTeiler(z) : 1);
function rast(z, r, K) { const d = DPR(), k = K || teilK(z), u = z * d / k; return Math.max(1, r > 0 ? Math.ceil(u - 1e-4) : r < 0 ? Math.floor(u + 1e-4) : Math.round(u)) * k / d; }
const anz = (px, z) => Math.ceil(px / z - 1e-4);   // so viele Spielpunkte passen in px Bildschirmpunkte (ohne Rundungsfehler)
let dprMQ = null; function dprWacht() { try { if (dprMQ) dprMQ.onchange = null; dprMQ = matchMedia('(resolution: ' + (devicePixelRatio || 1) + 'dppx)'); dprMQ.onchange = () => { dprWacht(); zDir = 0; resize(); }; } catch (e) { /* alter Browser: resize meldet es meist auch */ } } setTimeout(dprWacht, 0);
function zoomLimits() {
  const sw = innerWidth, sh = innerHeight; const coarse = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches), budget = window.GQ && GQ.budget ? GQ.budget(coarse) : coarse ? 100000 : 250000;   // GRAFIK: Bildschärfe/Zoom-Grenze je Stufe   // Handy: weniger Bildpunkte, damit es flüssig bleibt
  let zP = Math.sqrt(sw * sh / budget);
  if (!coarse) { const q = DPR(), s0 = Math.ceil(zP * q - 1e-6) / q; let n = 0; while (n < 2 && s0 - (n + 1) / q >= 1 && sw * sh / ((s0 - (n + 1) / q) ** 2) <= budget * 2.2) n++; let zP0 = zP; zP = Math.min(zP, s0 - n / q);
    /* 58-TEMPO: krumme Skalierung (125 % …): Durch das feinere Raster rückte die nahe Ansicht samt HD eine Stufe weiter hinaus als früher (bis +41 % Bildpunkte, 3- bis 4-mal so teuer). Höchstens +30 % gegenüber der alten Regel; darüber zeigt die Stufe die mittlere Übersicht (sieht gleich aus, kostet fast nichts) */
    if (Math.abs(q - Math.round(q)) > 0.01) { const r = Math.max(1, Math.round(q)), t = Math.ceil(zP0 * r - 1e-6) / r; let m = 0; while (m < 2 && t - (m + 1) / r >= 1 && sw * sh / ((t - (m + 1) / r) ** 2) <= budget * 2.2) m++; zP0 = Math.min(zP0, t - m / r); if ((zP0 / zP) ** 2 > 1.3) zP += 0.001; } }   /* 31-PERF4: PC – 1–2 scharfe Stufen weiter hinaus in der normalen Grafik (Figuren, Blasen, Ereignis-Symbole), höchstens 2,2× Bildpunkt-Budget; die dynamische Auflösung darf wieder anheben; Handy unverändert */
  zMin = Math.max(1, zP, sw / (W - 8), sh / (H - 8));
  zMin1 = zMin; { const q = DPR(); dynT = dynL ? Math.ceil(zMin1 * q - 1e-6) / q + dynL / q - 1e-6 : 0; } if (dynC > zMin) zMin = dynC;   // 31-PERF: dynamische Auflösung – Untergrenze des Zooms (siehe dynStep)
  zFar = Math.min(zMin, Math.max(0.1, Math.min(sw / (W * 1.05), sh / ((H - OY - 24) * 1.05))));   // NEBELRAND: ganz heraus = ganze Karte (alle Gebiete) mit schmalem Wolkenrand (~5 %), je Format – nicht weiter
  { const q = DPR(); ZMAX = Math.max(Math.ceil(6 * q / 4) * 4, Math.floor(clamp(Math.min(sw, sh) / 36, 8, 12) * (coarse ? 1.5 : 2 /* 34-FEIN: PC bis 24 */) * q / 4) * 4) / q; }   // ZOOMSCHARF: größte Zoomstufe +50 % (PC 18, Handy ~15) – feine Ebene, feine Figuren und gedeckelte Blasen bleiben scharf   // NAH: Zoom-Obergrenze – am PC 12, am Handy so, dass noch gut ein Haus ins Bild passt; immer ein scharfer Schritt
  return Math.max(2, Math.floor(Math.min(sw / 300, sh / 170))); }
let z47 = 0; function start47(base) { const zk = (window.PEOPLEART && PEOPLEART.startK) || 1, q = DPR(); const fein = window.matchMedia && matchMedia('(pointer:coarse)').matches ? 3 : 0; /* Handy: mindestens Zoom 3 – ab dort ist die feine Ebene samt feinen Figuren an (js/nahdetail.js), Gesichter bleiben erkennbar */ return zk > 1.01 ? Math.min(ZMAX, Math.max(rast(base, 1), fein && rast(fein, 1), rast(Math.max(base, zMin1) * zk, 0))) : rast(Math.max(base, zMin1), 0); }   /* 47-MASS */
function resize(ax, ay) { if (FOTOR) return;   /* 34-HD: nach dem Foto (VIEW.foto.aus) */
  if (OVR) { OVR = false; VW = -1; ovLabels(false); if (MI.ir) { MI.ir = ''; cvs.style.imageRendering = ''; } }   // Übersicht verlassen (Fenstergröße geändert)
  const sw = innerWidth, sh = innerHeight, base = zoomLimits(); zsBase = base;   // ZOOMSCHARF: Normalgröße der Blasen
  if (!zf || zf === z47) zf = z47 = start47(base);   /* 47-MASS: Figuren sind kleiner (8,5 statt 11) → die Kamera startet um denselben Faktor näher (scharfe Stufe); hinaus geht es so weit wie bisher. Solange der Spieler nicht selbst gezoomt hat, folgt der Start-Zoom der Zoom-Untergrenze (die steht erst nach dem Laden der Grafikstufe fest) */
  const ns = clamp(zf, zMin, ZMAX);
  // Ankerpunkt (Bildschirm) bleibt über demselben Weltpunkt
  if (ax === undefined) { ax = sw / 2; ay = sh / 2; }
  const wx = cam.w ? cam.x + ax / SCALE : null, wy = cam.w ? cam.y + ay / SCALE : null;
  SCALE = ns;
  const nVW = anz(sw, SCALE) + 1, nVH = anz(sh, SCALE) + 1;   /* 58-KAMERA: ein Punkt mehr – das Bild wird um den Bruchteil der Kamera verschoben gezeigt (versatz) */
  if (nVW !== VW || nVH !== VH || !img) {
    VW = nVW; VH = nVH;
    cvs.width = VW; cvs.height = VH;
    viewBufs();
  }
  cvs.style.width = VW * SCALE + 'px'; cvs.style.height = VH * SCALE + 'px';
  if (wx !== null) { cam.x = wx - ax / SCALE; cam.y = wy - ay / SCALE; }
  cam.w = 1; clampCam();
}
// Zoom um einen Faktor an einer Bildschirmstelle; weich = darf die Grenzen leicht überziehen (federt zurück)
// 31-PERF: Dynamische Auflösung. Ruckelt es ganz weit draußen (grafik.js misst), wird die Zoom-Untergrenze um einen scharfen Schritt (1/Gerätepixel) angehoben:
// weniger Welt-Bildpunkte (Handy 82k → 60k), gleich scharf, weich übergeblendet; bei Luft wieder zurück. dynL = Stufe, dynT = Ziel-Untergrenze, dynC = aktuelle (weich).
let zMin1 = 1, dynL = 0, dynT = 0, dynC = 0, dynFol = false;
function dynStep(real) {
  const tg = dynT || 0; if (dynC === tg) return; const z0 = zMin;
  if (!tg && dynC <= zMin1 + 1e-4) dynC = 0; else { const from = dynC || zMin1, to = tg || zMin1; let nc = from + (to - from) * Math.min(1, real * 6); if (Math.abs(to - nc) < 0.004) nc = to; dynC = tg || nc > zMin1 + 1e-4 ? nc : 0; }
  zMin = Math.max(zMin1, dynC); if (zMin === z0 || OVR || cineOn) return;
  if (zMin > z0) { if (zf < zMin) { zf = zMin; applyZoom(); dynFol = true; zSettleT = Math.max(zSettleT, 0.1); } }
  else if (dynFol && zf <= z0 + 0.02) { zf = zMin; applyZoom(); zSettleT = Math.max(zSettleT, 0.1); }   // während des Übergangs nicht einrasten, danach rastet zoomSettle scharf ein
}
let zDir = 0;   /* 49-FERN: letzte Zoom-Richtung */
function zoomBy(k, ax, ay, soft) { if (k !== 1) zDir = k > 1 ? 1 : -1; dynFol = false;   /* 31-PERF: Spieler zoomt selbst */ const lo = (tool ? zMin : zFar) /* 31-WUNSCH2: Bau-Schatten darf in die Umschau */ * (soft ? 0.88 : 1), hi = ZMAX * (soft ? 1.1 : 1); zf = clamp(zf * k, lo, hi); applyZoom(ax, ay); zSettleT = 0.22; }
function applyZoom(ax, ay) { const sw = innerWidth, sh = innerHeight; if (ax === undefined) { ax = sw / 2; ay = sh / 2; } const wx = cam.x + ax / SCALE, wy = cam.y + ay / SCALE, ns = clamp(zf, (tool ? zMin : zFar) /* 31-WUNSCH2 */ * 0.88, ZMAX * 1.1); if (ns === SCALE) return; if (ns < zMin || OVR) { zfApply(ns, ax, ay, wx, wy); return; } SCALE = ns; const nVW = anz(sw, SCALE) + 1, nVH = anz(sh, SCALE) + 1; if (nVW !== VW || nVH !== VH) { const s = SCALE; VW = -1; zfApply(s, ax, ay, wx, wy); return; } cvs.style.width = VW * SCALE + 'px'; cvs.style.height = VH * SCALE + 'px'; cam.x = wx - ax / SCALE; cam.y = wy - ay / SCALE; clampCam(); }
function zfApply(s, ax, ay, wx, wy) {
  const sw = innerWidth, sh = innerHeight; SCALE = s;
  if (SCALE < zMin - 1e-6) {   // Übersicht: kein Pixel-Puffer, Bild aus dem Zwischenspeicher (renderOverview)
    const w1 = miStufe() ? 1 : 0; VW = anz(sw, SCALE) + w1; VH = anz(sh, SCALE) + w1;
    if (!OVR) { const kp = keepOld(); OVR = true; MI.stufe = 0; ovGroesse(); cam.x = wx - ax / SCALE; cam.y = wy - ay / SCALE; clampCam(); if (kp) { putOld(); fadeOld(); } ovKey = ''; } else if (miStufe() === (MI.stufe === 1)) ovGroesse();   /* 49-FERN: Größe und Übergang (deckungsgleich) */
    cam.x = wx - ax / SCALE; cam.y = wy - ay / SCALE; clampCam(); return;
  }
  let wasO = false; if (OVR) { OVR = false; VW = -1; ovLabels(false); wasO = true; if (MI.ir) { MI.ir = ''; cvs.style.imageRendering = ''; } }   // 28-FLACKERN: wasO
  const vw0 = VW, vh0 = VH; VW = Math.min(W - 2, anz(sw, SCALE) + 1); VH = Math.min(H - 2, anz(sh, SCALE) + 1);
  let kept = false;   // 28-FLACKERN
  if (VW !== vw0 || VH !== vh0 || cvs.width !== VW || cvs.height !== VH) { kept = keepOld(wasO); cvs.width = VW; cvs.height = VH; viewBufs(); }   // SCHWARZ: gleiche Größe → Leinwand nicht neu setzen (Zuweisen leert sie; bei Kamerafahrten außerhalb des Bild-Takts blitzte sie schwarz)
  cvs.style.width = VW * SCALE + 'px'; cvs.style.height = VH * SCALE + 'px'; cam.x = wx - ax / SCALE; cam.y = wy - ay / SCALE; clampCam();
  if (kept) { putOld(); if (wasO) fadeOld(); }   // 28-FLACKERN: Wechsel Übersicht → Pixelbild weich überblenden (Übersichtsbild ist heller, erstes Pixelbild braucht länger)
}
// 28-FLACKERN: Neue Leinwandgröße leert die Leinwand. Kamerafahrten (Regie, Finder …) zoomen außerhalb des Bild-Takts → bis zum nächsten Bild war sie schwarz (ca. 1/3 der Bilder).
// Darum das alte Bild vorher sichern und sofort wieder hineinzeichnen (gestreckt als Rand, darüber pixelgenau an der neuen Kamera) – kein Schwarz mehr.
// 49-FERN: Das alte Bild liegt beim Überblenden immer deckungsgleich über dem neuen (gleicher Welt-Punkt an gleicher Stelle), auch während weiter gezoomt oder geschoben wird.
let oldHD = null, oldCv = null, oldX = null, oldW = 0, oldH = 0, oldP = null; const bildS = { x: 0, y: 0, s: 0, m: 1 };   // bildS: Kamera, Zoom und Welt-Punkte je Leinwand-Punkt des zuletzt gezeichneten Bildes
/* 58-KAMERA (A3): Gerechnet wird mit ganzen Spielpunkten (Math.floor der Kamera); der Rest verschiebt die fertigen Ebenen in GANZEN Gerätepunkten – weiches Schieben ohne Weichzeichnen.
   Jede Ebene merkt sich, mit welcher Kamera sie gezeichnet wurde (_cx, _cy; js/momente.js und js/stadtleben.js zeichnen in eigenem Takt). VERS = Versatz der Haupt-Leinwand in CSS-Punkten */
const VERS = [0, 0], EB = {}; function versEl(e) { const d = DPR(), q = e._cx !== undefined ? e : cvs, weit = (OVR && MI.stufe !== 1) || q._cx === undefined, x = weit ? 0 : -Math.round((cam.x - q._cx) * SCALE * d) / d, y = weit ? 0 : -Math.round((cam.y - q._cy) * SCALE * d) / d; if (e === cvs) { VERS[0] = x; VERS[1] = y; }
  if (e._vx !== x || e._vy !== y) { e._vx = x; e._vy = y; e.style.transform = x || y ? 'translate(' + x + 'px,' + y + 'px)' : ''; } }
function versatz() { versEl(cvs); for (const id of ['nah', 'nahgl', 'mo-cv', 'sl-cv']) { let e = EB[id]; if (!e || !e.isConnected) e = EB[id] = document.getElementById(id); if (e) versEl(e); } }
function bildMerk(aus) { const weit = OVR && MI.stufe !== 1; bildS.x = weit ? cam.x : Math.floor(cam.x); bildS.y = weit ? cam.y : Math.floor(cam.y); bildS.s = SCALE; bildS.m = weit ? innerWidth / SCALE / cvs.width : 1; bildS.echt = !aus; cvs._cx = weit ? undefined : bildS.x; cvs._cy = bildS.y; }
function keepOld(ov) { const w = cvs.width, h = cvs.height; if ((OVR && !ov) || w < 2 || h < 2 || w > 4096 || h > 4096 || !bildS.s) return false; try { if (!oldCv) { oldCv = document.createElement('canvas'); oldX = oldCv.getContext('2d'); } if (oldCv.width < w || oldCv.height < h) { oldCv.width = Math.max(oldCv.width, w); oldCv.height = Math.max(oldCv.height, h); } oldX.clearRect(0, 0, w, h); oldX.drawImage(cvs, 0, 0); { const nc = !ov && window.NAH && NAH.leinwand; oldHD = nc ? nc : null; }   /* 34-HD */ oldW = w; oldH = h; oldP = Object.assign({}, bildS); return true; } catch (e) { return false; } }
let fdCv = null, fdP = null, fdT = 0; const FDMS = 320;   // 28-FLACKERN: Überblend-Leinwand (nur beim Wechsel Übersicht ↔ Pixelbild)
function fadeOld() { if (!oldP.echt) { oldHD = null; return; }   /* noch kein echtes Bild dazwischen (Doppel-Sprung) */ try { if (!fdCv) { fdCv = document.createElement('canvas'); fdCv.id = 'game-fade'; fdCv.style.cssText = 'position:fixed;left:0;top:0;transform-origin:0 0;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges;opacity:0'; cvs.after(fdCv); }
  const hk = oldHD ? Math.max(1, Math.round(oldHD.width / oldW)) : 1; fdCv.width = oldW * hk; fdCv.height = oldH * hk; const g = fdCv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(oldCv, 0, 0, oldW, oldH, 0, 0, oldW * hk, oldH * hk); if (oldHD) g.drawImage(oldHD, 0, 0); oldHD = null; /* 34-HD: Übergang in die Übersicht blendet vom feinen Bild aus */ fdP = { x: oldP.x, y: oldP.y, m: oldP.m / hk }; fdT = performance.now(); fdCv.style.display = ''; fadeStep(); } catch (e) { fdP = null; } }
function fadeStep() { if (!fdP) return; const q = (performance.now() - fdT) / FDMS; if (q >= 1) { fdP = null; fdCv.style.display = 'none'; fdCv.width = fdCv.height = 1; return; } const k = fdP.m * SCALE, weit = OVR && MI.stufe !== 1, cx = weit ? cam.x : Math.floor(cam.x), cy = weit ? cam.y : Math.floor(cam.y); fdCv.style.transform = 'translate(' + ((fdP.x - cx) * SCALE + VERS[0]) + 'px,' + ((fdP.y - cy) * SCALE + VERS[1]) + 'px) scale(' + k + ')'; fdCv.style.opacity = (1 - q * q * (3 - 2 * q)).toFixed(3); }
function putOld() { try { const c = cvs.getContext('2d'), weit = OVR && MI.stufe !== 1, m = weit ? innerWidth / SCALE / cvs.width : 1, k = oldP.m / m, cx = weit ? cam.x : Math.floor(cam.x), cy = weit ? cam.y : Math.floor(cam.y); c.imageSmoothingEnabled = false; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(oldCv, 0, 0, oldW, oldH, 0, 0, weit ? cvs.width : VW, weit ? cvs.height : VH); c.drawImage(oldCv, 0, 0, oldW, oldH, Math.round((oldP.x - cx) / m), Math.round((oldP.y - cy) / m), Math.ceil(oldW * k), Math.ceil(oldH * k)); bildMerk(true); } catch (e) { /* egal */ } }
// nach der Geste: zurück in die Grenzen federn und auf scharfe Stufe (Vielfaches von 1/Gerätepixel) einrasten
let cineOn = false, cineT = 0, cineZ0 = 1;   // 28-FLACKERN: cineZ0
function zoomSettle(real) {
  if (cineOn) return;
  if (gest && gest.mode === 'pan2') return; if (zSettleT > 0) { zSettleT -= real; return; }
  const q0 = DPR(), dir = z => { const u = z * q0 / teilK(z); return Math.abs(u - Math.round(u)) < 0.12 ? 0 : zDir; };   /* 49-FERN: in Zoom-Richtung einrasten */
  let tgt = rast(zf, dir(zf)); if (zDir < 0 && zf >= zMin && !tool && tgt < zMin - 1e-6 && tgt >= zMin * 0.5 - 1e-3) tgt = Math.max(zMin * 0.5, rast(zMin - 1e-3, -1, 1)); else tgt = clamp(tgt, rast(zMin, 1, teilK(zMin)), ZMAX);   /* 58-RASTER */
  if (zf < zMin && !tool && zf >= zMin * 0.5 - 1e-3 && zf * q0 >= 0.8) { const u = zf * q0, r = Math.round(u); let z = (Math.abs(u - r) < 0.12 ? r : zDir > 0 ? Math.ceil(u) : Math.floor(u)) / q0; if (z < zMin * 0.5 - 1e-3) z = zMin * 0.495; if (Math.abs(z - zf) < 1e-9) return; zf += (z - zf) * Math.min(1, real * 9); if (Math.abs(z - zf) < 0.004) zf = z; applyZoom(zAx, zAy); return; }   /* 49-FERN: auch hier gleich große, scharfe Punkte; eingerastet wird in Zoom-Richtung, sonst käme man mit kleinen Schritten nie weiter */
  if (zf < zMin && !tool /* 31-WUNSCH2 */) { if (zf < zFar) { zf += (zFar - zf) * Math.min(1, real * 9); applyZoom(zAx, zAy); } return; }   // Übersicht: kein Einrasten
  if (Math.abs(tgt - zf) < 1e-9) return;
  zf += (tgt - zf) * Math.min(1, real * 9); if (Math.abs(tgt - zf) < 0.004) zf = tgt; applyZoom(zAx, zAy);
}
let zAx, zAy;
function clampCam() { cam.x = VW > W ? (W - VW) / 2 : clamp(cam.x, 0, Math.max(0, W - VW)); cam.y = VH > H - OY - 24 ? OY + (H - OY - 24 - VH) / 2 : clamp(cam.y, 0, Math.max(0, H - VH)); }   // NEBELRAND: ganz heraus die Karten-Raute mittig
const toScreen = (X, Y, Z) => [OX + X - Y, OY + (X + Y) / 2 - (Z || 0)];
function screenToGround(bx, by) { const sx = bx - OX, sy = by - OY; return [sy + sx / 2, sy - sx / 2]; }

// ---------- Figuren ----------
const SQ = Math.SQRT1_2;
function dirOf(e) {
  const px = e._px === undefined ? e.x : e._px, py = e._py === undefined ? e.y : e._py; e._px = e.x; e._py = e.y;
  let dx = e.x - px, dy = e.y - py;
  if (e.talkT > 0 && e.talkW) { const o = SIM.personById(e.talkW); if (o) { dx = o.x - e.x; dy = o.y - e.y; } }
  if (Math.abs(dx) + Math.abs(dy) > 0.01) e._dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 3) : (dy > 0 ? 1 : 2);
  return e._dir || 0;
}
let LGR = null, LGS = null; const LGC = 64;   // TEMPO: Lampen-Raster (64 Welt-Punkte), neu wenn LIGHTS neu ist
// 31-PERF3: Raster in Häppchen – neues LIGHTS → neues Raster stückweise (LGN, je Bild höchstens LGB Lampen, lgrStep einmal je Bild);
// bis es fertig ist, gilt das alte Raster (es enthält Lampen-Objekte statt Nummern, bleibt also gültig). Reihenfolge je Zelle = LIGHTS-Reihenfolge (wie vorher).
let LGN = null, LGI = 0, LGT = null; const LGB = 500, LNO = [];
function lgrStep(all) {
  if (LGS === LIGHTS && !LGN) return;
  if (LGT !== LIGHTS || !LGN) { LGT = LIGHTS; LGN = new Map(); LGI = 0; }
  const n = LGR && !all ? Math.min(LIGHTS.length, LGI + LGB) : LIGHTS.length;
  for (; LGI < n; LGI++) { const L = LIGHTS[LGI], R = L.r + 16; for (let cy = Math.floor((L.Y - R) / LGC); cy <= Math.floor((L.Y + R) / LGC); cy++) for (let cx = Math.floor((L.X - R) / LGC); cx <= Math.floor((L.X + R) / LGC); cx++) { const k = (cy + 1000) * 4096 + cx + 1000; let a = LGN.get(k); if (!a) LGN.set(k, a = []); a.push(L); } }
  if (LGI >= LIGHTS.length) { LGR = LGN; LGS = LIGHTS; LGN = null; }
}
function lightsNear(X, Y, pad) {
  if (pad > 16) { const out = []; for (const L of LIGHTS) if (Math.abs(L.X - X) < L.r + pad && Math.abs(L.Y - Y) < L.r + pad) out.push(L); return out; }
  const out = LNO; out.length = 0;   // 31-PERF3: eine wiederverwendete Liste (nur drawChar ruft hier, nutzt sie sofort)
  if (!LGR) lgrStep(true);
  const a = LGR.get((Math.floor(Y / LGC) + 1000) * 4096 + Math.floor(X / LGC) + 1000); if (!a) return out;
  for (const L of a) { if (Math.abs(L.X - X) < L.r + pad && Math.abs(L.Y - Y) < L.r + pad) out.push(L); } return out; }
const PROF = {}, PRAW = {}, RIP = new Float32Array(63); let F = null;   // 31-PERF: PRAW = Rohwerte des letzten Bildes (Prüfskripte) // Lichtwerte des aktuellen Bildes
// Ersatz-Figur, falls die Figuren-Grafik (PEOPLEART) fehlt: schlichte Gestalt in den Farben der Person
const fbFig = {};
function fallbackFig(e, fr) {
  const L = e.look || {}, key = (L.color || '') + '|' + (L.hair ? L.hair.color : '') + '|' + (e.age < 14 ? 1 : 0) + '|' + (fr & 1); if (fbFig[key]) return fbFig[key];
  const COL = { schwarz: '#2a2a30', violett: '#6a4a90', weinrot: '#7a2a3a', pink: '#e070a0', cyan: '#50c0d0', neongelb: '#d8e050', orange: '#d88040', braun: '#7a5a3e', blau: '#4a6aa0', mint: '#8ad0b0', creme: '#e8dcc0', senf: '#c8a040', grau: '#8a8a90', hellblau: '#90b8e0', gruen: '#5a8a4a', flieder: '#b8a0d0', beige: '#d0c0a0', koralle: '#e88070', weiss: '#f0f0f0', gold: '#d8b048', rot: '#c84038', gelb: '#e0c040', tuerkis: '#40b0a8' };
  const HC = { schwarz: '#1a1a1e', braun: '#5a3a22', dunkelblond: '#9a7a48', blond: '#d8c070', rot: '#a8482a', grau: '#9a9a9a', weiss: '#e8e8e8', silber: '#c0c4c8' };
  const kid = e.age < 14, w = 10, h = kid ? 15 : 19, n = w * h, s = { w, h, ax: 5, ay: h - 1, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), a: new Float32Array(n), spec: new Float32Array(n) };
  const top = lin(COL[L.color] || '#8a8a90'), hair = lin(HC[L.hair && L.hair.color] || '#5a3a22'), skin = lin('#e8b890'), leg = lin('#3a4a6a'), hd = kid ? 5 : 6, bob = fr & 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const yy = y + bob * (y < h - 4 ? 0 : 0), dx = x + 0.5 - 5; let c = null;
    if (yy < hd) { if (Math.hypot(dx, yy + 0.5 - hd / 2) < hd / 2 + 0.2) c = yy < 2 ? hair : skin; }
    else if (yy < h - 5) { if (Math.abs(dx) < 3.2) c = top; }
    else if (Math.abs(dx) < 2.6 && (Math.abs(dx) > 0.6 || yy < h - 3) && !(bob && yy === h - 1 && dx < 0)) c = leg;
    if (!c) continue; const i = y * w + x; s.alb.set(c, i * 3); s.nrm[i * 3] = dx / 4; s.nrm[i * 3 + 1] = 0.7; s.nrm[i * 3 + 2] = 0.4; s.a[i] = 1; s.spec[i] = 0.1;
  }
  return fbFig[key] = s;
}
// Bild einer Figur: Geist aus CHARS, Leute aus PEOPLEART.make(look) (4 Richtungen × 4 Laufbilder + idle + talk)
function figFrame(e, dir, fr) {
  if (e.kind === 'ghost') return window.CHARS ? CHARS.get('ghost', fr, dir) : null;
  const PA = window.PEOPLEART; if (!PA || !PA.make) return fallbackFig(e, e.moving ? fr : 0);
  const lk = PEOPLE.lookNow(e); let fig = e._fig; if ((!fig || e._figL !== lk || e._sl2k !== e._sl2) && !(fig && e._spr && figMkT > 1.5 && !FOTOR)) { const tm = performance.now(); /* 31-PERF4: Aussehenswechsel (Nacht, Regen: alle zugleich) mit Budget – wer schon ein Bild hat, wechselt nach 1,5 ms in den nächsten Bildern */ try { fig = PA.make(lk); if (e._sl2 && window.SLART2 && !(lk.__akt && lk.__akt.pl) /* 75-LEBEN: beim Schwimmen, Sitzen, Fahren ohne Schulranzen */) fig = SLART2.figur(lk, e._sl2) || fig; } catch (er) { fig = null; } e._fig = fig; e._figL = lk; e._sl2k = e._sl2; figMkT += performance.now() - tm; }
  if (!fig) return fallbackFig(e, e.moving ? fr : 0);   // STADTLEBEN2 S3: Hand-Requisite (PRUEF26: Code war hinter //)
  const state = e.talkT > 0 ? 'talk' : e.moving ? 'walk' : 'idle';
  // Bilder entstehen erst bei Bedarf und kosten Rechenzeit: höchstens 1 neues Bild pro Frame, sonst kurz das letzte Bild der Person zeigen
  // 31-PERF3: „schon erzeugt?“ und das fertige Bild je Figur-Objekt merken (fd/fs, Platz = Zustand·Richtung·Schritt) – spart je Figur und Bild den langen Schlüssel-Text (fig.key = ganzes Aussehen) und die Set-Suche; get() von PEOPLEART/SLART2 merkt sich seine Bilder selbst, Ergebnis gleich
  const fi = (state === 'walk' ? 0 : state === 'idle' ? 16 : 32) + (dir & 3) * 4 + (fr & 3); let fd = fig._d31; if (!fd) { fd = new Uint8Array(48); fig._d31 = fd; fig._s31 = []; }
  if (!fd[fi]) { const gk = (fig.key || '') + '|' + state + dir + (state === 'walk' ? fr : 0);
    if (!figDone.has(gk)) { if (figBudget < 1 && e._spr && !FOTOR) return e._spr; figBudget = 0; figDone.add(gk); } fd[fi] = 1; }
  { const c = fig._s31 && fig._s31[fi]; if (c) return e._spr = c; }
  let sp = null;
  try {
    if (typeof fig.get === 'function') sp = state === 'walk' ? fig.get(fr, dir) : (fig.get(state, dir, fr) || fig.get(0, dir));
    else if (typeof fig.frame === 'function') sp = fig.frame(state === 'walk' ? fr : state, dir);
    else { const pick = v => Array.isArray(v) ? (Array.isArray(v[dir]) ? v[dir][fr & 3] || v[dir][0] : v[dir] || v[0]) : v; sp = state !== 'walk' && fig[state] ? pick(fig[state]) : pick(fig.walk || fig.frames || fig.dirs || fig); }
    if (sp && sp.alb === undefined && Array.isArray(sp)) sp = sp[0];
  } catch (er) { sp = null; }
  if (sp && sp.alb && !sp._nk) sp._nk = [fig, state, dir, state === 'walk' ? fr : 0];   // NAH: welches Bild das ist (für die feine Figur)
  if (sp && sp.alb && typeof fig.get === 'function' && fig._s31) fig._s31[fi] = sp;   // 31-PERF3
  return e._spr = sp && sp.alb ? sp : fallbackFig(e, e.moving ? fr : 0);
}
const figDone = new Set(); let figBudget = 1, figMkT = 0;   /* 31-PERF4: figMkT = ms für Aussehenswechsel in diesem Bild */
const NOL = []; let LTMP = new Float32Array(56);
let RQ = null;   /* 46-REIHE: solange gesetzt, werden Figuren und Dinge nur gesammelt; reiheMalen() zeichnet sie von hinten nach vorne */
function reiheMalen(cx, cy) { const Q = RQ; RQ = null; if (!Q) return; const L = Q.fertig(); VIEW.reihe = L;   /* für Prüfskripte */
  for (const o of L) { if (o.art === 2) drawChar(o.e, cx, cy); else if (o.art === 0) drawSpriteFast(o.sp, o.bx, o.by, cx, cy, o.occ); else if (o.art === 3) o.fn(); else { if (NAHQ && o.l > 0 && o.alpha > 0.4) NAHQ.push(null, o.sp, o.bx - cx, o.by - cy, o.occ == null ? 1e9 : o.occ, -1); /* −1 = nur im normalen Bild (durchscheinend) */ drawSpriteLit(o.sp, o.bx, o.by, o.alpha, cx, cy, o.occ); } } }
/* 61-FIGUR: Sonne und Himmelslicht der ganzen Figur hingen an EINEM (verrauschten) Bodenpunkt – sie flackerte beim Gehen durch Schatten. Jetzt Mittel aus 5 × 5 Punkten um die Füße; die Stufe (0–6) wechselt
   erst, wenn der Wert mehr als 0,6 Stufen vom gemerkten entfernt ist. Verdeckt ein Haus oder Baum den Boden (KIND 2), bleibt der gemerkte Wert – sonst käme das Licht vom Dach davor. */
const FLI = new WeakMap(); function figLicht(e, fwi) {
  let m = FLI.get(e), a = -1, b = 6; if (fwi > 2 * W + 2 && fwi < N - 2 * W - 2) { let p = 0, q = 0, n = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const i = fwi + y * W + x, k = KIND[i]; if (!k || k === 2) continue; p += SUNB[i]; q += SKY[i]; n++; } if (n > 7 || (n && !m)) { a = clamp(p / n / (255 * SUN[2] * 0.95), 0, 1) * 6; b = q / n / 255 * 6; } }
  if (!m) { m = a < 0 ? [6, 6] : [Math.round(a), Math.round(b)]; if (a >= 0) FLI.set(e, m); } else if (a >= 0) { if (Math.abs(a - m[0]) > 0.6) m[0] = Math.round(a); if (Math.abs(b - m[1]) > 0.6) m[1] = Math.round(b); } return m; }
/* Schräge Wege: x runden, y in festen 2:1-Schritten daraus ableiten – gleichmäßige Treppe statt getrennt springender Achsen. laengsX: bewegt sich entlang der X-Achse (sonst Y). Welt-Bildpunkte */
const TRP = [0, 0]; function treppe(X, Y, laengsX) { const u = Math.round(X - Y); TRP[0] = OX + u; TRP[1] = OY + (laengsX ? Math.round(Y) + Math.floor(u / 2) : Math.round(X) + Math.floor(-u / 2)); return TRP; }
function drawChar(e, cx, cy) {
  if (RQ) { RQ.figur(e); return; }   /* 46-REIHE */
  const knocked = false, dir = dirOf(e), fr = Math.floor(e.anim) & 3, ealpha = e.kind === 'ghost' ? Math.max(0, e.a) : 1;
  const sp = figFrame(e, dir, fr); if (!sp) return;
  const X = e.x, Y = e.y - 3, sxW = OX + X - Y, syW = OY + (X + Y) / 2 - (e.lift || 0);   /* SPORT: lift = Sitzhöhe (erste Reihe) */
  treppe(X, Y, dir === 0 || dir === 3); const sxR = TRP[0], syR = TRP[1] - Math.round(e.lift || 0);   /* 61-FIGUR */
  let fx = sxR - cx - sp.ax, fy = syR - cy - sp.ay;
  if (e.lunge > 0) { const d = dir; fx += d === 0 || d === 2 ? 2 : -2; fy += d < 2 ? 1 : -1; }
  if (fx > VW || fy > VH || fx + sp.w < 0 || fy + sp.h < 0) { if (NAHQ && window.NAH && NAH.want && e.kind !== 'ghost') NAH.want(sp, fx, fy); return; }   // 31-HDFIG: knapp außerhalb schon fein vorbereiten (kommt die Person ins Bild, ist sie gleich HD)
  const feetD = X + Y + (e._pz || 0) /* 75-LEBEN: auf Rampe und Sitzreihe */, fwi = Math.round(syW) * W + Math.round(sxW); if (NAHQ) NAHQ.push(e, sp, fx, fy, feetD, fwi);   // NAH
  const gb = fwi > 0 && fwi < N && KIND[fwi] !== 0;   /* 48-FEHLER: Boden noch nicht gebacken → volles Licht statt schwarzer Figur */
  const LI = gb ? figLicht(e, fwi) : null, sunVis = LI ? LI[0] / 6 : 1, ao = LI ? LI[1] / 6 : 1;   /* 61-FIGUR */
  // Schatten am Boden (bei Sonne leicht nach rechts versetzt)
  const ghost = e.kind === 'ghost', shw = Math.max(4, sp.w * 0.32), shh = shw * 0.45, so = F.day * 2;
  if (!window.GQ || GQ.shadow !== false) {   // GRAFIK: Figuren-Schatten   // 31-PERF3: Form fertig aus shadowT (gleiche Punkte, gleiche Werte, gleiche Reihenfolge)
    figShadow(shadowT(shw, shh, so, ghost), sxR - cx, syR - cy);
  }
  let Ls = F.lamp > 0.12 && !(window.GQ && GQ.charLights === false) ? lightsNear(X, Y, 12) : NOL; /* GRAFIK */   // 31-PERF3: Vorprüfung „reicht keine Lampe?“ entfällt – unten zählen ohnehin nur Lampen mit Wirkung (att > 0)
  const lamp = F.lamp, amb = F.amb, sun = F.sun, ek = F.emiK;
  const alb = sp.alb, nrm = sp.nrm, emi = sp.emi, al = sp.a, spec = sp.spec, w = sp.w, h = sp.h;
  // Ohne Lampen in der Nähe: fertig beleuchtete Farben je Bild zwischenspeichern (neu nur, wenn sich Licht/Schatten merklich ändern)
  // 31-PERF3: Lampen ohne Wirkung (att 0) gar nicht erst in die Liste (trugen nichts bei) → nL = wirksame Lampen
  const nL = Ls.length ? figLamps(Ls, X, Y, lamp) : 0;
  // Lampen: Abstand und Richtung einmal je Figur (statt je Bildpunkt) – die Figur ist viel kleiner als der Lichtkreis
  // (figLamps: Abstand und Richtung einmal je Figur, nur wirksame Lampen)
  // 31-PERF3: Figuren-Atlas (faOf/faLit): nur die deckenden Punkte, beleuchtete Farben je Lichtstand + Sonnen-/Himmelsstufe in mehreren Plätzen
  const sq = Math.round(sunVis * 6), aq = Math.round(ao * 6), fa = faOf(sp), lc = faLit(sp, fa, F.ver * 64 + sq * 8 + aq, sq, aq);
  // 31-PERF3: Bildpunkte in eigenen kleinen Funktionen (ohne / mit Lampen) – laufen so deutlich schneller als mitten in drawChar; Rechnung und Reihenfolge wie vorher
  const inside = fx >= 0 && fy >= 0 && fx + w <= VW && fy + h <= VH;
  if (!NAHQ && !ghost && RAND47 && fx > 0 && fy > 0 && fx + w < VW - 1 && fy + h < VH - 1) figRand(fx, fy, cx, cy, feetD, fa, sp.ay, h);   /* 47-MASS: kleine Figuren in der weiten Ansicht (ohne feine Ebene) mit dünnem dunklem Rand – bleiben erkennbar */
  if (nL) figPxL(fx, fy, cx, cy, feetD, ealpha, inside, fa, lc, sp.ay, h, nL, LTMP, sp.nrm, sp.alb, sp.spec);
  else figPx0(fx, fy, cx, cy, feetD, ealpha, inside, fa, lc, sp.ay, h);
}
const RAND47 = !!(window.PEOPLEART && PEOPLEART.figPx < 9.5), RK47 = 0.6;
function figRand(fx, fy, cx, cy, feetD, f, ay, h) {   /* 47-MASS: je Zeile der Punkt links und rechts neben der Figur, dazu die Zeile über dem Kopf – jeder Rand-Punkt genau einmal abgedunkelt */
  const FX = f.PX, RS = f.RS, R = fR, G = fG, B = fB, Wd = W, vw = VW; let top = -1;
  const dk = (vx, vy, D3) => { const wi = (vy + cy) * Wd + cx + vx; if (KIND[wi] === 2 && DEP[wi] > D3) return; const o = vy * vw + vx; R[o] *= RK47; G[o] *= RK47; B[o] *= RK47; };
  for (let py = 0; py < h; py++) { const i0 = RS[py], i1 = RS[py + 1]; if (i0 === i1) continue; const vy = fy + py, D3 = feetD + (ay - py) + 3, xa = FX[i0], xb = FX[i1 - 1];
    if (top < 0) { top = py; for (let x = xa; x <= xb; x++) dk(fx + x, vy - 1, D3); }
    dk(fx + xa - 1, vy, D3); dk(fx + xb + 1, vy, D3); }
}
// Zeile für Zeile, nur über die deckenden Punkte der Zeile (RS); deckend (a = 1): fR·0 + r·1 = r (bitgleich)
function figPx0(fx, fy, cx, cy, feetD, ealpha, inside, f, lc, ay, h) {
  const FX = f.PX, RS = f.RS, A = f.A, R = fR, G = fG, B = fB, Wd = W, vw = VW, vh = VH;
  for (let py = 0; py < h; py++) {
    const i0 = RS[py], i1 = RS[py + 1]; if (i0 === i1) continue;
    const vy = fy + py; if (vy < 0 || vy >= vh) continue; const Dc = feetD + (ay - py), D3 = Dc + 3, wrow = (vy + cy) * Wd + cx, orow = vy * vw; const zq = SZq, zc = ay - py < 1 ? 1 : ay - py < 4 ? 2 : ay - py < 7 ? 3 : 4;   /* 36-GRAFIK */
    for (let i = i0; i < i1; i++) {
      const a = A[i] * ealpha; if (a <= 0.02) continue; const vx = fx + FX[i]; if (!inside && (vx < 0 || vx >= vw)) continue;
      const wi = wrow + vx; if (KIND[wi] === 2 && DEP[wi] > D3) continue;
      const i3 = i * 3, o = orow + vx, r = lc[i3], g = lc[i3 + 1], b = lc[i3 + 2]; if (zq) zq[o] = zc;
      if (a === 1) { R[o] = r; G[o] = g; B[o] = b; } else { R[o] = R[o] * (1 - a) + r * a; G[o] = G[o] * (1 - a) + g * a; B[o] = B[o] * (1 - a) + b * a; }
    }
  }
}
function figPxL(fx, fy, cx, cy, feetD, ealpha, inside, f, lc, ay, h, nL, LT, nrm, alb, spec) {
  const FJ = f.J, FX = f.PX, RS = f.RS, A = f.A, R = fR, G = fG, B = fB, Wd = W, vw = VW, vh = VH, k7e = nL * 7;
  for (let py = 0; py < h; py++) {
    const i0 = RS[py], i1 = RS[py + 1]; if (i0 === i1) continue;
    const vy = fy + py; if (vy < 0 || vy >= vh) continue; const Dc = feetD + (ay - py), D3 = Dc + 3, wrow = (vy + cy) * Wd + cx, orow = vy * vw; const zq = SZq, zc = ay - py < 1 ? 1 : ay - py < 4 ? 2 : ay - py < 7 ? 3 : 4;   /* 36-GRAFIK */
    for (let i = i0; i < i1; i++) {
      const a = A[i] * ealpha; if (a <= 0.02) continue; const vx = fx + FX[i]; if (!inside && (vx < 0 || vx >= vw)) continue;
      const wi = wrow + vx; if (KIND[wi] === 2 && DEP[wi] > D3) continue;
      const i3 = i * 3, o = orow + vx; let r = lc[i3], g = lc[i3 + 1], b = lc[i3 + 2]; if (zq) zq[o] = zc;
      const j = FJ[i], j3 = j * 3, nx = nrm[j3], ny = nrm[j3 + 1], nz = nrm[j3 + 2], wx = (nx + ny) * SQ, wy = (ny - nx) * SQ; let lr = 0, lg = 0, lb = 0, hs = 0;
      for (let k7 = 0; k7 < k7e; k7 += 7) { const at = LT[k7 + 3], d0 = wx * LT[k7] + wy * LT[k7 + 1] + nz * LT[k7 + 2], n2 = (d0 > 0 ? d0 : 0) * 0.75 + 0.25; lr += LT[k7 + 4] * n2; lg += LT[k7 + 5] * n2; lb += LT[k7 + 6] * n2; hs += at * n2 * n2; }
      const hl = spec[j] * hs * 0.5; r += alb[j3] * lr + hl; g += alb[j3 + 1] * lg + hl; b += alb[j3 + 2] * lb + hl;
      if (a === 1) { R[o] = r; G[o] = g; B[o] = b; } else { R[o] = R[o] * (1 - a) + r * a; G[o] = G[o] * (1 - a) + g * a; B[o] = B[o] * (1 - a) + b * a; }
    }
  }
}
// 31-PERF3: Figuren-Atlas. Je Figuren-Bild (Aussehen + Pose + Richtung + Schritt = ein sp, unveränderlich) einmal die Liste der deckenden Punkte (J, PX, Zeilen-Anfänge RS).
// Beleuchtete Farben ohne Lampen je Lichtstand (F.ver) + Sonnen-/Himmelsstufe (je 7 Stufen) in bis zu FA_S Plätzen je Bild (vorher 1 Platz → Hin-und-her,
// wenn Leute mit gleichem Bild in Sonne und Schatten stehen). Alle Plätze zusammen höchstens FA.cap Werte (≈ 12 MB), die am längsten unbenutzten fliegen raus (LRU, faTrim).
// Lichtwechsel: je Bild werden höchstens FA.BUD Punkte neu beleuchtet; wer warten muss, zeigt so lange den letzten Lichtschritt (gleiche Sonnenstufe, ≤ 4 Schritte alt)
// → die Spitze (alle Figuren auf einmal, bis 37 ms) verteilt sich auf wenige Bilder. Gleiche Formeln wie vorher (Float32 wie vorher).
const FA = { used: 0, cap: 3e6, all: new Set(), fr: 0, bud: 0, BUD: 3500, n: 0, stale: 0, ev: 0 }, FA_S = 4;
function faOf(sp) {
  let f = sp._fa; if (f) return f;
  const w = sp.w, h = sp.h, al = sp.a; let m = 0; for (let j = 0, n = w * h; j < n; j++) if (al[j] > 0.02) m++;
  f = { J: new Uint32Array(m), PX: new Uint16Array(m), RS: new Uint32Array(h + 1), A: new Float32Array(m), m, s: [] }; m = 0;
  for (let py = 0; py < h; py++) { f.RS[py] = m; for (let px = 0; px < w; px++) { const j = py * w + px; if (al[j] > 0.02) { f.J[m] = j; f.PX[m] = px; f.A[m] = al[j]; m++; } } } f.RS[h] = m;
  return sp._fa = f;
}
function faLit(sp, f, lk, sq, aq) {
  const S = f.s, lo = lk % 64; let old = null, lru = null, nw = null;
  for (let q = 0; q < S.length; q++) { const s = S[q]; if (s.k === lk) { s.t = FA.fr; return s.c; } if (s.k % 64 === lo && (!old || s.k > old.k)) old = s; if (!lru || s.t < lru.t) lru = s; if (!nw || s.k > nw.k) nw = s; }
  if (old && FA.bud <= 0 && lk - old.k <= 256) { old.t = FA.fr; FA.stale++; return old.c; }
  if (nw && FA.bud <= 0 && lk - nw.k >= 64 && lk - nw.k <= 320) { nw.t = FA.fr; FA.stale++; return nw.c; }   /* 31-PERF4: Lichtwechsel mit anderer Sonnenstufe (Abend, Sprung Tag→Nacht): Budget aufgebraucht → kurz der jüngste ältere Lichtstand (nur bei neuem Lichtstand, nicht beim Gang Sonne→Schatten) */
  let s = old || (S.length < FA_S ? null : lru);
  if (!s) { s = { k: -1, t: 0, c: new Float32Array(f.m * 3) }; S.push(s); FA.used += f.m * 3; FA.all.add(sp); }
  s.k = lk; s.t = FA.fr; FA.bud -= f.m; FA.n++;
  const c = s.c, sv = sq / 6, a0 = aq / 6, J = f.J, alb = sp.alb, nrm = sp.nrm, emi = sp.emi, spec = sp.spec, amb = F.amb, sun = F.sun, ek = F.emiK, si = F.sunI;
  for (let i = 0, m = f.m; i < m; i++) {
    const j = J[i], j3 = j * 3, i3 = i * 3, nx = nrm[j3], ny = nrm[j3 + 1], nz = nrm[j3 + 2], wx = (nx + ny) * SQ, wy = (ny - nx) * SQ;
    const nl = wx * SUN[0] + wy * SUN[1] + nz * SUN[2], sd = Math.max(0, (nl + 0.3) / 1.3) * sv, sk = (0.62 + 0.38 * Math.max(0, nz)) * a0;
    const hl = spec[j] * Math.pow(Math.max(0, nl), 12) * sv * si * 0.6;
    c[i3] = alb[j3] * (amb[0] * sk + sun[0] * sd) + emi[j3] * ek + hl; c[i3 + 1] = alb[j3 + 1] * (amb[1] * sk + sun[1] * sd) + emi[j3 + 1] * ek + hl; c[i3 + 2] = alb[j3 + 2] * (amb[2] * sk + sun[2] * sd) + emi[j3 + 2] * ek + hl;
  }
  return c;
}
// einmal je Bild (vor den Figuren): Zähler, Budget, Speicher-Deckel
function faFrame() {
  FA.fr++; FA.bud = FA.BUD;
  if (FA.used <= FA.cap) return;
  const L = []; for (const sp of FA.all) for (const s of sp._fa.s) L.push(s.t);
  L.sort((a, b) => a - b); const cut = L[Math.floor(L.length * 0.3)];
  for (const sp of FA.all) { const f = sp._fa, S = f.s; for (let q = S.length - 1; q >= 0; q--) if (S[q].t <= cut && S[q].t < FA.fr - 1) { FA.used -= f.m * 3; S.splice(q, 1); FA.ev++; } if (!S.length) FA.all.delete(sp); }
}
function figLamps(Ls, X, Y, lamp) { let nL = 0;
  if (LTMP.length < Ls.length * 7) LTMP = new Float32Array(Ls.length * 7 + 28); for (let k = 0; k < Ls.length; k++) { const L = Ls[k], dx = L.X - X, dy = L.Y - Y; if (dx * dx + dy * dy > L.r * L.r * 1.000001) continue; /* 31-PERF3: sicher außer Reichweite (att wäre 0) – ohne das langsame Math.hypot */ const dz = L.Z - 8, dist = Math.hypot(dx, dy, dz) || 1, att = dist > L.r ? 0 : (1 - dist / L.r) ** 2 * lamp, k7 = nL * 7; LTMP[k7 + 3] = att; if (!(LTMP[k7 + 3] > 0)) continue; LTMP[k7] = dx / dist; LTMP[k7 + 1] = dy / dist; LTMP[k7 + 2] = dz / dist; LTMP[k7 + 4] = L.c[0] * att; LTMP[k7 + 5] = L.c[1] * att; LTMP[k7 + 6] = L.c[2] * att; nL++; }
  return nL;
}
function figShadow(T, bx, by) {
  const TX = T.x, TY = T.y, TK = T.k, R = fR, G = fG, B = fB, vw = VW, vh = VH;
  for (let q = 0, n = T.n; q < n; q++) { const vx = bx + TX[q], vy = by + TY[q]; if (vx < 0 || vy < 0 || vx >= vw || vy >= vh) continue; const o = vy * vw + vx, k = TK[q]; R[o] *= k; G[o] *= k; B[o] *= k; }
}
// 31-PERF3: Schatten-Form je Größe (shw) und Geist/Person – gleiche Rechnung wie vorher, nur einmal statt je Figur und Bild; neu, wenn sich der Sonnen-Versatz so ändert
const SHT = new Map(); let shtSo = NaN;
function shadowT(shw, shh, so, ghost) {
  if (so !== shtSo) { SHT.clear(); shtSo = so; }
  const key = ghost ? -shw : shw; let T = SHT.get(key); if (T) return T;
  const xs = [], ys = [], ks = [];
  for (let y = -Math.ceil(shh); y <= Math.ceil(shh); y++) for (let x = -Math.ceil(shw) - 2; x <= Math.ceil(shw) + 2; x++) {
    const q = ((x - so) / shw) ** 2 + (y / shh) ** 2; if (q > 1) continue;
    xs.push(x); ys.push(y); ks.push(1 - (ghost ? 0.22 : 0.42) * (1 - q * 0.6));
  }
  T = { n: xs.length, x: Int16Array.from(xs), y: Int16Array.from(ys), k: Float64Array.from(ks) }; SHT.set(key, T); return T;
}
// Vorschau-Bild eines Modells (ohne Schatten) beleuchtet ins Bild legen
function drawSpriteLit(sp, bx, by, alpha, cx, cy, occD, h) {
  if (RQ) { RQ.bild(1, sp, bx, by, alpha, occD, h); return; }   /* 46-REIHE */
  const amb = F.amb, sun = F.sun, lamp = F.lamp;
  for (let y = 0; y < sp.h; y++) { const vy = by + y - cy; if (vy < 0 || vy >= VH) continue; for (let x = 0; x < sp.w; x++) {
    const k = y * sp.w + x; if (sp.dep[k] < -1e8) continue; const vx = bx + x - cx; if (vx < 0 || vx >= VW) continue;
    if (occD !== undefined) { const wi = (vy + cy) * W + vx + cx; if (KIND[wi] === 2 && DEP[wi] > occD + 3) continue; }   // fahrende Dinge verschwinden hinter Häusern
    const k3 = k * 3, nx = sp.nrm[k3], ny = sp.nrm[k3 + 1], nz = sp.nrm[k3 + 2], nl = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), sk = 0.55 + 0.45 * nz;
    const l0 = amb[0] * sk + sun[0] * nl + lamp * 0.25, l1 = amb[1] * sk + sun[1] * nl + lamp * 0.2, l2 = amb[2] * sk + sun[2] * nl + lamp * 0.15;
    const o = vy * VW + vx, r = sp.alb[k3] * l0 + sp.emi[k3] * F.emiK, g = sp.alb[k3 + 1] * l1 + sp.emi[k3 + 1] * F.emiK, b = sp.alb[k3 + 2] * l2 + sp.emi[k3 + 2] * F.emiK;
    fR[o] = fR[o] * (1 - alpha) + r * alpha; fG[o] = fG[o] * (1 - alpha) + g * alpha; fB[o] = fB[o] * (1 - alpha) + b * alpha; NOF[o] = 1; if (SZq && occD !== undefined) { const z = occD * 0.5 - (vy + cy - OY); SZq[o] = z < 1 ? 1 : z < 4 ? 2 : z < 7 ? 3 : 4; }   /* 36-GRAFIK */
  } }
}
// Autos/Lieferwagen: fertig beleuchtete Farben je Modell zwischenspeichern (neu nur, wenn sich das Tageslicht merklich ändert) – pro Bild wird dann nur noch kopiert
const litC = new WeakMap();
/* 49-TIEFE: Verdeckung durch Häuser, Laternen, Brücken je Bildpunkt statt mit einer Zahl fürs ganze Fahrzeug. Liefert die Grund-Tiefe g (Punkt k ist verdeckt, wenn DEP > g + dep[k] + TPX) oder NaN = alte Regel
   (Bilder ohne echte Tiefe, Fliegendes, Flaches). TPX lässt Brücken-Fahrbahn (1,2 hoch) und Rundung durch: im Zweifel ist das Fahrzeug zu sehen. */
const TPX = 4.2; function tiefGrund(sp, by, occD) { if (occD == null || occD >= 1e6 || !window.REIHE || !sp.dep) return NaN; const f = REIHE.form(sp); if (f.platt || f.flach) return NaN; const g = 2 * (by + sp.ay - OY); return Math.abs(occD - g - (f.x0 + f.x1 + f.y0 + f.y1) / 2) < 14 ? g + TPX : NaN; }
function drawSpriteFast(sp, bx, by, cx, cy, occD, h) {
  if (RQ) { RQ.bild(0, sp, bx, by, 1, occD, h); return; }   /* 46-REIHE */
  const key = ((F.amb[0] * 48) | 0) + ',' + ((F.amb[1] * 48) | 0) + ',' + ((F.amb[2] * 48) | 0) + ',' + ((F.sun[0] * 48) | 0) + ',' + ((F.sun[2] * 48) | 0) + ',' + ((F.lamp * 24) | 0) + ',' + ((F.emiK * 12) | 0); let c = litC.get(sp);
  if (!c || c.key !== key) { const n = sp.w * sp.h, buf = c ? c.buf : new Float32Array(n * 3), amb = F.amb, sun = F.sun, lamp = F.lamp; for (let k = 0; k < n; k++) { if (sp.dep[k] < -1e8) continue; const k3 = k * 3, nl = Math.max(0, sp.nrm[k3] * SUN[0] + sp.nrm[k3 + 1] * SUN[1] + sp.nrm[k3 + 2] * SUN[2]), sk = 0.55 + 0.45 * sp.nrm[k3 + 2]; buf[k3] = sp.alb[k3] * (amb[0] * sk + sun[0] * nl + lamp * 0.25) + sp.emi[k3] * F.emiK; buf[k3 + 1] = sp.alb[k3 + 1] * (amb[1] * sk + sun[1] * nl + lamp * 0.2) + sp.emi[k3 + 1] * F.emiK; buf[k3 + 2] = sp.alb[k3 + 2] * (amb[2] * sk + sun[2] * nl + lamp * 0.15) + sp.emi[k3 + 2] * F.emiK; } litC.set(sp, c = { key, buf }); }
  const buf = c.buf, y0 = Math.max(0, cy - by), y1 = Math.min(sp.h, VH + cy - by), x0 = Math.max(0, cx - bx), x1 = Math.min(sp.w, VW + cx - bx); if (NAHQ && y1 > y0 && x1 > x0) NAHQ.push(null, sp, bx - cx, by - cy, occD, 0);   // NAH
  const tg = tiefGrund(sp, by, occD), tp = tg === tg, dep = sp.dep;   /* 49-TIEFE */
  for (let y = y0; y < y1; y++) { const vy = by + y - cy, row = y * sp.w, wrow = (vy + cy) * W + bx; for (let x = x0; x < x1; x++) { const k = row + x; if (dep[k] < -1e8) continue; const wi = wrow + x; if (KIND[wi] === 2 && DEP[wi] > (tp ? tg + dep[k] : occD + 3)) continue; const o = vy * VW + bx + x - cx, k3 = k * 3; fR[o] = buf[k3]; fG[o] = buf[k3 + 1]; fB[o] = buf[k3 + 2]; NOF[o] = 1; if (SZq) { const z = occD * 0.5 - (vy + cy - OY); SZq[o] = z < 1 ? 1 : z < 4 ? 2 : z < 7 ? 3 : 4; } /* 36-GRAFIK */ } }
}
// Raute einer Kachel einfärben (Bau-Vorschau)
function tintTile(tx, ty, col, k, cx, cy, outline) {
  const [sx, sy] = toScreen(tx * 16, ty * 16); const X0 = Math.round(sx - cx), Y0 = Math.round(sy - cy);
  for (let y = 0; y <= 16; y++) for (let x = -16; x <= 16; x++) {
    const q = Math.abs(x) / 16 + Math.abs(y - 8) / 8; if (q > 1.02) continue; const vx = X0 + x, vy = Y0 + y; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue;
    if (outline >= 2 && KIND[(vy + cy) * W + cx + vx] === 2) continue;   // nur den Boden färben, Häuser und Bäume bleiben frei
    const o = vy * VW + vx, edge = q > 0.86, kk = outline === 2 ? k : edge ? Math.min(1, k * 2.2) : k; if ((outline === true || outline === 3) && !edge) continue;
    fR[o] = fR[o] * (1 - kk) + col[0] * kk; fG[o] = fG[o] * (1 - kk) + col[1] * kk; fB[o] = fB[o] * (1 - kk) + col[2] * kk; NOF[o] = 1;
  }
}

// ---------- Effekt-Partikel (nur Darstellung) ----------
let vparts = [], drops = [], flakes = [];   // 28-WINTER: flakes
/* 61-RAUCH: ruhiger Rauch. Früher bis zu 5 kleine, gerasterte Tupfer je Sekunde und Schornstein an zufälliger Stelle – das flimmerte und war im HD-Bild klotzig. Jetzt steigt im festen Takt selten ein rundes
   Wölkchen auf, wandert langsam in eine Richtung, wächst und verweht. Der Rand ist halbdurchsichtig und das Bild wird weich verschoben: kein Punkt springt an oder aus.
   Gezeichnet mit den Anzeigen (overlays), also in der Feinheit der jeweiligen Ebene (1, 2 oder 4 Punkte je Spielpunkt), aus acht fertigen Bildern. Kostet je Wölkchen ein drawImage. */
const ZUG = new Map(); function zug61(s, X, Y, dt, alle) { const k = s.tx * 16 + X + (s.ty * 16 + Y) * 65536; let e = ZUG.get(k); if (e === undefined) { if (ZUG.size > 3000) ZUG.clear(); e = ((k * 0.61803) % 1) * alle; } e -= dt; const ja = e <= 0; if (ja) { e += alle; if (e < 0) e = alle; } ZUG.set(k, e); return ja; }
const RAU = { i: null, n: 0, t: 0, l: [], z: 0, key: '', css: [], b: [] }, RN = 24, RG = 15;   /* RN = halbe Bildgröße, RG = Halbmesser des Wölkchens im fertigen Bild */
const RBALL = [[[0, 0, 0.78], [0.62, 0.2, 0.52], [-0.6, 0.24, 0.5], [0.16, -0.42, 0.52]], [[0, 0, 0.76], [-0.62, 0.12, 0.54], [0.58, 0.3, 0.46], [-0.2, -0.44, 0.5]], [[0, 0.04, 0.8], [0.56, -0.16, 0.5], [-0.58, 0.26, 0.48], [-0.1, -0.4, 0.48]], [[0, 0, 0.78], [-0.56, -0.14, 0.5], [0.6, 0.24, 0.5], [0.24, 0.34, 0.5]]];
function rauchBild(form, g) { let c = RAU.b[g * 4 + form]; if (c) return c; const m = RN * 2; c = document.createElement('canvas'); c.width = c.height = m; const x = c.getContext('2d'), im = x.createImageData(m, m), D = im.data, T = RAU.css, o3 = g * 3, st = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  for (let v = 0; v < m; v++) for (let u = 0; u < m; u++) { let d = -1e9, l = -9; for (const [a, b, q] of RBALL[form]) { const r = q * RG, dx = u + 0.5 - RN - a * RG, dy = (v + 0.5 - RN - b * RG) * 1.08, e = Math.sqrt(dx * dx + dy * dy), h = (-dx * 0.5 - dy) / r; if (r - e > d) d = r - e; if (e < r + 3 && h > l) l = h; }
    const al = st(-5, 4, d); if (al <= 0) continue; const w0 = 1 - st(-0.5, 0, l), w2 = st(0.25, 0.75, l), o = (v * m + u) * 4; for (let k = 0; k < 3; k++) D[o + k] = T[o3][k] * w0 + T[o3 + 1][k] * (1 - w0 - w2) + T[o3 + 2][k] * w2; D[o + 3] = 255 * al; }   /* jede Kugel des Wölkchens hat oben links Licht, weich in drei nahen Tönen */
  x.putImageData(im, 0, 0); RAU.b[g * 4 + form] = c; return c; }
function rauchMalen(cx, cy) { if (!F || !vparts.length || (window.GRAFIK36 && !G36.weltAn())) return; if (ctx === cvs0ctx && !OVR && !FOTOR && !window.ALBUM_SAUBER && window.NAH && NAH.alpha >= 1) return;   /* die feine Ebene deckt alles: dort wird er gezeichnet */
  const am = F.amb, su = F.sun, G = [0.62, 0.6, 0.58], C = [];
  for (let g = 0; g < 2; g++) for (let t = 0; t < 3; t++) { const ton = 0.25 + t * 0.25, q = (g ? 1.3 : 1.18) * (0.88 + ton * 0.24); C.push([0, 1, 2].map(k => TM[Math.min(8191, ((am[k] * 1.25 + su[k] * 0.1 + 0.012 + (am[k] * 0.24 + su[k] * 0.32 + 0.01) * ton) * G[k] * q * F.exp * 1024) | 0)] & 252)); }
  const key = C.join(); if (key !== RAU.key) { RAU.key = key; RAU.css = C; RAU.b.length = 0; }   /* Tageslicht hat sich merklich geändert: Bilder neu */
  const ga = ctx.globalAlpha, gs = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; for (const p of vparts) { if (p.k !== 'smoke' || p.fog) continue; const X = OX + p.x - p.y - cx, Y = OY + (p.x + p.y) / 2 - p.z - cy; if (X < -12 || Y < -12 || X > VW + 12 || Y > VH + 12) continue; if (p.f == null) p.f = RAU.z = (RAU.z + 1) & 3;
    const a = p.t / p.life, al = 0.72 * Math.min(1, a / 0.14) * Math.min(1, (1 - a) / 0.7) * (p.steam ? 0.8 : 1); if (al < 0.02) continue;
    const r = ((p.steam ? 1.6 : 1.8) + a * (p.steam ? 2.2 : 3.2)) * RN / RG; ctx.globalAlpha = al; ctx.drawImage(rauchBild(p.f, p.steam ? 1 : 0), X - r, Y - r, r * 2, r * 2); } ctx.globalAlpha = ga; ctx.imageSmoothingEnabled = gs; }
const KEINE = [];
function emitters(dt) {
  if (dt <= 0) return;
  const S = SIM.S, dark = F ? F.dark : 0;
  if (RAU.i !== inst || RAU.n !== inst.length || (RAU.t += dt) > 3) { RAU.t = 0; RAU.i = inst; RAU.n = inst.length; RAU.l = inst.filter(s => s.spr.smoke.length || s.spr.steam.length || s.spr.fogE.length); }
  const x0 = cam.x - VW * 0.4 - 40, x1 = cam.x + VW * 1.4 + 40, y0 = cam.y - VH * 0.3 - 20, y1 = cam.y + VH * 1.3 + 90;   /* 61-RAUCH: nur rund um den Ausschnitt (vorher für die ganze Stadt, bis zu 400 Teilchen) */
  for (const s of RAU.l) { { const X = OX + (s.tx - s.ty) * 16, Y = OY + (s.tx + s.ty) * 8; if (X < x0 || X > x1 || Y < y0 || Y > y1) continue; }
    const sp = s.spr; if (!sp.smoke.length && !sp.steam.length && !sp.fogE.length || (s.isB && BORN.has(s.ref))) continue;   // BAUMOMENT: kein Rauch während des Baus
    const busy = s.isB && s.ref.inside && s.ref.inside.length;
    for (const [X, Y, Z] of sp.smoke) if (zug61(s, X, Y, dt, busy ? 1.9 : 2.6)) vparts.push({ k: 'smoke', x: s.tx * 16 + X, y: s.ty * 16 + Y, z: Z, vx: 1.5, vy: -1, vz: 4, t: 0, life: 7, r: 2 });   /* 61-RAUCH */
    if (!(s.ref && s.ref.t === 'hof')) for (const [X, Y, Z] of sp.steam) if (zug61(s, X, Y, dt, busy ? 2.2 : 3)) vparts.push({ k: 'smoke', x: s.tx * 16 + X, y: s.ty * 16 + Y, z: Z, vx: 0.5, vy: 0, vz: 3, t: 0, life: 5, r: 3, steam: 1 });   /* 48: der Misthaufen am Hof dampft nicht mehr wie ein Schlot */
    for (const [X, Y, Z] of sp.fogE) if (Math.random() < dt * 0.8 /* 61-RAUCH: vorher 2 – da stutzte die Obergrenze von 400 Teilchen den Nebel */) vparts.push({ k: 'smoke', x: s.tx * 16 + X, y: s.ty * 16 + Y, z: Z, vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, vz: 2, t: 0, life: 3.6, r: 5, fog: 1, m: 0.35 /* dünner: sonst jetzt ein grauer Klecks */ });
  }
  if (window.K3FIN && K3FIN.nebel) K3FIN.nebel(vparts, dt);   // K3-P7 (K3ZUG): Nebelwand und Dampf des Abendzugs
  let nf = 0; for (const p of vparts) if (p.k === 'fly') nf++;
  if (dark > 0.4 && Math.random() < dt * 4 && nf < 26) {
    const [gx, gy] = screenToGround(cam.x + Math.random() * VW, cam.y + Math.random() * VH);
    const tx = Math.floor(gx / 16), ty = Math.floor(gy / 16);
    if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) vparts.push({ k: 'fly', x: gx, y: gy, z: 3 + Math.random() * 10, vx: 0, vy: 0, vz: 0, t: 0, life: 6 + Math.random() * 4, ph: Math.random() * 6 });
  }
  for (const p of vparts) {
    p.t += dt;
    if (p.k === 'smoke') { const w = 3 + Math.sin(SIM.clockT * 0.05) * 2; p.vx += (w - p.vx) * dt * 0.4; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz *= 1 - dt * 0.15; }
    else { p.vx += (Math.random() - 0.5) * 30 * dt; p.vy += (Math.random() - 0.5) * 30 * dt; p.vz += (Math.random() - 0.5) * 20 * dt; p.vx *= 0.97; p.vy *= 0.97; p.vz *= 0.95; p.x += p.vx * dt; p.y += p.vy * dt; p.z = clamp(p.z + p.vz * dt, 2, 18); }
  }
  vparts = vparts.filter(p => p.t < p.life);
  if (vparts.length > 400) vparts.splice(0, vparts.length - 400);
}

// ---------- Bild ----------
const TM = new Float32Array(8192); for (let i = 0; i < 8192; i++) TM[i] = 0; // Tonwert (x in 0..8) -> 0..255
for (let i = 0; i < 8192; i++) { const x = i / 1024; TM[i] = Math.min(254.2, 255 * Math.pow(1 - Math.exp(-x), 1 / 2.2)) + 0.8; }
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v / 16 - 0.5) * 1.6);
const hexLin = {}; const HX = h => hexLin[h] || (hexLin[h] = lin(h));
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const SNA = lin('#e6edf4'), ICE = lin('#b8d2de');   // 29-BOOTE: ICE   // 28-WINTER: Schnee (Albedo)
const MOON = lin('#7d93c8'), NOON = lin('#fff3e0'), WARMS = lin('#ffbe86'), AMBD = lin('#98a6b6'), AMBN = lin('#3a4c78'), FOGD = lin('#b8c4ce'), FOGN = lin('#2a3650'), LOCKD = lin('#9aa8b6'), LOCKN = lin('#1c2438'), BG = lin('#101814'), RAINC = lin('#7d8a96');
let ghost = null, tool = null, sel = null, paintHover = null, snapT = 0, lastT = 0, paused = false, uiHold = false, uiT = 0, fps = 0, fpsA = 0, fpsN = 0;
const halt = () => uiHold && !(window.ZUSAMMEN && ZUSAMMEN.zuzweit);   // 67-TEMPO: zu zweit hält ein offenes Fenster die Stadt nicht an
let lightSig = -1, lightVer = 0, skyT = 0, snowSky = 0;   // 28-WINTER: snowSky
let g36Sig = '';   /* 36-GRAFIK */
function frameLight() {
  const S = SIM.S, dl = SIM.dayLight(), dark = dl.dark, day = 1 - dark, warm = Math.max(dl.dusk, dl.dawn), rain = S.rainT > 0 ? 1 : 0, wet0 = S.wet || 0;
  // 28-WINTER: Schneefall = bedeckter Himmel (weich eingeblendet), liegender Schnee hellt das Umgebungslicht etwas auf; Stufe snowL (0–12) für die zwischengespeicherte Welt
  { const nt = performance.now(), fdt = Math.min(0.25, Math.max(0, (nt - skyT) / 1000)); skyT = nt; snowSky += ((S.snowT > 0 ? 1 : 0) - snowSky) * Math.min(1, fdt * 0.3); if (snowSky < 0.002) snowSky = 0; }
  const snowL = Math.round(Math.max(0, Math.min(1, S.snow || 0)) * 12), wet = Math.max(wet0, snowSky * 0.5), snowB = 1 + snowL * 0.009 * day;
  const rk = 1 - wet * 0.6;
  const sunI = (0.34 + day * 1.75) * rk;
  const sun = mix3(MOON, mix3(NOON, WARMS, warm * 0.85), Math.min(1, day * 1.3)).map(v => v * sunI);
  const amb = mix3(mix3(AMBN, AMBD, day), RAINC, wet * 0.45 * day).map(v => v * (0.85 + day * 0.1) * (1 - wet * 0.1) * snowB);   // 28-WINTER: snowB
  const lamp = 0.07 + dark * 1.05 + wet * 0.12 * (1 - dark), emiK = 0.32 + dark * 0.9;
  if (window.GRAFIK36 && G36.jzPruef() && bakeVer > 0 && !FOTOR) queueBake(0, 0, W - 1, H - 1, [0, 0, W - 1, H - 1], true);   /* 36-GRAFIK: Jahreszeit gewechselt → Boden einmal verteilt neu backen */
  if (window.GRAFIK36) { const g = G36.licht({ dark, day, warm, rain, wet, wet0, sun, amb, lamp, emiK, sunI, exp: 1.2 + dark * 0.55 + wet * 0.15, ver: 0, snowL, snowF: snowSky }, S.time);   /* 36-GRAFIK: Licht je Tageszeit; Schlüssel aus den neuen Werten */
    const ls = Math.round(g.sunI * 40) + Math.round(dark * 40) * 100 + Math.round(g.warm * 20) * 10000 + Math.round(wet * 10) * 1000000 + snowL * 100000000; if (ls !== lightSig || (g.g36k || '') !== g36Sig) { lightSig = ls; g36Sig = g.g36k || ''; lightVer++; } g.ver = lightVer; return g; }
  const lsig = Math.round(sunI * 40) + Math.round(dark * 40) * 100 + Math.round(warm * 20) * 10000 + Math.round(wet * 10) * 1000000 + snowL * 100000000; if (lsig !== lightSig) { lightSig = lsig; lightVer++; }
  return { dark, day, warm, rain, wet, wet0, sun, amb, lamp, emiK, sunI, exp: 1.2 + dark * 0.55 + wet * 0.15, ver: lightVer, snowL, snowF: snowSky };   // 28-WINTER: wet0 = echte Nässe (Pfützen), wet = auch Schnee-Himmel
}
// ---------- Übersicht: ganze Stadt aus einem Zwischenbild (nur bei Änderungen neu, in Scheiben), Leute als Punkte, Wolkenrand ----------
let ovVor = 600;   /* 49-FERN */
const OV = { cv: null, f: 0, y: 0, sig: '', ready: false, t: 0 };
function ovWork(budget, O = OV) {
  if (!O.cv) { O.f = N > 7.5e6 ? 3 : 2;   /* 49-FERN: schärfer (vorher ab 2,2 Mio. Punkten nur jeder dritte) */ O.ow = Math.ceil(W / O.f); O.oh = Math.ceil(H / O.f); O.cv = A.cv(O.ow, O.oh); O.x = O.cv.getContext('2d'); O.img = O.x.createImageData(O.ow, O.oh); O.d = new Uint32Array(O.img.data.buffer); }
  const sig = F.ver + '|' + bakeVer + '|' + dlKey + '|' + (LIFT ? Math.floor(performance.now() / 250) : '') + '|' + (SIM.S.ring || 0);
  if (O.y === 0) { if (O.ready && O.sig === sig && performance.now() - O.t < 5000) return; O.sig = sig; O.dkB = F.dark; }   /* 28-FLACKERN: dkB */
  const t0 = performance.now(), f = O.f, ow = O.ow, oh = O.oh, D = O.d, amb = F.amb, sun = F.sun, ar = amb[0], ag = amb[1], ab = amb[2], sr = sun[0] / 255, sg = sun[1] / 255, sb = sun[2] / 255, il = F.lamp / LSC, ie = F.emiK / ESC, ex = F.exp;
  const lc = mix3(LOCKN, LOCKD, F.day), lr0 = lc[0] * 0.9, lg0 = lc[1] * 0.9, lb0 = lc[2] * 0.9, osl = Math.round((F.snowL || 0) * 21.25);   // 28-WINTER: osl
  const xs = 0, xe = ow, ye = oh, lw = lichtWerte(), bth = 2.4 + F.day * 3.5, wrm = nachtLicht() > 1 ? 1 + F.dark * 0.11 : 1, BD = O.bi ? O.bi.data : (O.bi = new ImageData(FW4, FH4)).data; if (O.y === 0) BD.fill(0);   /* 74-WEIT: BD = Lampenschein wie nah (ein Punkt je 4 × 4 Welt-Punkte) */
  const g36R = !!(window.GRAFIK36 && G36.teile.rand); if (g36R) G36.randInit({ LKM, FW4, FH4, W, H });   /* 36-GRAFIK */
  while (O.y < ye && (performance.now() - t0 < budget)) {
    const y = O.y++, py = Math.min(H - 1, y * f), rowL = Math.floor(py / 4) * FW4;
    for (let x = xs; x < xe; x++) {
      const px = Math.min(W - 1, x * f), i = py * W + px, k = KIND[i], o = y * ow + x;
      if (!k) { let r = 0, g = 0, b = 0, da = 0; if (rohBoden(px, py, F)) { da = 1; r = ROHC[0]; g = ROHC[1]; b = ROHC[2]; }   /* 48-FEHLER: Kartenrand wie nah (Nebelbänke mit Hügeln), ungebackener Boden schlicht */
        if (g36R) { const q = G36.rand(i, px, py, da); if (q) { r += (G36.rc[0] - r) * q; g += (G36.rc[1] - g) * q; b += (G36.rc[2] - b) * q; da = 1; } }
        if (!da) { D[o] = 0; continue; } const T3 = v => TM[Math.max(0, Math.min(8191, (v * ex * 1024) | 0))] | 0; D[o] = 0xff000000 | (T3(b * (1 + F.dark * 0.05)) << 16) | (T3(g) << 8) | T3(r); continue; }
      const j = i * 3, sky = SKY[i] * (1 / 255), sd = SUNB[i];
      let a0 = ALIN[ALB[j]], a1 = ALIN[ALB[j + 1]], a2 = ALIN[ALB[j + 2]]; if (osl) { const th = SNW[i]; if (th && th < osl) { let q = (osl - th) * 0.035; if (q > 1) q = 1; const v = th > 211 ? 0.42 : 0.95; if (th > 211) q *= 0.5; a0 += (SNA[0] * v - a0) * q; a1 += (SNA[1] * v - a1) * q; a2 += (SNA[2] * v * 1.03 - a2) * q; } }   // 28-WINTER: Schnee auch in der Übersicht
      let r = a0 * (ar * sky + sr * sd + LD[j] * il) + LS[j] * il, g = a1 * (ag * sky + sg * sd + LD[j + 1] * il) + LS[j + 1] * il, b = a2 * (ab * sky + sb * sd + LD[j + 2] * il) + LS[j + 2] * il;
      const e0 = EMI[j]; if (e0 | EMI[j + 1] | EMI[j + 2]) { r += e0 * ie; g += EMI[j + 1] * ie; b += EMI[j + 2] * ie; }
      if (k === 3) { const q = WETB[i] * (0.4 / 255); r = r * 0.82 + lw[8] * q; g = g * 0.82 + lw[9] * q; b = b * 0.82 + lw[10] * q; }   /* 49-FERN: Wasser spiegelt den Himmel wie nah */
      if (g36R) { const q = G36.rand(i, px, py, k); if (q) { r += (G36.rc[0] - r) * q; g += (G36.rc[1] - g) * q; b += (G36.rc[2] - b) * q; } }   /* 36-GRAFIK: Kartenrand auch in der Übersicht */
      let lk = g36R ? 0 : LKM[rowL + Math.floor(px / 4)]; if (lk > 0.01) { if (lk < 0.99) { const X = py - OY + (px - OX) / 2, Y = py - OY - (px - OX) / 2; lk = clamp(lk + (vnoise(X * 0.035, Y * 0.04, 43) - 0.5) * 2.4 * lk * (1 - lk), 0, 1); }   /* NEBELRAND: wolkiger Rand */ const q = Math.min(1, lk) * 0.7;   /* Übersicht: Land unter dem Nebel bleibt erahnbar – Grenze zu den Wolken sichtbar */ r += (lr0 - r) * q; g += (lg0 - g) * q; b += (lb0 - b) * q; }
      { const gr = (r + g + b) / 3; r = Math.max(0, gr + (r - gr) * 1.025) * wrm; g = Math.max(0, gr + (g - gr) * 1.025); b = Math.max(0, gr + (b - gr) * 1.025); }   /* 74-WEIT: beim Verkleinern mischen sich Nachbarpunkte grauer – gemessen ausgeglichen; wrm = warme Fenster der feinen Ebene in der Nacht */
      { const l = (r + g + b) * ex; if (l > bth) { const q = Math.min(1, (l - bth) * 0.35) * 49.5 * ex, m = (rowL + (px >> 2)) * 4, z = g * q; if (z >= BD[m + 1]) { BD[m] = Math.min(255, r * q); BD[m + 1] = Math.min(255, z); BD[m + 2] = Math.min(255, b * q); BD[m + 3] = 255; } } }
      let ri = (r * ex * 1024) | 0, gi = (g * ex * 1024) | 0, bi = (b * (1 + F.dark * 0.05) * ex * 1024) | 0; if (ri > 8191) ri = 8191; if (gi > 8191) gi = 8191; if (bi > 8191) bi = 8191; if (ri < 0) ri = 0; if (gi < 0) gi = 0; if (bi < 0) bi = 0;
      D[o] = 0xff000000 | ((TM[bi] | 0) << 16) | ((TM[gi] | 0) << 8) | (TM[ri] | 0);
    }
  }
  if (O.y >= ye) { O.x.putImageData(O.img, 0, 0); if (!O.bc) O.bc = A.cv(FW4, FH4); O.bc.getContext('2d').putImageData(O.bi, 0, 0); O.y = 0; O.ready = true; O.t = performance.now(); O.n = (O.n || 0) + 1; O.dk = O.dkB; }   /* 28-FLACKERN: Helligkeit, mit der dieses Zwischenbild gebacken ist */
}
// 28-FLACKERN: Zwischenbild mit ganz anderem Licht (z. B. am Tag gebacken, jetzt Nacht) nie zeigen – sofort fertig backen statt kurz Tageslicht aufblitzen zu lassen
function ovFresh(O) { if (O.ready && O.dk != null && Math.abs(O.dk - F.dark) > 0.08) { for (let i = 0; i < 3 && Math.abs(O.dk - F.dark) > 0.08; i++) ovWork(250, O); } }
let CLD = null;
function cloudTex() {   // weiche, kachelbare Wolken (einmal erzeugt)
  if (CLD) return CLD; const n = 128, c = A.cv(n, n), x = c.getContext('2d'); let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 46; k++) { const cx = R() * n, cy = R() * n, rr = 10 + R() * 26; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rr); g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(cx + ox - rr, cy + oy - rr, rr * 2, rr * 2); } }
  return CLD = c;
}
let CLV = null;
/* 74-WEIT: Ist nah die feine Ebene an, leuchten dort nachts die vielen einzelnen Fenster stärker als im normalen Bild (gemessen +6 % Rot) – der Schein der Übersichten gleicht das aus */
const nachtLicht = weit => 1 + F.dark * (weit ? 0.95 : 0.6) * (window.NAH && NAH.zTeiler && NAH.zTeiler(zMin + 0.001) > 1 ? 1 : 0);
/* 74-WEIT: Dunst wie nah als EIN Mittelwert [Rot, Grün, Blau, Deckung] aus einer kleinen Probe in der Bildmitte – für die weite Stufe und die Wolken außerhalb des Weltbildes */
const DUM = { t: -1e9, v: null, f: null, s: null }; function dunstMittel() { const t = performance.now(); if (DUM.v && t - DUM.t < 1500) return DUM.v; DUM.t = t; const w = 48, h = 28, n = w * h; if (!DUM.f) { DUM.f = new Float32Array(n * 4); DUM.s = new Float32Array(n); }
  const a = [fw, fh, fogD, smk]; fw = w; fh = h; fogD = DUM.f; smk = DUM.s; try { fogPass(clamp(Math.floor(cam.x + innerWidth / SCALE / 2) - w * 2, 0, W - w * 4) & ~3, clamp(Math.floor(cam.y + innerHeight / SCALE / 2) - h * 2, 0, H - h * 4) & ~3, SIM.clockT, F.sun, F.lamp); } finally { [fw, fh, fogD, smk] = a; }
  const D = DUM.f, q = F.exp * 1024, tn = v => TM[clamp((v * q) | 0, 0, 8191)]; let A0 = 0, r = 0, g = 0, b = 0; for (let k = 0; k < n * 4; k += 4) { const d = D[k]; A0 += d; r += tn(D[k + 1]) * d; g += tn(D[k + 2]) * d; b += tn(D[k + 3]) * d; } const e = Math.max(1e-6, A0); return DUM.v = [r / e, g / e, b / e, A0 / n]; }
function drawClouds(sw, sh, tk) {   // Wolken außerhalb der Karte, weicher Übergang am Rand; leicht bewegt
  const q = 4, w = Math.ceil(sw / q), h = Math.ceil(sh / q); if (!CLV || CLV.width !== w || CLV.height !== h) { CLV = A.cv(w, h); }
  const x = CLV.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h);
  const day = F ? F.day : 1, tp = window.GRAFIK36 && G36.teile.rand && F ? G36.sw.tp : null, tn = v => TM[Math.max(0, Math.min(8191, (v * F.exp * 1024) | 0))] | 0, du = tp ? dunstMittel() : null, td = k => Math.round(tn(tp[k] * (k === 2 ? 1 + F.dark * 0.05 : 1)) * (1 - du[3]) + du[k] * du[3]), base = tp ? 'rgba(' + td(0) + ',' + td(1) + ',' + td(2) + ',' : day > 0.5 ? 'rgba(226,232,238,' : 'rgba(70,82,104,';   /* 49-FERN: gleiche Farbe wie der gezeichnete Kartenrand, kein heller Streifen am Abend */
  const wolk = () => { const pat = x.createPattern(cloudTex(), 'repeat'); x.save(); x.translate((tk * 3) % 128, (tk * 1.3) % 128); x.fillStyle = pat; x.globalAlpha = tp ? 0.08 + day * 0.22 : day > 0.5 ? 0.9 : 0.45; x.fillRect(-128, -128, w + 256, h + 256); x.restore(); };
  if (tp) {   /* 74-WEIT: Außerhalb des Weltbildes liegt genau der Nebelton, in den der gezeichnete Rand ausläuft; die Wolken darüber beginnen erst dahinter und werden nach außen langsam dichter */
    const k = SCALE / q, r = m => [(-cam.x - m) * k, (-cam.y - m) * k, (W + 2 * m) * k, (H + 2 * m) * k]; wolk(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; const n = 14;
    for (let i = n; i >= 0; i--) { const m = 420 * i / n, [a, b, c, e] = r(m), R = m * k; x.globalAlpha = i ? 0.24 : 1; x.beginPath(); if (x.roundRect) x.roundRect(a, b, c, e, R); else x.rect(a, b, c, e); x.fill(); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-over'; x.fillStyle = base + '1)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) { const [a, b, c, e] = r(-10 / SCALE - i * 14); x.globalAlpha = i < 5 ? 0.38 : 1; x.fillRect(a, b, c, e); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  else { x.fillStyle = base + '0.55)'; x.fillRect(0, 0, w, h); wolk();
  // Karte freischneiden (Raute), Rand weich in 5 Stufen
  const P = [[0, 0], [MW * 16, 0], [MW * 16, MH * 16], [0, MH * 16]].map(([a, b]) => toScreen(a, b, 0)).map(([sx, sy]) => [(sx - cam.x) * SCALE / q, (sy - cam.y) * SCALE / q]), cxm = (P[0][0] + P[2][0]) / 2, cym = (P[0][1] + P[2][1]) / 2;
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000';   /* 49-FERN: vorher mit halb durchsichtiger Farbe geschnitten – über der ganzen Stadt blieb ein weißer Schleier */
  for (let k = 0; k < 5; k++) { const sc = 1.02 - k * 0.035; x.globalAlpha = k === 4 ? 1 : 0.3; x.beginPath(); P.forEach(([a, b], i) => { const X = cxm + (a - cxm) * sc, Y = cym + (b - cym) * sc; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.closePath(); x.fill(); } }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = true; ctx.drawImage(CLV, 0, 0, w, h, 0, 0, w * q, h * q);
}
// Gebiets-Übersicht: Namen + Preis der kaufbaren Gebiete als kleine Schilder (DOM, nur in der Übersicht)
// GEBIET: nur kaufbare Gebiete; Platz = Mitte der freien Fläche (Ringe: Randstreifen, nach außen geschoben – nie über dem eigenen Dorf);
// nie unter/über Knöpfen oder Fenstern (Prüfung per elementFromPoint); antippbar über tap() → ovHit (≥ 44 px, Wischen kauft nie)
let OVL = null; const ovEl = {};
function ovFree(x0, y0, x1, y1) {   // GEBIET: liegt an diesen Punkten nur Karte (kein Knopf, kein Fenster)?
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1], [(x0 + x1) / 2, (y0 + y1) / 2]]) { if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) return false; const e = document.elementFromPoint(x, y); if (e && e !== cvs && e.tagName !== 'CANVAS' && e !== document.body && e !== document.documentElement && e.id !== 'game') return false; }
  return true;
}
function ovLabels(on) {
  if (!on) { if (OVL) OVL.style.display = 'none'; return; }
  if (!OVL) { OVL = document.createElement('div'); OVL.id = 'ov-lab'; OVL.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:5;pointer-events:none'; document.body.appendChild(OVL);
    const st = document.createElement('style'); st.textContent = '.ovl{position:absolute;transform:translate(-50%,-50%);background:linear-gradient(rgba(247,232,196,.86),rgba(241,220,171,.86));border:2px solid rgba(138,82,40,.85);border-radius:6px;padding:1px 6px 2px;font:12px/1.1 Jx,Px,monospace;color:#4a2a12;text-align:center;white-space:nowrap;box-shadow:0 2px 0 rgba(40,20,5,.3)}.ovl.sp{background:linear-gradient(rgba(255,233,176,.88),rgba(240,207,128,.88))}.ovl b{display:block;font-weight:400;color:#7a4a10}.ovl.arm b{color:#a0402a}'; document.head.appendChild(st); }
  OVL.style.display = ''; { const q = clamp((zMin * 0.97 - SCALE) / (zMin * 0.17), 0, 1), o = q.toFixed(2); if (OVL.style.opacity !== o) OVL.style.opacity = o; }   /* 49-FERN: Preis-Schilder kommen beim Hinauszoomen weich dazu */ const S = SIM.S, seen = new Set(), placed = [], OX0 = cam.x, sc = SCALE;
  const scr = (x, y) => { const [sx, sy] = toScreen(x * 16, y * 16, 0); return [(sx - OX0) * sc, (sy - cam.y) * sc]; };
  const R0 = SIM.RINGS && SIM.RINGS[0], C = R0 ? scr(R0.x + R0.w / 2, R0.y + R0.h / 2) : null;
  if (window.GEBIET) for (const a of GEBIET.list()) { if (!a.buyable) continue; seen.add(a.id);   // GEBIET: nur was man jetzt kaufen kann
    let e = ovEl[a.id]; if (!e) { e = ovEl[a.id] = document.createElement('div'); e.dataset.id = a.id; OVL.appendChild(e); }
    const poor = S.gold < a.cost, html = a.name + '<b>' + a.cost.toLocaleString(LANG === 'en' ? 'en' : 'de') + ' G</b>'; if (e._h !== html || e._p !== poor) { e._h = html; e._p = poor; e.innerHTML = html; e.className = 'ovl' + (a.special ? ' sp' : '') + (poor ? ' arm' : ''); }
    e.style.display = ''; const w = e.offsetWidth || 80, h = e.offsetHeight || 30; let ok = null;
    for (const sp of a.spots || []) for (const oy of a.ring ? [0] : [0, -(h + 4), h + 4]) { if (ok) break; let [X, Y] = scr(sp[0], sp[1]); Y += oy;   // GEBIET: sonst knapp darüber/darunter
      if (a.ring && C) { const dx = X - C[0], dy = Y - C[1], l = Math.hypot(dx, dy) || 1; X += dx / l * w * 0.5; Y += dy / l * h * 0.5; }   // Ring-Schild nach außen, weg vom Dorf
      const x0 = X - w / 2 - 2, y0 = Y - h / 2 - 2, x1 = X + w / 2 + 2, y1 = Y + h / 2 + 2;
      if (placed.some(r => x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1])) continue;   // keine Überlappung mit anderen Schildern
      if (!ovFree(x0, y0, x1, y1)) continue;   // nicht unter Knöpfen/Fenstern
      ok = [X, Y, x0, y0, x1, y1]; }
    if (!ok) { e.style.display = 'none'; continue; }
    placed.push(ok.slice(2)); e.style.left = Math.round(ok[0]) + 'px'; e.style.top = Math.round(ok[1]) + 'px'; }
  for (const k in ovEl) if (!seen.has(k)) { ovEl[k].remove(); delete ovEl[k]; }
  if (window.VIERTEL && VIERTEL.ovl) VIERTEL.ovl(OVL, placed.map(r => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]), toScreen, cam, SCALE, SCALE < zMin * 0.5);   // VIERTEL: dezente Viertel-Namen nur in der Übersicht, überlappungsfrei
}
function ovHit(cx, cy) {   // GEBIET: Schild in der Übersicht angetippt? Tippfläche mind. 44 × 44 px
  if (!OVR || !OVL || OVL.style.display === 'none' || +OVL.style.opacity < 0.35) return null;
  for (const k in ovEl) { const e = ovEl[k]; if (e.style.display === 'none') continue; const r = e.getBoundingClientRect(), mx = Math.max(0, (44 - r.width) / 2) + 4, my = Math.max(0, (44 - r.height) / 2) + 4;
    if (cx >= r.left - mx && cx <= r.right + mx && cy >= r.top - my && cy <= r.bottom + my) return k; }
  return null;
}
let ovKey = '', ovT = 0, ovLT = 0;   // GEBIET: ovLT
// ---------- 49-FERN: mittlere Übersicht (Zoom-Grenze … halbe Zoom-Grenze) sieht aus wie das Nahbild ----------
// Früher: eigenes, helleres Zwischenbild mit Punkten statt Leuten – man sah den Wechsel. Jetzt: dieselbe Rechnung wie nah (worldPass, gleicher Licht-Zwischenspeicher WS), gleiche Tonwerte und
// Raster-Punkte, gleicher Dunst, Lampenschein und Randabdunkelung. Der Boden mit den Häusern wird nur bei Änderungen gerechnet (MI.v, in Häppchen); Leute, Autos, Busse, Boote kommen als eigene
// Lage darüber (miBew): gezeichnet von denselben Funktionen in derselben Reihenfolge (js/reihe.js), gerechnet nur dort, wo sich etwas bewegt.
const MI = { dr: [], v: null, b: null, job: null, fr: null, fg: null, fb: null, im: null, bew: null, tB: 0, du: null, duT: 0, vg: null, ms: {}, stufe: 0 };
function lichtWerte() { const amb = F.amb, sun = F.sun, g = F.spiegel; return [amb[0], amb[1], amb[2], sun[0] / 255, sun[1] / 255, sun[2] / 255, F.lamp / LSC, F.emiK / ESC, g ? g[0] : amb[0] * 0.32 + sun[0] * 0.035, g ? g[1] : amb[1] * 0.36 + sun[1] * 0.035, g ? g[2] : amb[2] * 0.48 + sun[2] * 0.04, 0.25 + 0.75 * F.wet0]; }
// Rechenbild (Größe, Farb-Puffer) für die Dauer von fn umhängen
function mitBild(w, h, r, g, b, nof, fn) { const a = [VW, VH, fR, fG, fB, NOF, SZq, NAHQ]; VW = w; VH = h; fR = r; fG = g; fB = b; NOF = nof; SZq = null; NAHQ = null; try { return fn(); } finally { [VW, VH, fR, fG, fB, NOF, SZq, NAHQ] = a; } }
const miSicht = () => { const cx = Math.floor(cam.x), cy = Math.floor(cam.y); return [Math.max(0, cx), Math.max(0, cy), Math.min(W, cx + VW), Math.min(H, cy + VH)]; };
const miIn = (R, V, p) => !!R && Math.max(0, V[0] - p) >= R[0] && Math.max(0, V[1] - p) >= R[1] && Math.min(W & ~3, V[2] + p) <= R[2] && Math.min(H & ~3, V[3] + p) <= R[3];
/* 58-TEMPO: neu gebackene Stellen einzeln nachziehen (früher: jede Änderung irgendwo in der Stadt → ganzes Bild neu) */
function miNeu(x0, y0, x1, y1) { if (!MI.v && !MI.job) return; if (x0 === undefined) { MI.dr = [[0, 0, W, H]]; return; } const L = MI.dr; if (L.length > 40) { const a = L[0]; for (const b of L) { a[0] = Math.min(a[0], b[0]); a[1] = Math.min(a[1], b[1]); a[2] = Math.max(a[2], b[2]); a[3] = Math.max(a[3], b[3]); } L.length = 1; } L.push([Math.max(0, x0) & ~3, Math.max(0, y0) & ~3, Math.min(W & ~3, (x1 + 4) & ~3), Math.min(H & ~3, (y1 + 4) & ~3)]); }
const miLicht = (a, b) => { let m = 0; for (let k = 0; k < 8; k++) { const d = Math.abs(a[k] - b[k]) / Math.max(k < 3 ? 0.08 : k < 6 ? 0.0006 : 0.1 * Math.max(a[6], a[7], 0.001), b[k]); if (d > m) m = d; } return m; };
function miFrei() { MI.dr.length = 0; MI.v = MI.b = MI.job = MI.bew = MI.du = MI.w = MI.wf = MI.wj = MI.st = MI.vb = MI.nv = MI.nd = null; }
function miWork(ms) {
  const t0 = performance.now(), V = miSicht(), sig = dlKey + '|' + (LIFT ? Math.floor(t0 / 250) : '') + '|' + (SIM.S.ring || 0) + '|' + Math.round((F.snowL || 0) * 21.25) + '|' + (F.rain ? 1 : 0), lw = lichtWerte(); lw.push(F.exp); let j = MI.job; const v = MI.v;
  if (j && !miIn(j.R, V, 0) && !miIn(v && v.R, V, 0)) j = MI.job = null;   /* Ausschnitt ist schon ganz woanders */
  if (!j) { const gut = miIn(v && v.R, V, 0); let ld = 1, neuA = null;
    if (v) { ld = v.sig === sig && Math.abs(v.lw[12] - lw[12]) < 0.02 ? miLicht(lw, v.lw) : 1; if (ld < 0.02 && F.ver !== v.fv && t0 - v.t > 15000) ld = 1; }   /* 58-TEMPO: winzige Lichtschritte (unter 2 %, unsichtbar) nicht jedes Mal ganz neu rechnen */
    if (v && ld < 0.02 && miIn(v.R, V, Math.min(60, VW * 0.1))) { if (!MI.dr.length || t0 - v.t < 200) return; neuA = []; for (const r of MI.dr) { const q = [Math.max(r[0], v.R[0]), Math.max(r[1], v.R[1]), Math.min(r[2], v.R[2]), Math.min(r[3], v.R[3])]; if (q[2] > q[0] && q[3] > q[1]) neuA.push(q); } if (!neuA.length) { MI.dr.length = 0; return; } }
    const px = gut ? Math.ceil(VW * 0.28) : 8, py = gut ? Math.ceil(VH * 0.22) : 8;   /* zuerst genau der Ausschnitt, der Rand danach */
    const Q = neuA ? v.R : [Math.max(0, V[0] - px) & ~3, Math.max(0, V[1] - py) & ~3, Math.min(W & ~3, (V[2] + px + 3) & ~3), Math.min(H & ~3, (V[3] + py + 3) & ~3)], w = Q[2] - Q[0], h = Q[3] - Q[1]; if (w < 4 || h < 4) return;
    let b = MI.b; if (!b) { const c = A.cv(w, h), cb = A.cv(4, 4); b = { cv: c, x: c.getContext('2d'), bc: cb, bx: cb.getContext('2d') }; } MI.b = null; if (b.cv.width !== w || b.cv.height !== h) { b.cv.width = w; b.cv.height = h; } b.R = Q;
    const bw = w >> 2, bh = h >> 2; b.bi = new ImageData(bw, bh); let L = [Q]; const alt = v && ld < 0.02;
    if (alt) { const a = [Math.max(Q[0], v.R[0]), Math.max(Q[1], v.R[1]), Math.min(Q[2], v.R[2]), Math.min(Q[3], v.R[3])]; if (a[2] - a[0] > 8 && a[3] - a[1] > 8) {   /* Überlappung übernehmen, nur den neuen Rand rechnen */
      b.x.drawImage(v.cv, a[0] - v.R[0], a[1] - v.R[1], a[2] - a[0], a[3] - a[1], a[0] - Q[0], a[1] - Q[1], a[2] - a[0], a[3] - a[1]);
      const S1 = v.bi.data, D1 = b.bi.data, vw4 = v.bi.width; for (let y = a[1] >> 2; y < a[3] >> 2; y++) { const so = ((y - (v.R[1] >> 2)) * vw4 + (a[0] >> 2) - (v.R[0] >> 2)) * 4; D1.set(S1.subarray(so, so + (a[2] - a[0])), ((y - (Q[1] >> 2)) * bw + (a[0] >> 2) - (Q[0] >> 2)) * 4); }
      L = neuA || [[Q[0], Q[1], Q[2], a[1]], [Q[0], a[3], Q[2], Q[3]], [Q[0], a[1], a[0], a[3]], [a[2], a[1], Q[2], a[3]]].filter(r => r[2] > r[0] && r[3] > r[1]);
      if (!neuA) for (const r of MI.dr) { const q = [Math.max(r[0], a[0]), Math.max(r[1], a[1]), Math.min(r[2], a[2]), Math.min(r[3], a[3])]; if (q[2] > q[0] && q[3] > q[1]) L.push(q); }
      for (const r of L) for (let y = r[1] >> 2; y < r[3] >> 2; y++) { const o = ((y - (Q[1] >> 2)) * bw + (r[0] >> 2) - (Q[0] >> 2)) * 4; D1.fill(0, o, o + (r[2] - r[0])); } } }
    MI.dr.length = 0; const uv = alt && L[0] !== Q; j = MI.job = { b, R: Q, sig, L, k: 0, y: L.length ? L[0][1] : 0, Tm: uv ? v.Tm : SIM.clockT, dk: uv ? v.dk : F.dark, lw: uv ? v.lw : lw, fv: uv ? v.fv : F.ver }; }
  const a = lichtWerte(), ex = F.exp * 1024, bn = 1 + F.dark * 0.05, bth = 2.4 + F.day * 3.5, gz = SPG && window.GRAFIK36 && G36.teile.glanz ? G36.bahnLicht(F) : null, bl = (window.GQ && GQ.bloom != null ? GQ.bloom : 2) > 0;
  while (j.k < j.L.length) { const r = j.L[j.k], w = r[2] - r[0], h = Math.min(8, r[3] - j.y), n = w * h; if (h <= 0) { if (++j.k < j.L.length) j.y = j.L[j.k][1]; continue; }
    if (!MI.fr || MI.fr.length < n) { MI.fr = new Float32Array(n); MI.fg = new Float32Array(n); MI.fb = new Float32Array(n); } if (!MI.im || MI.im.width !== w || MI.im.height < 8) { MI.im = new ImageData(w, 8); MI.i32 = new Uint32Array(MI.im.data.buffer); }
    const FR0 = MI.fr, FG0 = MI.fg, FB0 = MI.fb, D = MI.i32, BD = j.b.bi.data, bw = j.b.bi.width, x0 = r[0], y0 = j.y; mitBild(w, h, FR0, FG0, FB0, NOF, () => worldPass(x0, y0, j.Tm, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], [0, 0, w, h]));
    for (let y = 0, o = 0; y < h; y++) { const dy = ((y0 + y) & 3) << 2, br = (((y0 + y) >> 2) - (j.R[1] >> 2)) * bw - (j.R[0] >> 2), wr = (y0 + y) * W + x0;
      for (let x = 0; x < w; x++, o++) { let q = FR0[o], g = FG0[o], b = FB0[o]; if (gz) { const sq = SPG[wr + x]; if (sq) { const st = gz.s[sq & 15]; if (st) { const c = (sq >> 4) * 3; q += gz.p[c] * st; g += gz.p[c + 1] * st; b += gz.p[c + 2] * st; } } }
        if (bl) { const l = (q + g + b) * F.exp; if (l > bth) { const k = Math.min(1, (l - bth) * 0.35) * 49.5 * F.exp /* 74-WEIT: Belichtung wie nah */, i = (br + ((x0 + x) >> 2)) * 4, z = g * k; if (z >= BD[i + 1]) { BD[i] = Math.min(255, q * k); BD[i + 1] = Math.min(255, z); BD[i + 2] = Math.min(255, b * k); BD[i + 3] = 255; } } }
        let ri = (q * ex) | 0, gi = (g * ex) | 0, bi = (b * bn * ex) | 0; if (ri > 8191) ri = 8191; else if (ri < 0) ri = 0; if (gi > 8191) gi = 8191; else if (gi < 0) gi = 0; if (bi > 8191) bi = 8191; else if (bi < 0) bi = 0; const dO = (dy | ((x0 + x) & 3)) << 13; D[o] = 0xff000000 | (TMD[dO + bi] << 16) | (TMD[dO + gi] << 8) | TMD[dO + ri]; } }
    j.b.x.putImageData(MI.im, x0 - j.R[0], y0 - j.R[1], 0, 0, w, h); j.y += h; if (performance.now() - t0 > ms) break; }
  if (j.k >= j.L.length) { const b = j.b; b.bc.width = b.bi.width; b.bc.height = b.bi.height; b.bx.putImageData(b.bi, 0, 0); b.sig = j.sig; b.Tm = j.Tm; b.dk = j.dk; b.lw = j.lw; b.fv = j.fv; b.t = performance.now(); b.nr = MI.nr = (MI.nr || 0) + 1; MI.b = MI.v; MI.v = b; MI.job = null; }
}
// Bewegtes: gleiche Funktionen wie nah, gerechnet nur in 4 × 4-Feldern unter Figuren und Fahrzeugen
function miBew(cx, cy, st) {
  const vw = VW, vh = VH, n = vw * vh; let B = MI.bew; if (!B) { const c = A.cv(vw, vh); B = MI.bew = { cv: c, x: c.getContext('2d'), cap: 0, T: [] }; }
  if (B.cap < n) { const m = B.cap = Math.ceil(n * 1.15); for (const k of ['r', 'g', 'b', 'sr', 'sg', 'sb']) B[k] = new Float32Array(m); B.nof = new Uint8Array(m); B.px = new ArrayBuffer(m * 4); B.vw = 0; }
  const P32 = new Uint32Array(B.px, 0, n); if (B.vw !== vw || B.vh !== vh) { B.vw = vw; B.vh = vh; B.im = new ImageData(new Uint8ClampedArray(B.px, 0, n * 4), vw, vh); if (B.cv.width !== vw || B.cv.height !== vh) { B.cv.width = vw; B.cv.height = vh; } P32.fill(0); B.T = []; }
  const alt = B.T; for (let q = 0; q < alt.length; q += 4) for (let y = alt[q + 1]; y < alt[q + 3]; y++) P32.fill(0, y * vw + alt[q], y * vw + alt[q + 2]);
  const tw = (vw + 3) >> 2, th = (vh + 3) >> 2; if (!B.t || B.t.length < tw * th) B.t = new Uint8Array(tw * th + 64); const TL = B.t; TL.fill(0, 0, tw * th); const T = B.T = [], a = lichtWerte(), ex = F.exp * 1024, bn = 1 + F.dark * 0.05;
  mitBild(vw, vh, B.r, B.g, B.b, B.nof, () => {
    let L = []; try { sammleBew(SIM.S, cx, cy, false, true); } finally { const Q = RQ; RQ = null; if (Q) L = Q.fertig(); }
    const malt = []; for (const o of L) { if (o.art === 3) continue; let u0 = o.u0, u1 = o.u1, v0 = o.v0, v1 = o.v1; if (o.art === 2) { const e = o.e, X = OX + e.x - e.y + 3 - cx, Y = OY + (e.x + e.y - 3) / 2 - (e.lift || 0) - cy, sp = e._spr, hw = (sp ? Math.max(sp.ax, sp.w - sp.ax) : 14) + 4; u0 = X - hw; u1 = X + hw; v0 = Y - (sp ? sp.ay : 30) - 3; v1 = Y + 6; }
      const x0 = Math.max(0, Math.floor(u0) >> 2), x1 = Math.min(tw - 1, Math.floor(u1) >> 2), y0 = Math.max(0, Math.floor(v0) >> 2), y1 = Math.min(th - 1, Math.floor(v1) >> 2); if (x0 > x1 || y0 > y1) continue; malt.push(o); for (let y = y0; y <= y1; y++) TL.fill(1, y * tw + x0, y * tw + x1 + 1); }
    for (let y = 0; y < th; y++) { const r = y * tw; for (let x = 0; x < tw; x++) { if (!TL[r + x]) continue; let e = x; while (e < tw && TL[r + e]) e++; T.push(x * 4, y * 4, Math.min(vw, e * 4), Math.min(vh, y * 4 + 4)); x = e; } }
    if (!T.length) return; worldPass(cx, cy, MI.v ? MI.v.Tm : SIM.clockT, a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], T);
    for (let q = 0; q < T.length; q += 4) for (let y = T[q + 1]; y < T[q + 3]; y++) { const p = y * vw + T[q], e = y * vw + T[q + 2]; B.sr.set(B.r.subarray(p, e), p); B.sg.set(B.g.subarray(p, e), p); B.sb.set(B.b.subarray(p, e), p); }
    B.n = malt.length; for (const o of malt) { if (o.art === 2) drawChar(o.e, cx, cy); else if (o.art === 0) drawSpriteFast(o.sp, o.bx, o.by, cx, cy, o.occ); else drawSpriteLit(o.sp, o.bx, o.by, o.alpha, cx, cy, o.occ); } });
  const ND = MI.nd, r = B.r, g = B.g, b = B.b, sr = B.sr, sg = B.sg, sb = B.sb, du = MI.du && MI.du.da, DP = du && du.im.data, sa = st / 255, v = MI.v, blS = window.GQ && GQ.bloom != null ? GQ.bloom : 2, LB = v && blS > 0 ? v.bi.data : null, bx4 = v ? v.R[0] >> 2 : 0, by4 = v ? v.R[1] >> 2 : 0, bw = v ? v.bi.width : 0, bh = v ? v.bi.height : 0, sb1 = st * nachtLicht() * (0.32 + F.dark * 0.22 + (blS > 1 ? 0.18 + F.dark * 0.12 : 0)), vt = miVigT();
  for (let q = 0; q < T.length; q += 4) for (let y = T[q + 1]; y < T[q + 3]; y++) { const dy = ((y + cy) & 3) << 2; for (let o = y * vw + T[q], x = T[q] + cx, e = y * vw + T[q + 2]; o < e; o++, x++) { if (r[o] === sr[o] && g[o] === sg[o] && b[o] === sb[o]) continue;
    let ri = (r[o] * ex) | 0, gi = (g[o] * ex) | 0, bi = (b[o] * bn * ex) | 0; if (ri > 8191) ri = 8191; else if (ri < 0) ri = 0; if (gi > 8191) gi = 8191; else if (gi < 0) gi = 0; if (bi > 8191) bi = 8191; else if (bi < 0) bi = 0; const dO = (dy | (x & 3)) << 13;
    /* 58-TEMPO: Dunst, Lampenschein und Randabdunkelung gleich je Punkt – so muss die Grafik darüber nicht für jedes Bild neu gemischt werden */
    let q0 = TMD[dO + ri], q1 = TMD[dO + gi], q2 = TMD[dO + bi]; if (ND) { const u = (x >> 2) - ND.ox, w = ((y + cy) >> 2) - ND.oy; if (u >= 0 && w >= 0 && u < ND.w && w < ND.h) { const m = (w * ND.w + u) * 4, al = ND.d[m + 3] / 255; if (al) { q0 += (ND.d[m] - q0) * al; q1 += (ND.d[m + 1] - q1) * al; q2 += (ND.d[m + 2] - q2) * al; } } }   /* Bodennebel */
      if (st > 0.01) { if (du) { const u = (x >> 2) - du.ox, w = ((y + cy) >> 2) - du.oy; if (u >= 0 && w >= 0 && u < du.w && w < du.h) { const m = (w * du.w + u) * 4, al = DP[m + 3] * sa; q0 += (DP[m] - q0) * al; q1 += (DP[m + 1] - q1) * al; q2 += (DP[m + 2] - q2) * al; } }
      if (LB) { const u = (x >> 2) - bx4, w = ((y + cy) >> 2) - by4; if (u >= 0 && w >= 0 && u < bw && w < bh) { const m = (w * bw + u) * 4; if (LB[m + 3]) { q0 += LB[m] * sb1; q1 += LB[m + 1] * sb1; q2 += LB[m + 2] * sb1; } } }
      const vx = (x - cx + 0.5) / vw - 0.5, vy = (y + 0.5) / vh - 0.5, vk = 1 - st * vt[((vx * vx + vy * vy) * 128) | 0]; q0 *= vk; q1 *= vk; q2 *= vk; if (q0 > 255) q0 = 255; if (q1 > 255) q1 = 255; if (q2 > 255) q2 = 255; }
    P32[o] = 0xff000000 | (q2 << 16) | (q1 << 8) | (q0 | 0); } }
  B.x.putImageData(B.im, 0, 0); B.cx = cx; B.cy = cy;
}
// Dunst wie nah (fogPass), als kleines Bild (4 Welt-Punkte je Punkt), in Streifen über mehrere Bilder
function miDunst(cx, cy) {
  let D = MI.du; const vR = MI.v && miIn(MI.v.R, miSicht(), 0) ? MI.v.R : null, da = D && D.da, da0 = da && (cx >> 2) >= da.ox && (cy >> 2) >= da.oy && (cx + VW) >> 2 < da.ox + da.w - 1 && (cy + VH) >> 2 < da.oy + da.h - 1;
  /* 58-TEMPO: Dunst so groß wie das Bodenbild samt Rand (erst nur der Ausschnitt, damit sofort etwas da ist) */ const gr = da0 && vR, w = gr ? Math.max(Math.ceil(VW / 4) + 4, (vR[2] - vR[0]) / 4 + 2) : Math.ceil(VW / 4) + 14, h = gr ? Math.max(Math.ceil(VH / 4) + 4, (vR[3] - vR[1]) / 4 + 2) : Math.ceil(VH / 4) + 14, ox = gr ? Math.min((cx >> 2) - 1, (vR[0] >> 2) - 1) : (cx >> 2) - 6, oy = gr ? Math.min((cy >> 2) - 1, (vR[1] >> 2) - 1) : (cy >> 2) - 6, paßt = da && (cx >> 2) >= da.ox && (cy >> 2) >= da.oy && (cx + VW) >> 2 < da.ox + da.w - 1 && (cy + VH) >> 2 < da.oy + da.h - 1;
  if (!D) D = MI.du = { da: null, job: null, frei: null }; let j = D.job; const jetzt = performance.now();
  if (j && !paßt) j = D.job = null; if (!j) { if (paßt && jetzt - da.t < (da.ox === ox && da.oy === oy && da.w === w ? clamp((MI.mk || 6) * 30, 600, 1200) : 60)) return; let z = D.frei; D.frei = null; if (!z || z.w !== w || z.h !== h) z = { w, h, cv: A.cv(w, h), im: new ImageData(w, h), t: 0 }; z.ox = ox; z.oy = oy; j = D.job = { z, y: 0 }; }
  const z = j.z, rows = paßt ? Math.max(5, Math.round(1500 / z.w)) : z.h, h1 = Math.min(rows, z.h - j.y), nf = z.w * h1; if (!D.f || D.f.length < nf * 4) { D.f = new Float32Array(nf * 4); D.s = new Float32Array(nf); }
  const a = [fw, fh, fogD, smk]; fw = z.w; fh = h1; fogD = D.f; smk = D.s; try { fogPass(z.ox * 4, (z.oy + j.y) * 4, SIM.clockT, F.sun, F.lamp); } finally { [fw, fh, fogD, smk] = a; }
  const P = z.im.data, ex = F.exp * 1024, tn = v => { let i = (v * ex) | 0; return TM[i > 8191 ? 8191 : i < 0 ? 0 : i]; }; for (let k = 0, o = j.y * z.w * 4; k < nf * 4; k += 4, o += 4) { P[o] = tn(D.f[k + 1]); P[o + 1] = tn(D.f[k + 2]); P[o + 2] = tn(D.f[k + 3]); P[o + 3] = D.f[k] * 255; }
  j.y += h1; if (j.y >= z.h) { z.cv.getContext('2d').putImageData(z.im, 0, 0); z.t = jetzt; D.frei = D.da; D.da = z; D.job = null; }
}
// Randabdunkelung wie nah (finalPass: Licht × (1 − (x² + y²) · k))
const VTAB = new Float32Array(66); function miVigT() { const k = 0.5 + F.dark * 0.5, q = 0.28 * F.exp * 1024, t0 = TM[q | 0]; for (let i = 0; i < 66; i++) VTAB[i] = 1 - TM[(q * (1 - k * i / 128)) | 0] / t0; return VTAB; }   /* 58-TEMPO: Abdunkelung (0…1) nach Abstand² zur Mitte (0…0,5), für die Punkte der bewegten Dinge und die Rand-Lage */
function vigKlein(st) { const key = Math.round((0.5 + F.dark * 0.5) * 40) + ',' + F.exp.toFixed(1) + ',' + st.toFixed(2), n = 48; let V = vigKlein.v; if (V && V.key === key) return V; if (!V) V = vigKlein.v = { cv: A.cv(n, n), key: '' }; V.key = key;
  const im = new ImageData(n, n), k = 0.5 + F.dark * 0.5, q = 0.28 * F.exp * 1024; for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n - 0.5, b = (y + 0.5) / n - 0.5; im.data[(y * n + i) * 4 + 3] = 255 * st * (1 - TM[(q * (1 - k * (a * a + b * b))) | 0] / TM[q | 0]) + 0.5; } V.cv.getContext('2d').putImageData(im, 0, 0); return V; }
function miVigBild(st) { const K0 = vigKlein(st), key = K0.key + ',' + VW + ',' + VH; let V = MI.vb; if (V && V.key === key) return V.cv; if (!V) V = MI.vb = { cv: A.cv(VW, VH) }; const c = V.cv; if (c.width !== VW) c.width = VW; if (c.height !== VH) c.height = VH;
  const x = c.getContext('2d'); x.clearRect(0, 0, VW, VH); x.imageSmoothingEnabled = true; x.drawImage(K0.cv, 0, 0, VW, VH); V.key = key; return c; }
/* 58-TEMPO: Boden, Bodennebel, Dunst und Lampenschein als EIN fertiges Bild (mit Rand), in Streifen über mehrere Bilder gemischt. Beim Schieben wird es nur verschoben; vorher wurden fünf bildschirmgroße
   Lagen weich vergrößert und in jedem Bild neu gemischt – das war der größte Teil der Zeit. */
function miFertig(st) {
  const v = MI.v, da = MI.du && MI.du.da, V = miSicht(); let j = MI.wj, w = MI.w; if (!v || !da) return null; if (w && (!miIn(w.R, V, 0) || Math.abs(w.dk - F.dark) > 0.08)) w = null;
  const key = v.nr + '|' + da.t + '|' + st.toFixed(2); if (j && j.v !== v && !w) j = MI.wj = null;
  if (!j) { if (w && w.key === key) return w; const R = v.R, bw = R[2] - R[0], bh = R[3] - R[1]; let b = MI.wf; MI.wf = null; if (!b) { const c = A.cv(bw, bh); b = { cv: c, x: c.getContext('2d', { alpha: false }) }; } if (b.cv.width !== bw || b.cv.height !== bh) { b.cv.width = bw; b.cv.height = bh; } b.R = R; b.dk = v.dk; b.key = key;
    MI.nv = window.GRAFIK36 && G36.nebelOv ? G36.nebelOv({ FW4, FH4, OX, OY, Tm: SIM.clockT, ex: F.exp, TM }) : null; j = MI.wj = { b, v, da, st, y: 0, nv: MI.nv };
    { const ox = Math.max(0, R[0] >> 2), oy = Math.max(0, R[1] >> 2), nw = Math.min(FW4, R[2] >> 2) - ox, nh = Math.min(FH4, R[3] >> 2) - oy; MI.nd = MI.nv && nw > 0 && nh > 0 ? { ox, oy, w: nw, h: nh, d: MI.nv.getContext('2d').getImageData(ox, oy, nw, nh).data } : null; } }
  const b = j.b, x = b.x, R = b.R, bw = R[2] - R[0], bh = R[3] - R[1], h = w ? Math.min(bh - j.y, Math.ceil(bh / 10)) : bh - j.y, q = j.v, d = j.da, bl = window.GQ && GQ.bloom != null ? GQ.bloom : 2;
  x.save(); x.beginPath(); x.rect(0, j.y, bw, h); x.clip(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = false; x.drawImage(q.cv, 0, j.y, bw, h, 0, j.y, bw, h); x.imageSmoothingEnabled = true;
  if (j.nv) x.drawImage(j.nv, -R[0], -R[1], FW4 * 4, FH4 * 4);
  if (j.st > 0.01) { x.globalAlpha = j.st; x.drawImage(d.cv, d.ox * 4 - R[0], d.oy * 4 - R[1], d.w * 4, d.h * 4); if (bl > 0) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, nachtLicht() * (0.32 + F.dark * 0.22)); x.drawImage(q.bc, 0, 0, bw, bh); if (bl > 1) { x.globalAlpha = Math.min(1, nachtLicht() * (0.18 + F.dark * 0.12)); x.drawImage(q.bc, -6, -4, bw + 12, bh + 8); } } }
  x.restore(); j.y += h; if (j.y < bh) return w; MI.wj = null; MI.wf = MI.w; MI.w = b; return b; }
// Leinwand der mittleren Stufe: 1 Punkt = 1 Welt-Punkt, genau der Ausschnitt (VW × VH) – so stimmen alle Umrechnungen (Leinwandbreite / VW) wie nah
const miStufe = () => SCALE >= zMin * 0.5 - 1e-3;
function ovGroesse() { if (MI.stufe !== 1) MI.sw = ''; const sw = innerWidth, sh = innerHeight; if (miStufe()) { const w = VW, h = VH, neu = cvs.width !== w || cvs.height !== h || MI.stufe !== 1; if (neu) { cvs.width = w; cvs.height = h; ovKey = ''; } MI.stufe = 1;
    const st = cvs.style, a = w * SCALE + 'px', b = h * SCALE + 'px', ir = SCALE * (devicePixelRatio || 1) < 0.99 ? 'auto' : ''; if (neu || MI.sw !== a || MI.sh !== b) { MI.sw = a; MI.sh = b; st.width = a; st.height = b; }   /* 58-TEMPO: nicht mit dem gerundeten Browser-Wert vergleichen (setzte die Größe in jedem Bild neu) */ if (MI.ir !== ir) { MI.ir = ir; st.imageRendering = ir; } return neu; }
  const co = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches), d = Math.min(1, Math.sqrt((co ? 420000 : 1000000) / (sw * sh))), w = Math.round(sw * d), h = Math.round(sh * d), neu = cvs.width !== w || cvs.height !== h || MI.stufe !== 2; if (neu) { cvs.width = w; cvs.height = h; ovKey = ''; } MI.stufe = 2; if (MI.ir) { MI.ir = ''; cvs.style.imageRendering = ''; } const a = sw + 'px', b = sh + 'px'; if (cvs.style.width !== a) cvs.style.width = a; if (cvs.style.height !== b) cvs.style.height = b; return neu; }
function renderMitte(real) {
  MI.fT = 0; const sw = innerWidth, sh = innerHeight, tk = SIM.clockT, co = COARSE, cx = Math.floor(cam.x), cy = Math.floor(cam.y), t0 = performance.now();
  const V = miSicht(), n0 = MI.v; if (MI.v && MI.v.dk != null && Math.abs(MI.v.dk - F.dark) > 0.08) { MI.v = null; MI.job = null; }   /* ganz anderes Licht: nie zeigen */
  miWork(miIn(MI.v && MI.v.R, V, 0) ? (co ? 3 : 5) : co ? 20 : 26); const deckt = miIn(MI.v && MI.v.R, V, 0);
  if (!deckt || !OV.ready) { ovWork(OV.ready ? 2 : 8, OV); ovFresh(OV); }   /* grobes Bild als Unterlage. 58-TEMPO: nicht mehr ständig neu, solange das gute Bild alles deckt – die weite Stufe zieht es selbst nach */
  const st = 1, v = MI.v;   /* 74-WEIT: Dunst, Schein und Rand bleiben voll – die weite Stufe hat sie jetzt auch */
  miDunst(cx, cy); const w0 = MI.w, fert = deckt ? miFertig(st) : null;
  const t1 = performance.now(), k = cx + ',' + cy + ',' + SCALE.toFixed(4) + (ghost ? ',' + ghost.x + ',' + ghost.y + ',' + SIM.rot : ''), takt = clamp((MI.mk || 4) * (co ? 7 : 5), co ? 33 : 20, co ? 125 : 70), neuB = t1 - MI.tB > takt && !(paused && MI.bew && MI.bew.cx === cx && MI.bew.cy === cy && t1 - MI.tB < 250);   /* 58-TEMPO: Handy – Bewegtes so oft, wie es das Gerät leicht schafft (8–30-mal je Sekunde) */
  if (!neuB && k === ovKey && n0 === MI.v && w0 === MI.w) return; const camMoved = k !== ovKey; ovKey = k;
  if (neuB || !MI.bew) { MI.tB = t1; try { miBew(cx, cy, st); } catch (e) { if (!MI.err) { MI.err = 1; console.error('49-FERN', e); } } } const t2 = performance.now(); if (neuB) MI.mk = (MI.mk || 6) * 0.8 + (t2 - t1) * 0.2;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false;
  const S = MI.st || (MI.st = { cv: A.cv(VW, VH), key: '' }), sk = fert ? k + '|' + fert.key : ''; if (fert && S.key === sk) ctx.drawImage(S.cv, 0, 0);   /* ruhige Kamera: fertiges Bild samt Rand */
  else { if (!fert || cx < 0 || cy < 0 || cx + VW > (W & ~3) || cy + VH > (H & ~3)) { ctx.fillStyle = F.day > 0.5 ? '#9fb1bb' : '#1c2533'; ctx.fillRect(0, 0, VW + 2, VH + 2); }
    if (fert) ctx.drawImage(fert.cv, fert.R[0] - cx, fert.R[1] - cy);
    else { if (!deckt) { if (OV.ready) { ctx.imageSmoothingEnabled = true; ctx.drawImage(OV.cv, -cx, -cy, OV.ow * OV.f, OV.oh * OV.f); ctx.imageSmoothingEnabled = false; } else { ctx.fillStyle = F.day > 0.5 ? (F.snowL > 3 ? '#dfe6ec' : '#4f7a2c') : (F.snowL > 3 ? '#5a6488' : '#22341f'); ctx.beginPath(); [[0, 0], [MW, 0], [MW, MH], [0, MH]].forEach(([a, b], i) => { const [x, y] = toScreen(a * 16, b * 16, 0); i ? ctx.lineTo(x - cx, y - cy) : ctx.moveTo(x - cx, y - cy); }); ctx.closePath(); ctx.fill(); } }
      if (v) ctx.drawImage(v.cv, v.R[0] - cx, v.R[1] - cy); else if (MI.job) ctx.drawImage(MI.job.b.cv, MI.job.R[0] - cx, MI.job.R[1] - cy);
      ctx.imageSmoothingEnabled = true; if (st > 0.01) { const da = MI.du && MI.du.da; if (da) { ctx.globalAlpha = st; ctx.drawImage(da.cv, da.ox * 4 - cx, da.oy * 4 - cy, da.w * 4, da.h * 4); ctx.globalAlpha = 1; } } ctx.imageSmoothingEnabled = false; }
    if (st > 0.01) ctx.drawImage(miVigBild(st), 0, 0);
    if (fert && !camMoved) { if (S.cv.width !== VW || S.cv.height !== VH) { S.cv.width = VW; S.cv.height = VH; } const sx = S.cv.getContext('2d', { alpha: false }); sx.drawImage(cvs, 0, 0); S.key = sk; } }
  if (MI.bew) ctx.drawImage(MI.bew.cv, MI.bew.cx - cx, MI.bew.cy - cy);
  rauchMalen(cx, cy); ctx.imageSmoothingEnabled = false;   /* 61-RAUCH: dieselben Wölkchen wie nah */
  /* Regen und Schnee fallen weiter (gleiche Dichte und Farbe wie nah, Lage aus der Uhr gerechnet) */
  if (st > 0.01 && (F.rain || F.snowF > 0.05)) { const sn = !F.rain, n = Math.round(Math.min(420, VW * VH / (sn ? 260 : 420)) * (sn ? F.snowF : 1) * ((window.GQ && GQ.rainK) || 1)), tm = (paused ? MI.rT || 0 : MI.rT = t0) / 1000, fr = x => x - Math.floor(x), v = k => TM[Math.min(8191, (k * F.exp * 1024) | 0)] | 0, a = F.amb, su = F.sun; ctx.globalAlpha = st * (sn ? 0.75 : 0.34);
    ctx.fillStyle = sn ? 'rgb(' + v((a[0] + su[0]) * 2.1 + 0.1) + ',' + v((a[1] + su[1]) * 2.15 + 0.12) + ',' + v((a[2] + su[2]) * 2.25 + 0.16) + ')' : 'rgb(' + v(a[0] * 2.2 + 0.25) + ',' + v(a[1] * 2.2 + 0.27) + ',' + v(a[2] * 2.2 + 0.32) + ')';
    for (let k = 0; k < n; k++) { const h = fr(k * 0.61803), g = fr(k * 0.7548777 + 0.31), b = sn ? 12 + h * 8 : 170 + h * 50; ctx.fillRect(Math.floor(fr(g + (sn ? Math.sin(tm * (0.6 + h) + k) * 3 + tm * 2 : tm * 14) / VW) * VW), Math.floor(fr(h * 7.3 + tm * b / VH) * (VH + 8)) - 6, 1, sn ? 1 : 5); } ctx.globalAlpha = 1; }
  const cam0 = { x: cx, y: cy }, d = 1 / SCALE; ctx.setTransform(d, 0, 0, d, 0, 0); const t3 = performance.now();
  if (window.VIERTEL && VIERTEL.drawOv) VIERTEL.drawOv(ctx, toScreen, cam0, SCALE, sw, sh, F.dark, tk);
  if (window.BAUANTRAG && BAUANTRAG.weltAn) BAUANTRAG.drawOv(ctx, toScreen, cam0, SCALE, sw, sh, F.dark, tk);
  if (window.REPARATUR) REPARATUR.drawOv(ctx, toScreen, cam0, SCALE, sw, sh, F.dark, tk);
  { const X0 = (0 - cx) * SCALE, Y0 = (0 - cy) * SCALE; if (X0 > -20 || Y0 > -20 || X0 + W * SCALE < sw + 20 || Y0 + H * SCALE < sh + 20) drawClouds(sw, sh, tk); }   /* Wolken nur, wenn der Rand der Karte in der Nähe ist */
  if (ghost && window.OVGHOST) try { OVGHOST(ctx, toScreen, cam0, SCALE, ghost); } catch (e) { /* 31-WUNSCH2 */ }
  { const nw = performance.now(); if (camMoved || !OVL || OVL.style.display === 'none' || nw - ovLT > 500) { ovLT = nw; ovLabels(true); } }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; const t4 = performance.now(); MI.ms = { boden: +(t1 - t0).toFixed(1), bew: +(t2 - t1).toFixed(1), bild: +(t3 - t2).toFixed(1), rest: +(t4 - t3).toFixed(1), n: MI.bew && MI.bew.n };
}
// zwei Farben eines Figuren- oder Auto-Bildes (obere / untere Hälfte), im jetzigen Licht
const PFA = new WeakMap(); function punktFarbe(sp, auto, id) { if (!sp || !sp.alb) return F.day > 0.5 ? [['#4a3020', '#6a4a8a'], ['#3a2a1a', '#3a6a9a'], ['#c8a060', '#a84a3a']][id % 3] : ['#6a5a5a', '#5a5a80']; let c = PFA.get(sp); if (!c) { c = [[0, 0, 0, 0], [0, 0, 0, 0]]; for (let y = 0; y < sp.h; y++) for (let x = 0; x < sp.w; x++) { const k = y * sp.w + x; if (sp.a ? sp.a[k] < 0.5 : sp.dep[k] < -1e8) continue; const q = c[y < sp.ay - (auto ? 5 : 4) ? 0 : 1]; q[0] += sp.alb[k * 3]; q[1] += sp.alb[k * 3 + 1]; q[2] += sp.alb[k * 3 + 2]; q[3]++; } PFA.set(sp, c); }
  if (c.v === F.ver) return c.f; c.v = F.ver; const t = (q, k) => TM[Math.min(8191, Math.max(0, (q[k] / Math.max(1, q[3]) * (F.amb[k] + F.sun[k] * 0.7 + F.lamp * 0.12) * F.exp * 1024) | 0))] | 0; return c.f = c.map(q => 'rgb(' + t(q, 0) + ',' + t(q, 1) + ',' + t(q, 2) + ')'); }
function renderOverview(real) {
  { const war = MI.stufe, wird = miStufe() ? 1 : 2, kp = war && war !== wird && keepOld(true); ovGroesse(); if (kp) { putOld(); fadeOld(); } }   /* 49-FERN: mittlere ↔ weite Stufe weich */
  F = frameLight(); if (miStufe()) return renderMitte(real); const S = SIM.S, sw = innerWidth, sh = innerHeight, d = cvs.width / sw, tk = SIM.clockT;
  if (MI.v && !(MI.fT > performance.now())) { if (MI.fT) { miFrei(); MI.fT = 0; } else MI.fT = performance.now() + 4000; }   /* länger ganz draußen: Speicher der mittleren Stufe frei */
  const mid = false, Q = OV, wasReady = Q.ready, n0 = Q.n; ovWork(Q.ready ? 4 : 40, Q); ovFresh(Q); const under = false, Src = OV;
  // nur neu zeichnen, wenn sich etwas geändert hat (Kamera/Zoom, neues Zwischenbild) oder alle 1/12 s (Punkte, Wolken)
  const k = cam.x.toFixed(1) + ',' + cam.y.toFixed(1) + ',' + SCALE.toFixed(4) + ',' + cvs.width + (ghost ? ',' + ghost.x + ',' + ghost.y + ',' + SIM.rot : '') /* 31-WUNSCH2 */; ovT += real;
  if (k === ovKey && ovT < 1 / 12 && wasReady && n0 === Q.n) return; const camMoved = k !== ovKey; ovKey = k; ovT = 0;
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = F.day > 0.5 ? '#9fb1bb' : '#1c2533'; ctx.fillRect(0, 0, sw, sh);
  if (!Src.ready && !OV.ready) { ctx.fillStyle = F.day > 0.5 ? (F.snowL > 3 ? '#dfe6ec' : '#639036') : (F.snowL > 3 ? '#5a6488' : '#22341f'); ctx.beginPath(); [[0, 0], [MW, 0], [MW, MH], [0, MH]].forEach(([a, b], i) => { const [x, y] = toScreen(a * 16, b * 16, 0), X = (x - cam.x) * SCALE, Y = (y - cam.y) * SCALE; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill(); }   /* 48-FEHLER: solange noch kein Zwischenbild da ist, ruhige Wiese statt leerem Himmel */
  if (under && Src !== OV && OV.ready) { ctx.imageSmoothingEnabled = SCALE * OV.f < 1.6; ctx.drawImage(OV.cv, 0, 0, OV.ow, OV.oh, -cam.x * SCALE, -cam.y * SCALE, OV.ow * OV.f * SCALE, OV.oh * OV.f * SCALE); }
  if (Src.ready) { ctx.imageSmoothingEnabled = Src.fine ? SCALE < 1 : SCALE * Src.f < 1.6; ctx.drawImage(Src.cv, 0, 0, Src.ow, Src.oh, -cam.x * SCALE, -cam.y * SCALE, Src.ow * Src.f * SCALE, Src.oh * Src.f * SCALE); }
  /* 45-NEBEL */ if (window.GRAFIK36 && G36.nebelOv && Src.ready) { const nv = G36.nebelOv({ FW4, FH4, OX, OY, Tm: SIM.clockT, ex: F.exp, TM }); if (nv) { ctx.imageSmoothingEnabled = true; ctx.drawImage(nv, 0, 0, FW4, FH4, -cam.x * SCALE, -cam.y * SCALE, FW4 * 4 * SCALE, FH4 * 4 * SCALE); } }   /* Übersicht: derselbe Bodennebel, vereinfacht */
  // 49-FERN: Leute als winzige Gestalten (Kopf und Kleidung in ihren Farben), Autos in Wagenfarbe – von hinten nach vorne
  { const L = []; for (const p of S.people) if (p.st !== 'in' && p.st !== 'away') L.push([p.x, p.y - 3, p]); for (const c of SIM.cars || []) L.push([c.x, c.y, null, c]); L.sort((a, b) => a[0] + a[1] - b[0] - b[1]); const e = 1 / d, u = Math.max(e, SCALE * 3), sh2 = 'rgba(20,16,30,.3)';
    for (const [x, y, p, c] of L) { const [sx, sy] = toScreen(x, y, 0), X = (sx - cam.x) * SCALE, Y = (sy - cam.y) * SCALE; if (X < -9 || Y < -9 || X > sw + 9 || Y > sh + 9) continue; if (p) { const f = punktFarbe(p._spr, 0, p.id); ctx.fillStyle = sh2; ctx.fillRect(X - u * 0.6, Y - u * 0.3, u * 1.5, u * 0.5); ctx.fillStyle = f[1]; ctx.fillRect(X - u / 2, Y - u * 1.4, u, u * 1.4); ctx.fillStyle = f[0]; ctx.fillRect(X - u / 2, Y - u * 2.3, u, u); }
      else { const f = punktFarbe(window.STRASSENART ? STRASSENART.auto(c) : A.model('pkw', (c.dir & 1) | c.v), 1, 0), w = Math.max(2 * e, SCALE * 11), h = Math.max(e, SCALE * 6); ctx.fillStyle = sh2; ctx.fillRect(X - w / 2, Y - h * 0.2, w, h * 0.6); ctx.fillStyle = f[1]; ctx.fillRect(X - w / 2, Y - h * 0.8, w, h); ctx.fillStyle = f[0]; ctx.fillRect(X - w * 0.3, Y - h * 1.3, w * 0.6, h * 0.7); } } }
  if (mid && window.VIERTEL && VIERTEL.drawOv) VIERTEL.drawOv(ctx, toScreen, cam, SCALE, sw, sh, F.dark, tk);
  if (window.BAUANTRAG && BAUANTRAG.weltAn /* 28-BAUPLATZ */ /* 31-WUNSCH2: auch ganz weit draußen */) BAUANTRAG.drawOv(ctx, toScreen, cam, SCALE, sw, sh, F.dark, tk);   // BAUANTRAG
  if (mid && window.REPARATUR) REPARATUR.drawOv(ctx, toScreen, cam, SCALE, sw, sh, F.dark, tk);   // REPARATUR R14: Schilder in der mittleren Stufe   // VIERTEL: Holzschilder auch in der mittleren Stufe
  if (Src.ready && Src.bc) { const X = -cam.x * SCALE, Y = -cam.y * SCALE, w = FW4 * 4 * SCALE, h = FH4 * 4 * SCALE, bl = window.GQ && GQ.bloom != null ? GQ.bloom : 2, du = dunstMittel(); ctx.imageSmoothingEnabled = true;   /* 74-WEIT: Dunst, Lampenschein und Randabdunkelung wie nah */
    ctx.globalAlpha = du[3]; ctx.fillStyle = 'rgb(' + (du[0] | 0) + ',' + (du[1] | 0) + ',' + (du[2] | 0) + ')'; ctx.fillRect(X, Y, w, h); if (bl > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, nachtLicht(1) * (0.32 + F.dark * 0.22)); ctx.drawImage(Src.bc, X, Y, w, h); if (bl > 1) { ctx.globalAlpha = Math.min(1, nachtLicht(1) * (0.18 + F.dark * 0.12)); ctx.drawImage(Src.bc, X - 6 * SCALE, Y - 4 * SCALE, w + 12 * SCALE, h + 8 * SCALE); } } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  drawClouds(sw, sh, tk); ctx.imageSmoothingEnabled = true; ctx.drawImage(vigKlein(1).cv, 0, 0, sw, sh);
  if (ghost && window.OVGHOST) try { OVGHOST(ctx, toScreen, cam, SCALE, ghost); } catch (e) { /* 31-WUNSCH2: Bau-Schatten in der Umschau (ui.js) */ }
  { const nw = performance.now(); if (camMoved || !OVL || OVL.style.display === 'none' || nw - ovLT > 500) { ovLT = nw; ovLabels(true); } }   // GEBIET: 2× je Sekunde neu prüfen (Fenster zu/auf, Gold, Kauf)
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
}
const TMD = new Uint8Array(16 * 8192); for (let d = 0; d < 16; d++) for (let i = 0; i < 8192; i++) TMD[(d << 13) + i] = (TM[i] + BAY[d]) | 0;   /* 32-FPS: Tonwert je Dither-Stufe (gleiche Rechnung wie im Bild-Durchgang) */
let SZ = new Uint8Array(0), SZq = null, SBf = null;   /* 36-GRAFIK Bodennebel 2: SZ = Höhen-Stufe der Figuren/Autos je Bildpunkt, SBf = Nebel-Puffer dieses Bildes */
let BLANY = 1;   /* 32-FPS: hat das Leuchtbild dieses Bildes einen hellen Punkt? */
function finalPass(cx, cy, F) {
  // 7) Zusammenführen: Nebel, Vignette, Tonwert, Dithering, Glanz-Schein
  const ex = F.exp, night = F.dark, offx = cx & 3, offy = cy & 3;
  const tq = !window.FPS32_AUS;   /* 32-FPS */
  const sb = SBf, sz = SZ, ZT = sb ? G36.swZT : null;   /* 36-GRAFIK */
  if (sb) { const C = G36.sw.c, q = ex * 1024, t = v => TM[Math.min(8191, (v * q) | 0)] | 0; G36.sw.css = 'rgb(' + t(C[3]) + ',' + t(C[4]) + ',' + t(C[5]) + ')'; }   /* 45-NEBEL: Nebelfarbe als Bildschirm-Farbe (für Enten/Boote auf eigener Leinwand) */
  const gzL = SPG && window.GRAFIK36 && G36.teile.glanz ? G36.bahnLicht(F) : null, gzS = gzL ? SPG : null, gzP = gzL ? gzL.p : null, gzT = gzL ? gzL.s : null; NAPI.gz = gzL;   /* 36-GRAFIK Glanz: Lichtbahnen auf nassem Boden */
  const bd = bloomImg.data; bd.fill(0); BLANY = 0; const bth = 2.4 + F.day * 3.5;
  const vk = 0.5 + night * 0.5, bnight = 1 + night * 0.05; const g36b = !!(window.GRAFIK36 && G36.teile.licht) && (window.GQ && GQ.bloom != null ? GQ.bloom : 2) > 0; NAPI.g36bl = g36b;   /* 36-GRAFIK */
  if (!VXT || VXT.length !== VW) { VXT = new Float32Array(VW); FROW = new Float32Array(fw * 4); }
  for (let x = 0; x < VW; x++) { const vx = x / VW - 0.5; VXT[x] = vx * vx; }
  for (let y = 0; y < VH; y++) {
    const fy = (y + offy) / 4, y0 = fy | 0, ty = fy - y0, vy = y / VH - 0.5, vy2 = vy * vy;
    // Nebelzeile zwischen zwei Gitterzeilen vorinterpolieren
    const r0 = y0 * fw * 4, r1 = r0 + fw * 4;
    for (let k = 0; k < fw * 4; k++) FROW[k] = fogD[r0 + k] + (fogD[r1 + k] - fogD[r0 + k]) * ty;
    const dy4 = (y & 3) << 2, brow = (y & 3) === 0; const g36by = ((y + offy) >> 2) * fw;
    // Nebel je Zeile in Schritten fortschreiben (linear zwischen zwei Gitterspalten) statt je Bildpunkt neu zu interpolieren – gleiches Ergebnis, weniger Rechnen
    let fd = 0, fcr = 0, fcg = 0, fcb = 0, dd = 0, dcr = 0, dcg = 0, dcb = 0; const vbase = (1 - vy2 * vk) * ex, vkx = vk * ex;
    { const xo = offx, j0 = (xo >> 2) << 2, j1 = j0 + 4, tx = (xo & 3) * 0.25; dd = (FROW[j1] - FROW[j0]) * 0.25; dcr = (FROW[j1 + 1] - FROW[j0 + 1]) * 0.25; dcg = (FROW[j1 + 2] - FROW[j0 + 2]) * 0.25; dcb = (FROW[j1 + 3] - FROW[j0 + 3]) * 0.25; fd = FROW[j0] + (FROW[j1] - FROW[j0]) * tx; fcr = FROW[j0 + 1] + (FROW[j1 + 1] - FROW[j0 + 1]) * tx; fcg = FROW[j0 + 2] + (FROW[j1 + 2] - FROW[j0 + 2]) * tx; fcb = FROW[j0 + 3] + (FROW[j1 + 3] - FROW[j0 + 3]) * tx; }
    for (let x = 0, o = y * VW; x < VW; x++, o++) {
      if (x && !((x + offx) & 3)) { const j0 = ((x + offx) >> 2) << 2, j1 = j0 + 4; fd = FROW[j0]; fcr = FROW[j0 + 1]; fcg = FROW[j0 + 2]; fcb = FROW[j0 + 3]; dd = (FROW[j1] - fd) * 0.25; dcr = (FROW[j1 + 1] - fcr) * 0.25; dcg = (FROW[j1 + 2] - fcg) * 0.25; dcb = (FROW[j1 + 3] - fcb) * 0.25; }
      let r = fR[o], g = fG[o], b = fB[o];
      if (gzS) { const sq = gzS[(y + cy) * W + cx + x]; if (sq && !NOF[o]) { let st = gzT[sq & 15]; if (st && sb) { const fa = sb[o] & 255; if (fa) st *= fa > 250 ? 0 : 1 - fa * 0.004; }   /* unter Bodennebel schwächer */ if (st) { const q = (sq >> 4) * 3; r += gzP[q] * st; g += gzP[q + 1] * st; b += gzP[q + 2] * st; } } }
      let nb = 0; if (sb) { const s = sb[o]; if (s & 255) { nb = 1; let a = (s & 255) * (1 / 510); const zc = sz[o]; if (zc) a *= ZT[zc]; else if (NOF[o]) a = 0; if (a) { r += (((s >>> 8) & 255) * (1 / 120) - r) * a; g += (((s >>> 16) & 255) * (1 / 120) - g) * a; b += ((s >>> 24) * (1 / 120) - b) * a; } } }   /* 36-GRAFIK: Bodennebel 2 */
      if (fd > 0.003 && !NOF[o]) { r += (fcr - r) * fd; g += (fcg - g) * fd; b += (fcb - b) * fd; }
      fd += dd; fcr += dcr; fcg += dcg; fcb += dcb;
      const vig = vbase - VXT[x] * vkx;
      r *= vig; g *= vig; b *= vig * bnight;
      if (g36b) { if (!nb && r + g + b > bth) {   /* Nebel-Punkte leuchten nicht nach (kein weicher Schein über den Schwaden) */ const k = Math.min(1, (r + g + b - bth) * 0.35) * 0.55, bi = (g36by + ((x + offx) >> 2)) * 4, v = g * 90 * k; if (v > bd[bi + 1]) { bd[bi] = Math.min(255, r * 90 * k); bd[bi + 1] = Math.min(255, v); bd[bi + 2] = Math.min(255, b * 90 * k); bd[bi + 3] = 255; BLANY = 1; } } }   /* 36-GRAFIK: Schein mittig – Raster fest in der Welt, hellster Punkt je Zelle */
      else if (brow && !(x & 3)) { const l = r + g + b; if (!nb && l > bth) { const k = Math.min(1, (l - bth) * 0.35), bi = ((y >> 2) * fw + (x >> 2)) * 4; bd[bi] = Math.min(255, r * 90 * k); bd[bi + 1] = Math.min(255, g * 90 * k); bd[bi + 2] = Math.min(255, b * 90 * k); bd[bi + 3] = 255; BLANY = 1; } }
      let ri = (r * 1024) | 0, gi = (g * 1024) | 0, bi2 = (b * 1024) | 0; if (ri > 8191) ri = 8191; else if (ri < 0) ri = 0; if (gi > 8191) gi = 8191; else if (gi < 0) gi = 0; if (bi2 > 8191) bi2 = 8191; else if (bi2 < 0) bi2 = 0;
      if (tq) { const dO = (dy4 | (x & 3)) << 13; buf32[o] = 0xff000000 | (TMD[dO + bi2] << 16) | (TMD[dO + gi] << 8) | TMD[dO + ri]; continue; }   /* 32-FPS: Tonwert + Dithering aus fertiger Tabelle (bitgleich) */
      const dth = BAY[dy4 | (x & 3)];
      buf32[o] = 0xff000000 | (((TM[bi2] + dth) | 0) << 16) | (((TM[gi] + dth) | 0) << 8) | ((TM[ri] + dth) | 0);
    }
  }
}
// 27B-LEISTUNG: Nebel-Durchgang (6) aus render() herausgelöst – gleicher Code
function fogPass(cx, cy, Tm, sun, lamp) {
  smk.fill(0);
  const ox4 = Math.floor(cx / 4), oy4 = Math.floor(cy / 4);
  const g36 = !!window.GRAFIK36, g36r = g36 && G36.teile.rauch, g36l = g36 && G36.teile.rand;   /* 36-GRAFIK */
  for (const p of vparts) if (p.k === 'smoke' && !(g36r && !p.fog)) {
    const [sx, sy] = toScreen(p.x, p.y, p.z), gx = sx / 4 - ox4, gy = sy / 4 - oy4, rr = (p.r + p.t * (p.fog ? 3.5 : 2.2)) / 4, a = Math.sin(Math.PI * p.t / p.life) * (p.fog ? 0.5 * (p.m || 1) : p.steam ? 0.36 : 0.42) * (1 - F.dark * 0.3);
    const rx = p.fog ? rr * 1.7 + 1.6 : rr, af = p.fog ? a * (0.95 - 0.83 * F.day) : a;   /* 74-REST: Nebelmaschinen und Friedhof: breiter, flacher Schleier mit weichem Saum statt Klötzchen; am Tag nur ein Hauch */
    for (let y = Math.max(0, Math.floor(gy - rx)); y <= Math.min(fh - 1, gy + rx); y++) for (let x = Math.max(0, Math.floor(gx - rx)); x <= Math.min(fw - 1, gx + rx); x++) { const ex = x - gx, ey = (y - gy) * (p.fog ? 1.9 : 1.2), q = (ex * ex + ey * ey) / (rx * rx); if (q < 1) smk[y * fw + x] += (p.fog ? (1 - q) * (1 - q) : 1 - q) * af; }
  }
  const S0 = SIM.S, dl = SIM.dayLight(), morning = S0.time > 0.16 && S0.time < 0.42 ? Math.sin((S0.time - 0.16) / 0.26 * Math.PI) : 0;
  const fk = SIM.fogK, fogA = (0.035 + morning * 0.2 + F.dark * 0.16 + F.wet * 0.2) * fk + Math.max(0, fk - 0.55) * 0.3 * Math.max(F.dark, morning); // Herz des Tals lichtet den Nebel
  const fb = mix3(FOGN, FOGD, F.day), lockC = mix3(LOCKN, LOCKD, F.day);
  const fbr = fb[0] * 0.6 + sun[0] * 0.18, fbg = fb[1] * 0.6 + sun[1] * 0.18, fbb = fb[2] * 0.6 + sun[2] * 0.18;
  const wnd = Tm * (0.05 + 0.02 * Math.sin(Tm * 0.02));
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    const gx = x + ox4, gy = y + oy4, sx = gx * 4 + 2 - OX, sy = gy * 4 + 2 - OY, X = sy + sx / 2, Y = sy - sx / 2;
    let n = vnoise(X * 0.016 + wnd * 0.9, Y * 0.022 - Tm * 0.012, 41) * 0.62 + vnoise(X * 0.045 - Tm * 0.03, Y * 0.05 + Tm * 0.02, 42) * 0.38;
    let d = clamp((n - 0.3) * 1.9, 0, 1) * fogA; if (g36) d *= G36.dunstK();   /* 36-GRAFIK */
    let lr = fbr, lg = fbg, lb = fbb;
    const inMap = gx >= 0 && gy >= 0 && gx < FW4 && gy < FH4, ci = gy * FW4 + gx;
    if (inMap) {
      const fm = FMM[ci]; if (fm > 0) d += fm * (0.35 + 0.45 * n);
      const k3 = ci * 3; lr += FLM[k3] * lamp * 0.16; lg += FLM[k3 + 1] * lamp * 0.16; lb += FLM[k3 + 2] * lamp * 0.16;
    }
    const sm = smk[y * fw + x]; if (sm > 0) d += sm;
    let lk = g36l ? 0 /* 36-GRAFIK: Kartenrand malt G36.welt */ : inMap ? LKM[ci] : 1;
    if (lk > 0.01) { const nz = vnoise(X * 0.035 + Tm * 0.08, Y * 0.04 - Tm * 0.03, 43); if (lk < 0.99) lk = clamp(lk + (nz - 0.5) * 2.4 * lk * (1 - lk), 0, 1);   /* NEBELRAND: Rand wogt leicht */ const dn = lk * (0.84 + 0.14 * nz); if (dn > d) { const q = clamp((dn - d) * 2, 0, 1); lr += (lockC[0] * 0.9 - lr) * q * lk; lg += (lockC[1] * 0.9 - lg) * q * lk; lb += (lockC[2] * 0.9 - lb) * q * lk; d = dn; } }
    const j = (y * fw + x) * 4; fogD[j] = Math.min(0.94, d); fogD[j + 1] = lr; fogD[j + 2] = lg; fogD[j + 3] = lb;
  }
}
// 27B-LEISTUNG: Welt-Durchgang (1) aus render() herausgelöst – gleicher Code, nur eigene Funktion
const WSQ = 16383.75, WSD = 1 / WSQ, wsq = v => { const q = Math.sqrt(v) * WSQ + 0.5 | 0; return q > 65535 ? 65535 : q; };   /* 31-PERF4: Wurzel-Kode für WS (NaN/negativ → 0) */
/* 48-FEHLER: Feld liegt auf der Karte, ist aber noch nicht gebacken → schlichter Boden in der Farbe des Geländes statt Kartenrand (0 = Punkt außerhalb der Karte) */
const ROH = { 0: [0.089, 0.252, 0.029], 1: [0.2, 0.185, 0.14], 2: [0.009, 0.051, 0.08], 3: [0.125, 0.101, 0.039], 4: [0.135, 0.132, 0.115], 5: [0.135, 0.132, 0.115], 6: [0.135, 0.132, 0.115], 7: [0.125, 0.101, 0.039] } /* gemessener Mittelwert des gebackenen Bodens (linear) */, ROHC = [0, 0, 0];
function rohBoden(px, py, F) { const sx = (px - OX) / 2, sy = py - OY, tx = Math.floor((sy + sx) / 16), ty = Math.floor((sy - sx) / 16); if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return 0;
  const t = SIM.ter(tx, ty), c = ROH[t] || ROH[0], q = t === 2 ? 0 : t > 3 && t < 7 ? 0 : Math.min(1, (F.snowL || 0) / 8), v = 0.95 + (((px >> 1) * 7 + py * 13) & 7) * 0.014;
  const e = t === 2 && window.BOOTE ? BOOTE.eisQ || 0 : 0;
  for (let k = 0; k < 3; k++) ROHC[k] = (c[k] + (SNA[k] * 0.95 - c[k]) * q + (ICE[k] - c[k]) * e) * v * (F.amb[k] * 0.9 + F.sun[k] * 0.6); return 1; }
function worldPass(cx, cy, Tm, ar, ag, ab, sr, sg, sb, il, ie, skyR, skyG, skyB, wetAmt, T) {   /* 49-FERN: T = nur diese Rechtecke [x0, y0, x1, y1, …] rechnen (Übersicht), ohne Ruhebild und Bänder */
  const ICEQ = window.BOOTE ? BOOTE.eisQ : 0;   // 29-BOOTE: zugefrorener See (0–1)
  const wsig = Math.round(F.sunI * 160) + ',' + Math.round(F.dark * 160) + ',' + Math.round(F.warm * 80) + ',' + Math.round(F.wet * 100) + (F.rain ? 'r' : '') + 's' + F.snowL + 'i' + Math.round(ICEQ * 20) + (F.g36k || '') /* 36-GRAFIK */;   // 28-WINTER: Schneestufe   // 29-BOOTE: Eis
  if (!WS.r) { WS.r = new Uint16Array(N); WS.g = new Uint16Array(N); WS.b = new Uint16Array(N); WS.v = new Uint16Array(N); WS.a = new Uint8Array(N); }   /* 31-PERF4: r/g/b als Wurzel-Kode (Uint16, Wert = (q / WSQ)², bis 16) statt Float32 – 20 MB weniger, Abweichung < 0,2 % */
  if (WS.sig !== wsig) { const wn = [Math.round(F.sunI * 160), Math.round(F.dark * 160), Math.round(F.warm * 80), Math.round(F.wet * 100)], wk = (F.rain ? 'r' : '') + 's' + F.snowL + 'i' + Math.round(ICEQ * 20) /* 36-GRAFIK: F.g36k steht nur im Schlüssel wsig – kleine Farbschritte laufen so wie bisher in 4 Bändern statt auf einmal */, B0 = WS.n0;
    /* 32-FPS: kleiner Lichtschritt (Dämmerung, Schnee-Himmel blendet ein) → nicht alles auf einmal neu beleuchten, sondern in 4 Zeilen-Bändern über 4 Bilder; Rest bleibt höchstens wenige 1/160-Schritte alt (unsichtbar). Großer Sprung, Regen, Schnee-/Eisstufe → sofort alles wie bisher */
    const small = !window.FPS32_AUS && B0 && WS.wk === wk && Math.abs(wn[0] - B0[0]) <= 4 && Math.abs(wn[1] - B0[1]) <= 4 && Math.abs(wn[2] - B0[2]) <= 2 && Math.abs(wn[3] - B0[3]) <= 3;
    /* 58-TEMPO: Tagsüber kam alle paar Bilder ein winziger Lichtschritt, das ganze Bild wurde fast ununterbrochen neu beleuchtet. Jetzt sammeln sich kleine Schritte höchstens 0,8 s (unter 2 % Helligkeit) */
    const jz = performance.now(); if (small && WS.sig !== '' && !FOTOR && (WS.cyc >= 0 || jz - (WS.tL || 0) < 800)) { if (WS.cyc >= 0) WS.tL = jz; } else {
    WS.sig = wsig; WS.wk = wk; WS.n1 = wn; WS.tL = jz;
    if (++WS.ver > 65000) { WS.v.fill(0); WS.ver = 1; WS.ok = 1; WS.cyc = -1; WS.n0 = wn; }
    else if (small) { if (!(WS.cyc >= 0)) { WS.cyc = 0; WS.cv = WS.ver; WS.cn = wn; } }
    else { WS.ok = WS.ver; WS.cyc = -1; WS.n0 = wn; } } }
  if (!WS.ok) WS.ok = WS.ver;
  const rb0 = WS.cyc >= 0 && !T ? WS.cyc : 1e9, rb1 = rb0 + Math.ceil(VH / 4), okV = WS.ok, cvV = WS.cv;   /* 32-FPS: Zeilen rb0…rb1 dieses Bildes müssen mindestens Stand cv haben, alle anderen mindestens ok */
  const GZ = window.NAT73 && !FOTOR && window.NAH && NAH.alpha >= 1 && SCALE >= 4 || window.NAT73 && FOTOR && SCALE >= 4 ? null : F.glanz || null;   /* 36-GRAFIK, 73-NATUR: ab Zoom 4 mit feiner Ebene ohne die groben Glitzer-Rechtecke – dort liegen feine Wellenlinien (art-natur73.js welle) */
  const GB = SPG && window.GRAFIK36 && G36.teile.glanz ? G36.bahnLicht(F) : null, gbd = GB ? GB.d : 1, GBC = GB ? GB.c : null;   /* 36-GRAFIK Glanz: nasser Boden (dunkler, Hauch Himmel, die Lichtbahnen kommen erst beim Zusammenführen dazu) – liegt danach im Welt-Zwischenspeicher */
  const g36R = !!(window.GRAFIK36 && G36.teile.rand), RC36 = g36R ? G36.rc : null; if (g36R) { G36.randInit({ LKM, FW4, FH4, W, H }); NAPI.g36o = G36.ro; }   /* 36-GRAFIK */
  const ver = WS.ver, WR = WS.r, WG = WS.g, WB = WS.b, WVv = WS.v, WA = WS.a, rn = F.rain, sl = Math.round(F.snowL * 21.25);   // 28-WINTER: sl = Schneehöhe ×255
  /* 32-FPS: ruhiges Bild (Kamera, Lichtstand, gebackene Welt gleich, kein Band offen) → statische Welt aus dem letzten Bild kopieren, nur bewegtes Wasser/Pfützen neu (gleiche Rechnung wie unten) */
  const nV = VW * VH, wbKey = window.FPS32_AUS ? '' : cx + ',' + cy + ',' + VW + ',' + VH + ',' + ver + ',' + okV + ',' + (WS.cyc >= 0 ? 'c' : '');
  if (!T && WB0.r && WB0.key === wbKey && wbKey && WS.cyc < 0 && WB0.r.length >= nV) { fR.set(WB0.r.subarray(0, nV)); fG.set(WB0.g.subarray(0, nV)); fB.set(WB0.b.subarray(0, nV)); const L = WB0.wl;
    for (let q = 0, m = WB0.wn; q < m; q++) { const o = L[q], y = (o / VW) | 0, x = o - y * VW, i = (y + cy) * W + cx + x, k = KIND[i];
      let r = WR[i] * WSD, g = WG[i] * WSD, b = WB[i] * WSD; r *= r; g *= g; b *= b;
      let wk = WETB[i] * (1 / 255); if (k === 1) wk *= wetAmt;
      let rip = 1;
      if (k === 3) rip = 0.82 + 0.18 * Math.sin((x + cx) * 0.55 + (y + cy) * 1.3 + Tm * 2.2) * Math.sin((x + cx) * 0.21 - Tm * 1.1 + (y + cy) * 0.15);
      if (rn) rip *= RIP[((y + cy) % 7) * 9 + (x + cx) % 9];
      const sk2 = k === 3 ? wk * (0.42 + 0.25 * (rip - 0.82)) : wk;
      fR[o] = r * rip + skyR * sk2; fG[o] = g * rip + skyG * sk2; fB[o] = b * rip + skyB * sk2; if (GZ && k === 3) { const gq = G36.glitz(x + cx, y + cy, Tm); if (gq) { const q = gq === 2 ? 1.5 : 0.3; fR[o] += GZ[0] * q; fG[o] += GZ[1] * q; fB[o] += GZ[2] * q; } } /* 36-GRAFIK */ }
    WB0.hit++; return; }
  if (!T && (!WB0.wl || WB0.wl.length < nV)) WB0.wl = new Int32Array(VB.cap); const WLs = T ? null : WB0.wl; let wln = 0;
  for (let tq = 0, tn = T ? T.length : 4; tq < tn; tq += 4) { const tx0 = T ? T[tq] : 0, ty0 = T ? T[tq + 1] : 0, tx1 = T ? T[tq + 2] : VW, ty1 = T ? T[tq + 3] : VH;
  for (let y = ty0; y < ty1; y++) {
    const row = (y + cy) * W + cx; let o = y * VW + tx0; const vmin = y >= rb0 && y < rb1 ? cvV : okV;   /* 32-FPS */
    for (let x = tx0; x < tx1; x++, o++) {
      const i = row + x, k = KIND[i];
      if (!k && WVv[i] >= vmin) { let q = WR[i] * WSD; fR[o] = q * q; q = WG[i] * WSD; fG[o] = q * q; q = WB[i] * WSD; fB[o] = q * q; continue; }   /* 58-TEMPO: auch der Kartenrand außerhalb der Karte liegt im Zwischenspeicher */
      if (!k && rohBoden(x + cx, y + cy, F)) { let r = ROHC[0], g = ROHC[1], b = ROHC[2]; if (g36R) { const q = G36.rand(i, x + cx, y + cy, 1); if (q) { r += (RC36[0] - r) * q; g += (RC36[1] - g) * q; b += (RC36[2] - b) * q; } } fR[o] = r; fG[o] = g; fB[o] = b; continue; }   /* 48-FEHLER */
      if (!k) { if (g36R && G36.rand(i, x + cx, y + cy, 0)) { fR[o] = RC36[0]; fG[o] = RC36[1]; fB[o] = RC36[2]; WR[i] = wsq(RC36[0]); WG[i] = wsq(RC36[1]); WB[i] = wsq(RC36[2]); WVv[i] = ver; WA[i] = 0; } /* 36-GRAFIK: Kartenrand außerhalb der Karte */ else { fR[o] = BG[0]; fG[o] = BG[1]; fB[o] = BG[2]; } continue; }
      let r, g, b;
      if (WVv[i] >= vmin) { r = WR[i] * WSD; r *= r; g = WG[i] * WSD; g *= g; b = WB[i] * WSD; b *= b; /* 31-PERF4 */ if (!WA[i]) { fR[o] = r; fG[o] = g; fB[o] = b; continue; } }
      else {
        const j = i * 3, sky = SKY[i] * (1 / 255), sd = SUNB[i];
        const lr = ar * sky + sr * sd + LD[j] * il, lg = ag * sky + sg * sd + LD[j + 1] * il, lb = ab * sky + sb * sd + LD[j + 2] * il;
        let a0 = ALIN[ALB[j]], a1 = ALIN[ALB[j + 1]], a2 = ALIN[ALB[j + 2]], w = WETB[i];
        if (sl) { const th = SNW[i]; if (th && th < sl) { let q = (sl - th) * 0.035; if (q > 1) q = 1; const v = th > 211 ? 0.42 : (NEU ? 0.965 : 0.93 + (th & 7) * 0.011); if (th > 211) q *= 0.5; else if (q > 0.55) w = 0; a0 += (SNA[0] * v - a0) * q; a1 += (SNA[1] * v - a1) * q; a2 += (SNA[2] * v * 1.03 - a2) * q;   /* Straße: grauer Matsch */ } }   // 28-WINTER: Schneedecke
        if (ICEQ && k === 3) { const ix = i % W, iy = (i / W) | 0, hh = ((Math.imul((ix + iy * 2) >> 3, 73856093) ^ Math.imul(iy >> 1, 19349663)) >>> 0) % 997 * 0.001, q = ICEQ * (0.8 + 0.2 * hh); a0 += (ICE[0] * (0.92 + 0.1 * hh) - a0) * q; a1 += (ICE[1] * (0.92 + 0.1 * hh) - a1) * q; a2 += (ICE[2] - a2) * q; if (ICEQ > 0.45) w = 0; }   // 29-BOOTE: zugefrorener See – matt, ohne Wellen
        if (GB && k === 1 && SPC[i] >= 16) { a0 *= gbd; a1 *= gbd; a2 *= gbd; }
        r = a0 * lr + LS[j] * il; g = a1 * lg + LS[j + 1] * il; b = a2 * lb + LS[j + 2] * il;
        if (GB && k === 1 && SPC[i] >= 16) { const sc = SPC[i]; let q = G36.nassQ(x + cx, y + cy); if (q > 0.5 && (sc >= 22 ? SPC[i - W] < 22 || SPC[i - 2 * W] < 22 : SPC[i + W] >= 22)) q += 0.45;   /* obere Straßenkante, Bordstein */ if (w > 60 && WETB[i - W] <= 60) q += 1.3;   /* Pfütze: helle Oberkante */ r += GBC[0] * q; g += GBC[1] * q; b += GBC[2] * q; }
        const e0 = EMI[j]; if (e0 | EMI[j + 1] | EMI[j + 2]) { r += e0 * ie; g += EMI[j + 1] * ie; b += EMI[j + 2] * ie; }
        if (g36R) { const q = G36.rand(i, x + cx, y + cy, k); if (q) { r += (RC36[0] - r) * q; g += (RC36[1] - g) * q; b += (RC36[2] - b) * q; if (q === 1) w = 0; } }   /* 36-GRAFIK: Kartenrand (Nebelschichten) – liegt danach im Zwischenspeicher */
        WVv[i] = ver; WA[i] = 0;
        const qr = wsq(r), qg = wsq(g), qb = wsq(b); r = qr * WSD; r *= r; g = qg * WSD; g *= g; b = qb * WSD; b *= b;   /* 31-PERF4: gleich auf den gespeicherten Wert runden (erstes und folgende Bilder gleich) */
        let wk = w * (1 / 255); if (k === 1) wk *= wetAmt;
        if (w && wk > 0.15) {
          if (k === 3 || rn) { WA[i] = 1; WR[i] = qr; WG[i] = qg; WB[i] = qb; }   // Wasser bewegt sich: Wert vor der Welle merken
          else { r += skyR * wk; g += skyG * wk; b += skyB * wk; WR[i] = wsq(r); WG[i] = wsq(g); WB[i] = wsq(b); r = WR[i] * WSD; g = WG[i] * WSD; b = WB[i] * WSD; fR[o] = r * r; fG[o] = g * g; fB[o] = b * b; continue; }
        } else { WR[i] = qr; WG[i] = qg; WB[i] = qb; fR[o] = r; fG[o] = g; fB[o] = b; continue; }
      }
      // bewegtes Wasser / Regen-Pfützen: je Bild neu
      if (WLs) WLs[wln++] = o;   /* 32-FPS: für den Kopier-Weg merken */
      let wk = WETB[i] * (1 / 255); if (k === 1) wk *= wetAmt;
      let rip = 1;
      if (k === 3) rip = 0.82 + 0.18 * Math.sin((x + cx) * 0.55 + (y + cy) * 1.3 + Tm * 2.2) * Math.sin((x + cx) * 0.21 - Tm * 1.1 + (y + cy) * 0.15);
      if (rn) rip *= RIP[((y + cy) % 7) * 9 + (x + cx) % 9];
      const sk2 = k === 3 ? wk * (0.42 + 0.25 * (rip - 0.82)) : wk;
      fR[o] = r * rip + skyR * sk2; fG[o] = g * rip + skyG * sk2; fB[o] = b * rip + skyB * sk2; if (GZ && k === 3) { const gq = G36.glitz(x + cx, y + cy, Tm); if (gq) { const q = gq === 2 ? 1.5 : 0.3; fR[o] += GZ[0] * q; fG[o] += GZ[1] * q; fB[o] += GZ[2] * q; } }   /* 36-GRAFIK: Glanzstreifen in zwei harten Stufen */
    }
  } }
  if (T) return;
  WB0.wn = wln; WB0.key = '';
  if (!window.FPS32_AUS && WS.cyc < 0) { if (!WB0.r || WB0.r.length < nV) { WB0.r = new Float32Array(VB.cap); WB0.g = new Float32Array(VB.cap); WB0.b = new Float32Array(VB.cap); } WB0.r.set(fR); WB0.g.set(fG); WB0.b.set(fB); WB0.key = wbKey; WB0.x0 = cx; WB0.y0 = cy; WB0.x1 = cx + VW - 1; WB0.y1 = cy + VH - 1; WB0.full++; window.__WB0 = WB0; }   /* 32-FPS: Grundbild für die nächsten ruhigen Bilder */
  if (WS.cyc >= 0) { WS.cyc = rb1; if (WS.cyc >= VH) { WS.ok = WS.cv; WS.n0 = WS.cn; if (WS.cv !== WS.ver) { WS.cyc = 0; WS.cv = WS.ver; WS.cn = WS.n1 || WS.cn; } else WS.cyc = -1; } }   /* 32-FPS: Band weiter; Runde fertig → ab jetzt gilt deren Stand */
}
/* 32-FPS: Lichtschein (Laternen, Fest-Birnchen, Wilma …) – je Zeile nur der Bereich innerhalb der Ellipse (statt das ganze Quadrat prüfen); Licht erst je Bildpunkt aufsummieren, die Farbe (ALIN·ALB) danach nur einmal je Punkt multiplizieren (viele sich überlappende Fest-Lichter) */
const DYNL = { n: 0, r: null, g: null, b: null, x0: null, x1: null };
function dynLights(dyn, cx, cy) { if (!dyn.length) return; const n = VW * VH;
  if (DYNL.n < n) { DYNL.n = VB.cap; DYNL.r = new Float32Array(DYNL.n); DYNL.g = new Float32Array(DYNL.n); DYNL.b = new Float32Array(DYNL.n); }
  if (!DYNL.x0 || DYNL.x0.length < VH) { DYNL.x0 = new Int32Array(VH + 64); DYNL.x1 = new Int32Array(VH + 64); }
  const LR = DYNL.r, LG = DYNL.g, LB = DYNL.b, X0 = DYNL.x0, X1 = DYNL.x1; X0.fill(1e9, 0, VH); X1.fill(-1, 0, VH); let ya = VH, yb = -1;
  for (const [lx, ly, r, c, I] of dyn) { const ys = Math.max(0, ly - r), ye = Math.min(VH, ly + r), xs = Math.max(0, lx - r), xe0 = Math.min(VW, lx + r), rr = r * r, c0 = c[0] * I * 1.6, c1 = c[1] * I * 1.6, c2 = c[2] * I * 1.6;
    if (!(ys < ye) || !(xs < xe0) || ys !== Math.floor(ys) || xs !== Math.floor(xs)) { if (ys < ye && xs < xe0) dynOld(lx, ly, r, c, I, cx, cy); continue; }   /* Kommazahl-Start: alter Weg (gleiches Verhalten) */
    for (let y = ys; y < ye; y++) { const dy = y - ly, rem = rr - dy * dy * 2.56; if (rem <= 0) continue; const xr = Math.sqrt(rem); let x = Math.max(xs, Math.floor(lx - xr)); const xe = Math.min(xe0, Math.ceil(lx + xr) + 1); if (x >= xe) continue;
      let any = false; const ro = y * VW;
      for (; x < xe; x++) { const dx = x - lx, qq = (dx * dx + dy * dy * 2.56) / rr; if (qq >= 1) continue; const d = Math.sqrt(qq), at = (1 - d) * (1 - d), o = ro + x; LR[o] += c0 * at; LG[o] += c1 * at; LB[o] += c2 * at; if (!any) { any = true; if (x < X0[y]) X0[y] = x; } if (x > X1[y]) X1[y] = x; }
      if (any) { if (y < ya) ya = y; if (y > yb) yb = y; } } }
  for (let y = ya; y <= yb; y++) { const xa = X0[y], xb = X1[y]; if (xb < xa) continue; const ro = y * VW, wi = ((y + cy) * W + cx) * 3;
    for (let x = xa; x <= xb; x++) { const o = ro + x, lr = LR[o]; if (lr === 0 && LG[o] === 0 && LB[o] === 0) continue; const i = wi + x * 3; fR[o] += ALIN[ALB[i]] * lr; fG[o] += ALIN[ALB[i + 1]] * LG[o]; fB[o] += ALIN[ALB[i + 2]] * LB[o]; LR[o] = 0; LG[o] = 0; LB[o] = 0; } } }
function dynOld(lx, ly, r, c, I, cx, cy) {
  for (let y = Math.max(0, ly - r); y < Math.min(VH, ly + r); y++) for (let x = Math.max(0, lx - r); x < Math.min(VW, lx + r); x++) {
    const qq = ((x - lx) * (x - lx) + (y - ly) * (y - ly) * 2.56) / (r * r); if (qq >= 1) continue; const d = Math.sqrt(qq); const at = (1 - d) ** 2 * I, o = y * VW + x, i = ((y + cy) * W + x + cx) * 3;
    fR[o] += ALIN[ALB[i]] * c[0] * at * 1.6; fG[o] += ALIN[ALB[i + 1]] * c[1] * at * 1.6; fB[o] += ALIN[ALB[i + 2]] * c[2] * at * 1.6; } }
// 34-HD: Schilder, Pflöcke und Band der Bauanträge werden ins Licht-Bild gemalt. Die feine Ebene muss wissen, wo (sonst schien die feine Welt durch das Brett und hinter Figuren fehlte es).
// Außerdem gelten die gemalten Punkte beim Zeichnen der Figuren und Dinge als stehendes Brett (vorTief): was dahinter liegt (z. B. ein Müllhaufen), malt nicht mehr quer über die Schrift.
const VOR = { m: new Uint8Array(0), r: null, g: null, b: null, l: null, d: null, kk: null, dd: null, i: null, t: 0, n: 0, z: 0 };
function vorTief(an, cx, cy) {
  if (an) { if (VOR.t || !VOR.n) return; const L = VOR.l; for (let q = 0; q < VOR.n; q++) { const o = L[q], y = (o / VW) | 0, i = (y + cy) * W + cx + o - y * VW; VOR.i[q] = i; VOR.kk[q] = KIND[i]; VOR.dd[q] = DEP[i]; KIND[i] = 2; DEP[i] = VOR.d[q]; } VOR.t = VOR.n; }
  else if (VOR.t) { for (let q = VOR.t - 1; q >= 0; q--) { const i = VOR.i[q]; KIND[i] = VOR.kk[q]; DEP[i] = VOR.dd[q]; } VOR.t = 0; } }
function vorAn() { const n = VW * VH; if (VOR.m.length < n || !VOR.r) { const c = Math.ceil(n * 1.3); VOR.m = new Uint8Array(c); VOR.r = new Float32Array(c); VOR.g = new Float32Array(c); VOR.b = new Float32Array(c); VOR.l = new Int32Array(c); VOR.d = new Float32Array(c); VOR.i = new Int32Array(c); VOR.kk = new Uint8Array(c); VOR.dd = new Float32Array(c); VOR.z = 0; } const L = VOR.l, m = VOR.m; for (let q = 0; q < VOR.z; q++) m[L[q]] = 0; VOR.z = 0; }
function vorMerk(o, D) { if (!VOR.m[o]) { VOR.m[o] = 1; VOR.l[VOR.z] = o; VOR.d[VOR.z++] = D; VOR.n = VOR.z; } VOR.r[o] = fR[o]; VOR.g[o] = fG[o]; VOR.b[o] = fB[o]; }
// 48-WILMA: Der Geist steht nur im normalen Bild. Die feine Ebene malt um jeden Fußgänger ein Stück Boden neu – dort fehlte Wilma (ausgeschnittenes Rechteck).
// Darum wird sie vor allen Leuten gemalt und wie ein Schild gemerkt (VOR): deckt auch die feine Welt, Leute dahinter bleiben dahinter, Leute davor stehen davor.
function wilmaVor(e, cx, cy) {
  const sp = figFrame(e, dirOf(e), Math.floor(e.anim) & 3), ea = Math.max(0, e.a); if (!sp || !sp.alb) return false; if (!VOR.n) { vorAn(); VOR.n = 0; }
  drawChar(e, cx, cy); const X = e.x, Y = e.y - 3, sx = OX + X - Y, sy = OY + (X + Y) / 2 - (e.lift || 0), f = faOf(sp); let fx = Math.round(sx - cx - sp.ax), fy = Math.round(sy - cy - sp.ay);
  for (let py = 0; py < sp.h; py++) { const vy = fy + py; if (vy < 0 || vy >= VH) continue; const D = X + Y + sp.ay - py;
    for (let i = f.RS[py]; i < f.RS[py + 1]; i++) { if (f.A[i] * ea <= 0.02) continue; const vx = fx + f.PX[i]; if (vx < 0 || vx >= VW) continue; const wi = (vy + cy) * W + cx + vx; if (KIND[wi] === 2 && DEP[wi] > D + 3) continue; vorMerk(vy * VW + vx, D); } }
  return true;
}
let FOTOR = false;   // 34-HD: es wird gerade ein Foto gerechnet (VIEW.foto) – alle Bild-Budgets aus
function render(dt) { try { renderIn(dt); } finally { vorTief(false); RQ = null; /* 46-REIHE */ } }
/* 49-FERN: alles Bewegliche eines Bildes einsammeln (RQ, js/reihe.js). ov = Übersicht: ohne die Teile, die direkt in den Boden malen */
function sammleBew(S, cx, cy, wlVor, ov) {
  const list = [];
  { const hw = VW / 2, hh = VH / 2; for (const p of S.people) if (p.st !== 'in' && p.st !== 'away') { const Y = p.y - 3, sx = OX + p.x - Y - cx, sy = OY + (p.x + Y) / 2 - cy; if (sx < -32 || sy < -16 || sx > VW + 32 || sy > VH + 48) continue; p._sd = (sx - hw) * (sx - hw) + (sy - hh) * (sy - hh); list.push(p); }
    { const inC = new Set(list); for (let i = 0, n = list.length; i < n; i++) { const e = list[i]; if (e.talkT > 0 && e.talkW) { const o = SIM.personById(e.talkW); if (o && !inC.has(o) && o.st !== 'in' && o.st !== 'away') { const Y = o.y - 3, sx = OX + o.x - Y - cx, sy = OY + (o.x + Y) / 2 - cy; o._sd = (sx - hw) * (sx - hw) + (sy - hh) * (sy - hh); list.push(o); inC.add(o); } } } }   // Gesprächspartner am Bildrand mitzeichnen
    const MAXF = window.__MAXFIG || ((window.GQ && GQ.maxFig) || 250) * (ov ? 2.2 : 1); /* GRAFIK */ if (list.length > MAXF) { const fid = SIM.followId; list.sort((a, b) => (a.id === fid ? -1 : b.id === fid ? 1 : a._sd - b._sd)); list.length = MAXF; const inL = new Set(list); for (let i = 0, n = list.length; i < n; i++) { const e = list[i]; if (e.talkT > 0 && e.talkW) { const o = SIM.personById(e.talkW); if (o && !inL.has(o) && o.st !== 'in' && o.st !== 'away') { list.push(o); inL.add(o); } } } } }   // Gesprächspaare nie trennen   // nur Sichtbares; bei Grafikstufe höchstens MAXF Figuren (die nächsten zur Bildmitte)
  for (const q of S.queue) for (const p of q.members) if (!p.hid) list.push(p);
  if (SIM.wilma && !wlVor) list.push(SIM.wilma);
  RQ = new REIHE.Sammler({ OX, OY, cx, cy });   /* 46-REIHE: ab hier sammeln */
  const spDyn = []; if (spPlan.size) spFrame(list, cx, cy, spDyn);   /* SPORT: Spieler, erste Reihe, Füllbilder, Flutlicht */
  if (window.REPARATUR && REPARATUR.figuren) REPARATUR.figuren(list);
  if (window.BAUANTRAG && BAUANTRAG.figuren && !(FOTOR && VIEW.foto.ohneBau) /* 34-HD */) BAUANTRAG.figuren(list);
  if (window.PLATZ) PLATZ.figuren(list);   /* 75-LEBEN: Ball auf dem Sportplatz */
  if (window.TANKEN) TANKEN.figuren(list);   // 29-TANK: Fahrer steigt an der Zapfsäule aus und zahlt
  if (window.BUSLINIEN) BUSLINIEN.figuren(list, cx, cy, VW, VH, OX, OY);   // 29-BUS: wartende Fahrgäste, Aussteiger (js/buslinien.js)
  if (window.K3GAST) K3GAST.figuren(list);   // K3-P5: Nell und Thorne warten (js/k3-gaeste.js)   // BAUANTRAG: Antragsteller mit Bauplan an der Absteckung, Spatenstich   // REPARATUR R12a: Arbeiter als Figuren (gleiches Licht, nach Tiefe sortiert)
  list.sort((a, b) => (a.x + a.y) - (b.x + b.y));
  if (!ov) VIEW.drawn = list;   // für Prüfskripte: wer in diesem Bild gezeichnet wird
  figBudget = FOTOR ? 1 : Math.min(1, figBudget + 0.34); figMkT = 0;   /* 31-PERF4 */   // höchstens jedes 3. Bild ein neues Figuren-Bild erzeugen
  faFrame(); if (FOTOR) FA.bud = 1e12; /* 34-HD */ lgrStep(FOTOR);   // 31-PERF3: Figuren-Atlas (Budget, Speicher-Deckel) + Lampen-Raster in Häppchen
  const REPAPI = window.REPARATUR && REPARATUR.boden ? { spr: drawSpriteFast, lit: drawSpriteLit, A, modelOf, OX, OY, cx, cy, VW, VH, dark: F.dark } : null; if (REPAPI) { RQ.boden = true; REPARATUR.boden(REPAPI); RQ.boden = false; }   // REPARATUR R12b: Schäden am Boden / an der Wand
  if (!ov && window.MASS47 && MASS47.boden) MASS47.boden({ fR, fG, fB, VW, VH, cx, cy, W, KIND, OX, OY });   /* 47-MASS: Schotter-Stellplatz unter parkenden Autos (vor Figuren und Fahrzeugen) */
  const BM = !ov && window.BAUMOMENT && BAUMOMENT.n ? BAUMOMENT : null; if (BM) { BAPI = BAPI || { fR: null, W, KIND, DEP, OX, OY, SUN }; BAPI.fR = fR; BAPI.fG = fG; BAPI.fB = fB; BAPI.NOF = NOF; BAPI.VW = VW; BAPI.VH = VH; BAPI.cx = cx; BAPI.cy = cy; BAPI.F = F; BM.anfang(BAPI); }   // BAUMOMENT
  const FV = window.FESTE && FESTE.on ? FESTE.anfang({ spr: drawSpriteFast, lit: drawSpriteLit, OX, OY, cx, cy, VW, VH }) : null;   // 29-FEST: Tanne/Buden in Figuren-Tiefe
  if (!ov && window.BALLSAAL33 && BALLSAAL33.on) { const bl = []; BALLSAAL33.licht(bl, toScreen, cx, cy, F.dark); dynLights(bl, cx, cy); }   /* 33-BALL: Schein auf Haus und Boden VOR Bogen, Tanzpaaren und Gästen – sonst bleicht er sie in der Farbe der Wand dahinter aus */
  const B33 = window.BALLSAAL33 && BALLSAAL33.on ? BALLSAAL33.anfang({ spr: drawSpriteFast, OX, OY, cx, cy, VW, VH }) : null;   /* 33-BALL: Blumenbogen, Masten, Tanzpaare */
  const BOA = window.BOOTE ? { spr: drawSpriteFast, lit: drawSpriteLit, A, OX, OY, cx, cy, VW, VH, dark: F.dark } : null; if (BOA) BOOTE.zeichne(BOA, 0);   // 29-BOOTE: Rümpfe/vertäute Boote vor den Figuren (Leute sitzen darin)
  { const tf = performance.now(); for (const e of list) drawChar(e, cx, cy); PRAW.reihe = performance.now() - tf; }   /* 46-REIHE: nur gesammelt */
  if (BOA) BOOTE.zeichne(BOA, 1);   // 29-BOOTE: Segel vor dem Segler
  if (BM) BM.reihe(RQ); if (FV) FV(1e9); if (B33) B33(1e9);
  if (window.FKAL && FKAL.wagen) FKAL.wagen(drawSpriteFast, OX, OY, cx, cy, drawSpriteLit, VW, VH);   /* HPLATZ4: + Kinder-Laternen, Straßen-Kürbisse, Wilma */   // HPLATZ: Lieferwagen am Vortag eines eigenen Festes / Aufbau Weihnachtsmarkt
  if (window.KRAFT33) KRAFT33.zeichne(drawSpriteFast, OX, OY, cx, cy);   /* 33-KRAFT: Paar in der Riesenrad-Gondel */
  { const bu = SIM.bus; if (bu) { const sp = A.model('bus', (bu.dir & 1) | (bu.neg ? 4 : 0) | (SIM.dayLight && SIM.dayLight() < 0.5 ? 2 : 0)); drawSpriteFast(sp, Math.round(OX + (bu.x - 16) - (bu.y - 16) - sp.ax), Math.round(OY + (bu.x - 16 + bu.y - 16) / 2 - sp.ay), cx, cy, bu.x + bu.y - 6); } }   // Bus der Zuzügler (Tiefe = Mitte, damit das Wartehäuschen davor liegt)
  if (REPAPI) REPARATUR.wagenZ(REPAPI);
  if (REPAPI && window.WINTERD) WINTERD.wagenZ(REPAPI);   /* 32-WINTER: Schneepflug / Streuwagen */
  if (window.STADTLEBEN && STADTLEBEN.modelle) STADTLEBEN.modelle(REPAPI || { spr: drawSpriteFast, lit: drawSpriteLit, A, modelOf, OX, OY, cx, cy, VW, VH, dark: F.dark });   // STADTLEBEN2 S2: Fahrzeuge, Tiere, Requisiten   // REPARATUR R12: Dienst-Wagen mit Rundumlicht
  for (const vn of SIM.vans || []) { const sp = A.model('van', (vn.dir & 1) | (vn.col << 1)); drawSpriteFast(sp, Math.round(OX + (vn.x - 8) - (vn.y - 8) - sp.ax), Math.round(OY + (vn.x - 8 + vn.y - 8) / 2 - sp.ay), cx, cy, vn.x + vn.y + 6); }   // Lieferwagen der Spedition
  let nCar = 0; const maxCar = (window.GQ && GQ.cars) || 48;
  for (const c of SIM.cars || []) { if (nCar >= maxCar) break; const sx = OX + (c.x - 8) - (c.y - 8) - cx, sy = OY + (c.x - 8 + c.y - 8) / 2 - cy; if (sx < -40 || sy < -40 || sx > VW + 20 || sy > VH + 20) continue; nCar++; const sp = window.STRASSENART ? STRASSENART.auto(c) : A.model('pkw', (c.dir & 1) | c.v); treppe(c.x - 8, c.y - 8, !(c.dir & 1)); /* 61-FIGUR */ drawSpriteFast(sp, TRP[0] - sp.ax, TRP[1] - sp.ay, cx, cy, c.x + c.y + 6); }   /* STRASSEN G3 */
  if (window.STRASSENART && window.VERKEHR) STRASSENART.zeichne({ spr: drawSpriteFast, A, OX, OY, cx, cy, VW, VH }, VERKEHR, performance.now() / 1000);   /* STRASSEN G4: Ampel-Lichter */   // Autos der Bewohner und Taxis
  return spDyn;
}
function renderIn(dt) {
  F = frameLight();
  const S = SIM.S, cx = cvs._cx = Math.floor(cam.x), cy = cvs._cy = Math.floor(cam.y) /* 61-KAMERA */, Tm = SIM.clockT;
  const amb = F.amb, sun = F.sun, lamp = F.lamp, emiK = F.emiK, wetAmt = 0.25 + 0.75 * F.wet0;   // 28-WINTER: Pfützen nur bei echter Nässe
  const ar = amb[0], ag = amb[1], ab = amb[2], sr = sun[0] / 255, sg = sun[1] / 255, sb = sun[2] / 255, il = lamp / LSC, ie = emiK / ESC;
  const g36s = F.spiegel /* 36-GRAFIK: Abendhimmel im Wasser */, skyR = g36s ? g36s[0] : ar * 0.32 + sun[0] * 0.035, skyG = g36s ? g36s[1] : ag * 0.36 + sun[1] * 0.035, skyB = g36s ? g36s[2] : ab * 0.48 + sun[2] * 0.04;
  if (F.rain) for (let q = 0; q < 63; q++) RIP[q] = 0.8 + 0.2 * Math.sin(Math.hypot(q % 9 - 4, ((q / 9) | 0) - 3) * 2.2 - Tm * 9);
  NOF.fill(0); SZq = null; SBf = null; if (window.GRAFIK36 && G36.sw && G36.sw.an) { if (SZ.length < VW * VH) SZ = new Uint8Array(VB.cap); SZ.fill(0, 0, VW * VH); SZq = SZ; } else if (SZ.length) { SZ = new Uint8Array(0); if (window.GRAFIK36 && G36.swFrei) G36.swFrei(); }   /* kein Nebel (Tag, Stufe niedrig, Schalter aus): Puffer freigeben */   /* 36-GRAFIK */ let _t = performance.now(); const PR = (k) => { const n = performance.now(); PROF[k] = (PROF[k] || 0) * 0.95 + (n - _t) * 0.05; PRAW[k] = n - _t; /* 31-PERF */ _t = n; };
  // 1) statische Welt – fertig beleuchtet zwischengespeichert, solange Kamera, Licht (fein gestuft) und gebackene Welt gleich bleiben; nur Wasser wird je Bild neu berechnet
  worldPass(cx, cy, Tm, ar, ag, ab, sr, sg, sb, il, ie, skyR, skyG, skyB, wetAmt);   // 27B-LEISTUNG: eigene Funktion (wird vom Browser zuverlässig optimiert; in der Riesen-Funktion render() lief die Schleife je nach Stand bis 10× langsamer)
  PR('world');
  if (window.BAUANTRAG && BAUANTRAG.weltAn && !(FOTOR && VIEW.foto.ohneBau) /* 34-HD */) { VOR.n = 0; vorAn(); BAUANTRAG.welt({ fR, fG, fB, KIND, DEP, W, VW, VH, cx, cy, OX, OY, F, merk: vorMerk, spr: NAHQ ? drawSpriteFast : null /* 73-NATUR */ }); } else if (VOR.n) { vorAn(); VOR.n = 0; }   /* 34-HD: gemalte Punkte für die feine Ebene merken */   // BAUANTRAG: Absteckung (Pflöcke, Band, Schild) im Licht-Bild, Häuser davor verdecken sie
  if (window.GRAFIK36 && G36.weltAn()) {  G36.welt({ fR, fG, fB, NOF, KIND, DEP, W, H, VW, VH, cx, cy, OX, OY, MW, MH, F, LKM, FLM, FW4, FH4, merk: vorMerk, LIGHTS, vparts: KEINE /* 61-RAUCH: malt overlays() */, toScreen }); if (false) { const n = VW * VH; let v = NAPI.g36v; if (!v || v.r.length < n) v = NAPI.g36v = { r: new Float32Array(VB.cap), g: new Float32Array(VB.cap), b: new Float32Array(VB.cap) }; v.r.set(fR.subarray(0, n)); v.g.set(fG.subarray(0, n)); v.b.set(fB.subarray(0, n)); } PR('g36'); }   /* 36-GRAFIK: Bodennebel, Kartenrand, Rauch in Welt-Punkten */
  const wlVor = NAHQ && SIM.wilma ? wilmaVor(SIM.wilma, cx, cy) : false;   /* 48-WILMA */
  vorTief(true, cx, cy);   /* 34-HD */
  const spDyn = sammleBew(S, cx, cy, wlVor, false);   /* 49-FERN: eigene Funktion, auch für die Übersicht */
  { const tf = performance.now(); reiheMalen(cx, cy); PROF.figs = (PROF.figs || 0) * 0.95 + (performance.now() - tf) * 0.05; }   /* 46-REIHE: alles Bewegliche in einer Reihenfolge; PROF.figs = Figuren und Dinge (Prüfskripte) */
  vorTief(false); PR('chars');
  // 3) Partikel, Geschosse, bewegte Lichter
  const dyn = [];
  if (window.STRASSENART && window.VERKEHR) STRASSENART.lichter(dyn, toScreen, cx, cy, F.dark, VERKEHR, 0, VW, VH);   /* STRASSEN G5 */
  for (const q of spDyn) dyn.push(q);   /* SPORT: Flutlicht-Schein */
  if (window.REPARATUR && REPARATUR.lichter) REPARATUR.lichter(dyn, toScreen, cx, cy, F.dark);
  if (window.WINTERD) WINTERD.lichter(dyn, toScreen, cx, cy, F.dark);   /* 32-WINTER: Rundumlicht + Scheinwerfer des Pflugs */   // REPARATUR R12d: Schein des Rundumlichts
  const stF = window.NAH && P_FEIN(), ST_ = NAPI.staub; ST_.length = 0;   /* 74-REST */
  for (const p of SIM.parts) {
    if (p.kind === 'num') continue;
    const [sx, sy] = toScreen(p.x, p.y - 3, p.z), vx = Math.round(sx - cx), vy = Math.round(sy - cy); if (vx < 1 || vy < 1 || vx >= VW - 1 || vy >= VH - 1) continue;
    const o = vy * VW + vx, a = 1 - p.t / p.life;
    if (stF && p.kind !== 'coin') { if (p.kind === 'dust') { const c = p.col === 's' ? [0.82, 0.86, 0.92] : p.col === 'w' ? [0.35, 0.45, 0.55] : [0.32, 0.24, 0.16], l = ar + sun[0] * 0.6 + lamp * 0.2; if (((p.x * 7.3 + p.y * 3.1) | 0) % 2) ST_.push(sx - cx, sy - cy, c[0] * l, c[1] * l, c[2] * l, a * 0.8); } else if (p.kind === 'spark') { const c = HX(p.col); ST_.push(sx - cx, sy - cy, c[0] * 2.5, c[1] * 2.5, c[2] * 2.5, a); } continue; }   /* 74-REST: in der feinen Ebene kleine Körnchen statt ganzer Spielpunkte, halb so viele (js/nahdetail.js, staubFein) */
    if (p.kind === 'dust') { const c = p.col === 's' ? [0.82, 0.86, 0.92] /* 32-WINTER: Schnee-/Salzstaub */ : p.col === 'w' ? [0.35, 0.45, 0.55] : [0.32, 0.24, 0.16], l = ar + sun[0] * 0.6 + lamp * 0.2; fR[o] = fR[o] * (1 - a) + c[0] * l * a; fG[o] = fG[o] * (1 - a) + c[1] * l * a; fB[o] = fB[o] * (1 - a) + c[2] * l * a; }
    else if (p.kind === 'coin') { for (const d of [0, 1, VW, VW + 1]) { fR[o + d] = 1.6; fG[o + d] = 1.1; fB[o + d] = 0.25; } fR[o] = 3; fG[o] = 2.6; fB[o] = 1.4; }
    else if (p.kind === 'spark') { const c = HX(p.col); fR[o] += c[0] * 2.5 * a; fG[o] += c[1] * 2.5 * a; fB[o] += c[2] * 2.5 * a; }
  }
  for (const s of SIM.shots) {
    const [sx, sy] = toScreen(s.x, s.y - 3, s.z), vx = Math.round(sx - cx), vy = Math.round(sy - cy); if (vx < 2 || vy < 2 || vx >= VW - 2 || vy >= VH - 2) continue;
    const o = vy * VW + vx;
    if (s.kind === 'arrow') { for (const d of [-1, 0, 1]) { fR[o + d] = 0.75; fG[o + d] = 0.62; fB[o + d] = 0.4; } }
    else { const c = s.kind === 'orb' ? [0.7, 0.45, 1.6] : [0.5, 1.2, 1.7]; for (const d of [0, 1, VW, VW + 1]) { fR[o + d] = c[0] * 1.6; fG[o + d] = c[1] * 1.6; fB[o + d] = c[2] * 1.6; } dyn.push([vx, vy + 9, 20, c, 0.9]); }
  }
  for (const p of vparts) if (p.k === 'fly') {
    const [sx, sy] = toScreen(p.x, p.y, p.z), vx = Math.round(sx - cx), vy = Math.round(sy - cy); if (vx < 1 || vy < 1 || vx >= VW - 1 || vy >= VH - 1) continue;
    const b = Math.max(0, Math.sin(p.t * 2.6 + p.ph)) * F.dark * Math.min(1, (p.life - p.t)); if (b < 0.05) continue; if (stF) { const X = sx - cx, Y = sy - cy; ST_.push(X, Y, 1.6, 2.2, 0.5, Math.min(1, b)); for (const [d, e] of [[-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]]) ST_.push(X + d, Y + e, 0.7, 1, 0.2, b * 0.4); continue; }   /* 74-REST: Glühwürmchen fein */ const o = vy * VW + vx;
    fR[o] += 1.6 * b; fG[o] += 2.2 * b; fB[o] += 0.5 * b; for (const d of [-1, 1, -VW, VW]) { fR[o + d] += 0.35 * b; fG[o + d] += 0.5 * b; fB[o + d] += 0.1 * b; }
  }
  const wl = SIM.wilma; if (wl) { const [sx, sy] = toScreen(wl.x, wl.y - 3, 0); const fl = 0.75 + 0.25 * Math.sin(wl.ph * 9) * Math.sin(wl.ph * 3.1), born = wl.a < 1 && !wl.gone ? 1 + (1 - wl.a) * 1.6 : 1; dyn.push([Math.round(sx - cx), Math.round(sy - cy), 30 * born, [0.55, 0.8, 1.2], 0.55 * wl.a * fl * born]); }   // flackerndes Glühen, beim Erscheinen größer
  if (window.FESTE && FESTE.on) FESTE.licht(dyn, toScreen, cx, cy, F.dark);   // 29-FEST: Schein von Tanne, Buden, Ketten, Kerzen
  if (window.K3FIN && K3FIN.licht) K3FIN.licht((X, Y, Z, r, col, a) => { const [sx, sy] = toScreen(X, Y, Z); dyn.push([Math.round(sx - cx), Math.round(sy - cy), r, col, a]); });   // K3-P7 (K3ZUG): Lampen des Abendzugs
  if (window.FLICK) { const fk = window.FLICK, [sx, sy] = toScreen(fk.x, fk.y, 18), tt = (performance.now() - fk.t0) / 1000, on = Math.sin(tt * 7.3) * Math.sin(tt * 2.1 + 1) > -0.2 ? 1 : 0.15; dyn.push([Math.round(sx - cx), Math.round(sy - cy), 34, [1.25, 1.0, 0.55], 0.85 * on * Math.min(1, tt / 1.5)]); }   // erste Nacht: Wilmas Laterne flackert an der Haltestelle
  if (!window.FPS32_AUS) dynLights(dyn, cx, cy); else   /* 32-FPS: gleicher Schein, schneller (siehe dynLights) */
  for (const [lx, ly, r, c, I] of dyn) {
    for (let y = Math.max(0, ly - r); y < Math.min(VH, ly + r); y++) for (let x = Math.max(0, lx - r); x < Math.min(VW, lx + r); x++) {
      const qq = ((x - lx) * (x - lx) + (y - ly) * (y - ly) * 2.56) / (r * r); if (qq >= 1) continue; const d = Math.sqrt(qq); const at = (1 - d) ** 2 * I, o = y * VW + x, i = ((y + cy) * W + x + cx) * 3;
      fR[o] += ALIN[ALB[i]] * c[0] * at * 1.6; fG[o] += ALIN[ALB[i + 1]] * c[1] * at * 1.6; fB[o] += ALIN[ALB[i + 2]] * c[2] * at * 1.6;
    }
  }
  PR('parts');
  // 4) Regen
  if (F.rain) {
    while (drops.length < Math.min(FOTOR ? 1e5 : 320, VW * VH / 300) * ((window.GQ && GQ.rainK) || 1)) drops.push({ x: Math.random() * VW, y: Math.random() * VH, z: Math.random() * 80, s: 150 + Math.random() * 60 });
    const al = F.amb;
    for (const d of drops) {
      d.z -= d.s * dt; d.x += 14 * dt;
      if (d.z <= 0) { const X = Math.round(d.x), Y = Math.round(d.y); if (X > 0 && Y > 0 && X < VW - 1 && Y < VH - 1) { const o = Y * VW + X; fR[o] += 0.22; fG[o] += 0.25; fB[o] += 0.3; for (const q of [-1, 1]) { fR[o + q] += 0.07; fG[o + q] += 0.08; fB[o + q] += 0.1; } } d.x = Math.random() * VW; d.y = Math.random() * VH; d.z = 60 + Math.random() * 30; continue; }
      const X = Math.round(d.x), Y0 = Math.round(d.y - d.z);
      for (let k = 0; k < 6; k++) { const Y = Y0 - k; if (X < 0 || Y < 0 || X >= VW || Y >= VH) continue; const o = Y * VW + X, a = 0.24 * (1 - k / 6); fR[o] = fR[o] * (1 - a) + (al[0] * 2.2 + 0.07 + lamp * 0.05) * a + fR[o] * 0.12; fG[o] = fG[o] * (1 - a) + (al[1] * 2.2 + 0.08 + lamp * 0.04) * a + fG[o] * 0.12; fB[o] = fB[o] * (1 - a) + (al[2] * 2.2 + 0.1) * a + fB[o] * 0.12; }
    }
  } else if (drops.length) drops.length = 0;
  // 28-WINTER: Schneeflocken – leise, langsam, leicht pendelnd (Anzahl blendet mit dem Schnee-Himmel ein und aus)
  { const want = F.snowF > 0.01 ? Math.round(Math.min(FOTOR ? 1e5 : 420, VW * VH / 190) * F.snowF * ((window.GQ && GQ.rainK) || 1)) : 0;
    if (want || flakes.length) {
      while (flakes.length < want) flakes.push({ x: Math.random() * VW, y: Math.random() * (VH + 80), z: Math.random() * 80, v: 9 + Math.random() * 9, ph: Math.random() * 6.28, sw: 0.8 + Math.random() * 1.6, big: Math.random() < 0.3 ? 1 : 0 });
      if (flakes.length > want) flakes.length = want;
      const al = F.amb, sn = F.sun, cr = (al[0] + sn[0]) * 2.1 + 0.1 + lamp * 0.25, cg = (al[1] + sn[1]) * 2.15 + 0.12 + lamp * 0.24, cb = (al[2] + sn[2]) * 2.25 + 0.16 + lamp * 0.2, dd = Math.min(dt, 0.1);   // wie Schnee im Licht (Sonne + Himmel), nachts bläulich
      for (const f of flakes) {
        f.z -= f.v * dd; f.ph += dd * (1.1 + f.sw * 0.3); f.x += (2.2 + Math.sin(Tm * 0.13) * 1.5) * dd;
        if (f.z <= 0 || f.x > VW + 4) { f.x = Math.random() * VW; f.y = Math.random() * (VH + 80); f.z = 40 + Math.random() * 40; continue; }
        const X = Math.round(f.x + Math.sin(f.ph) * f.sw * 1.6), Y = Math.round(f.y - f.z); if (X < 1 || Y < 1 || X >= VW - 1 || Y >= VH - 1) continue;
        const o = Y * VW + X, a = f.big ? 0.85 : 0.62; fR[o] = fR[o] * (1 - a) + cr * a; fG[o] = fG[o] * (1 - a) + cg * a; fB[o] = fB[o] * (1 - a) + cb * a;
        if (f.big) for (const q of [-1, 1, -VW, VW]) { const p = o + q; fR[p] = fR[p] * 0.75 + cr * 0.25; fG[p] = fG[p] * 0.75 + cg * 0.25; fB[p] = fB[p] * 0.75 + cb * 0.25; } } } }
  // 5) Bau-Vorschau
  wirkung(cx, cy);   // WIRKUNG: einheitliche Wirkungs-Ansicht (Auswahl + Bau-Schatten) – ersetzt die alte Abdeckungs-Ansicht mit grünen Platten
  { // Story „Wer ist da eingezogen?“: pulsierender Ring + hüpfender Pfeil über dem Zuzügler
    const id = G.S.flags && G.S.flags.showP, sp = id && window.STORY && STORY.current && STORY.current.id === 'ankunft' ? S.people.find(p => p.id === id && p.st !== 'in' && p.st !== 'away') : null;
    if (sp) { const tt = performance.now() / 1000, [sx, sy] = toScreen(sp.x, sp.y, 0), X0 = Math.round(sx - cx), Y0 = Math.round(sy - cy), pd = (x, y, c, a) => { if (x < 0 || y < 0 || x >= VW || y >= VH) return; const o = y * VW + x; fR[o] = fR[o] * (1 - a) + c[0] * a; fG[o] = fG[o] * (1 - a) + c[1] * a; fB[o] = fB[o] * (1 - a) + c[2] * a; NOF[o] = 1; };
      for (const ph of [0, 0.5]) { const f = (tt * 1.2 + ph) % 1, R1 = 6 + f * 10, al = 1 - f; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; for (const w of [0, 1]) pd(Math.round(X0 + Math.cos(a) * (R1 + w)), Math.round(Y0 + Math.sin(a) * (R1 + w) * 0.5), [2.4, 2.0, 0.4], al); } }
      const ay = Y0 - 42 - Math.round(Math.abs(Math.sin(tt * 4)) * 5), AR = ['....#####....', '....#####....', '....#####....', '....#####....', '#############', '.###########.', '..#########..', '...#######...', '....#####....', '.....###.....', '......#......'], AW = AR[0].length; for (let y = -1; y <= AR.length; y++) for (let x = -1; x <= AW; x++) { const on = AR[y] && AR[y][x] === '#', nb = [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([u, v]) => AR[y + v] && AR[y + v][x + u] === '#'); if (on) pd(X0 + x - (AW >> 1), ay + y, x < 6 && y < 5 ? [2.6, 2.3, 0.9] : [2.3, 1.7, 0.3], 1); else if (nb) pd(X0 + x - (AW >> 1), ay + y, [0.08, 0.05, 0.02], 1); } } }
  if (ghost) {
    const d = SIM.PD(ghost.t), ok = G.canGhost(), col = ok ? [0.25, 1.1, 0.35] : [1.3, 0.18, 0.15]; let bbH = false;   /* 31-WUNSCH2 */   /* WEG: auch „Bauen + Weg“ ist gültig */
    { // BAU2: Bau-Modus neu – nur die EIGENE Ausstrahlung als weiche Fläche mit gestricheltem Rand; keine fremden Ringe; Wärmekarte nur über „Mehr“; Gesichter + 1 Symbol nur an betroffenen Häusern; Kombo-Partner golden; Nähe-Bereich (Laterne/Bahnsteig) zur Haltestelle
      const B2 = (window.ui && ui.b2) || {}, tS = performance.now() / 1000;
      const dot = (vx, vy, c, a) => { vx = Math.round(vx); vy = Math.round(vy); if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) return; const o = vy * VW + vx; fR[o] = fR[o] * (1 - a) + c[0] * a; fG[o] = fG[o] * (1 - a) + c[1] * a; fB[o] = fB[o] * (1 - a) + c[2] * a; NOF[o] = 1; };
      if (window.ui && ui.lageMore) { const LM = SIM.lageMap(), MWd = SIM.MW, MHd = SIM.MH, vis = (tx, ty) => { const sx = OX + (tx - ty) * 16 - cx, sy = OY + (tx + ty) * 8 - cy; return sx > -20 && sy > -20 && sx < VW + 20 && sy < VH + 4; };   // BAU2: Wärmekarte nur auf Wunsch („Mehr“)
        for (let ty = 0; ty < MHd; ty++) for (let tx = 0; tx < MWd; tx++) { const v = LM[ty * MWd + tx]; if (!v || !vis(tx, ty) || !SIM.unlocked(tx, ty)) continue; tintTile(tx, ty, v > 0 ? [0.3, 1.2, 0.4] : [1.5, 0.28, 0.2], Math.min(0.42, 0.14 + Math.abs(v) * 0.05), cx, cy, 2); } }
      // Weiche Fläche: Boden leicht getönt, Rand gestrichelt (je Pixel, Abstand zum Grundstück in Welt-Pixeln)
      const area = (s, c, fa, ea) => { const R0 = s.r * 16, x0 = s.x * 16, y0 = s.y * 16, x1 = (s.x + s.w) * 16, y1 = (s.y + s.h) * 16;
        const P = [[x0 - R0, y0 - R0], [x1 + R0, y0 - R0], [x0 - R0, y1 + R0], [x1 + R0, y1 + R0]].map(p => toScreen(p[0], p[1], 0));
        const vx0 = Math.max(0, Math.floor(Math.min(...P.map(p => p[0])) - cx)), vx1 = Math.min(VW - 1, Math.ceil(Math.max(...P.map(p => p[0])) - cx)), vy0 = Math.max(0, Math.floor(Math.min(...P.map(p => p[1])) - cy)), vy1 = Math.min(VH - 1, Math.ceil(Math.max(...P.map(p => p[1])) - cy));
        for (let vy = vy0; vy <= vy1; vy++) { const v2 = (vy + cy - OY) * 2; for (let vx = vx0; vx <= vx1; vx++) { const u = vx + cx - OX, wx = (u + v2) / 2, wy = (v2 - u) / 2, dx = Math.max(0, x0 - wx, wx - x1), dy = Math.max(0, y0 - wy, wy - y1), dd = Math.sqrt(dx * dx + dy * dy); if (dd > R0) continue;
          const o = vy * VW + vx, wi = (vy + cy) * W + vx + cx;
          if (dd > R0 - 3.2) { if (((Math.floor((wx + wy) / 9) + Math.floor((wx - wy) / 9)) & 1) === 0) { fR[o] = fR[o] * (1 - ea) + c[0] * ea; fG[o] = fG[o] * (1 - ea) + c[1] * ea; fB[o] = fB[o] * (1 - ea) + c[2] * ea; } continue; }   // gestrichelter Rand (auch über Häusern sichtbar; im Nebel verdeckt)
          if (KIND[wi] === 2) continue; fR[o] = fR[o] * (1 - fa) + c[0] * fa; fG[o] = fG[o] * (1 - fa) + c[1] * fa; fB[o] = fB[o] * (1 - fa) + c[2] * fa; } } };
      // WIRKUNG: frühere weiche Fläche (area) ersetzt durch wirkung() – Ringe je Wirkung + umrandete Häuser
      // Nähe-Bereich zur Bushaltestelle (Laterne ≤ 4, Bahnsteig ≤ 6 Felder): Boden warm getönt + gestrichelter Feld-Umriss
      const NB = B2.nah; if (NB && NB.set) { const inS = (x, y) => NB.set.has(x + ',' + y), gold = [2.5, 1.55, 0.2];   // durchgehender, warmer Feld-Umriss (anders als die gestrichelte eigene Fläche)
        const seg = (ax, ay, bx2, by2) => { const p = toScreen(ax, ay, 0), q = toScreen(bx2, by2, 0), n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])))); for (let k = 0; k <= n; k++) { const X = p[0] + (q[0] - p[0]) * k / n - cx, Y = p[1] + (q[1] - p[1]) * k / n - cy; dot(X, Y - 1, [2.9, 2.4, 0.9], 0.9); dot(X, Y, gold, 1); dot(X, Y + 1, [0.3, 0.16, 0.03], 0.75); } };
        for (const k of NB.set) { const [x, y] = k.split(',').map(Number); tintTile(x, y, [2.3, 1.7, 0.35], 0.2, cx, cy, 2);
          if (!inS(x, y - 1)) seg(x * 16, y * 16, (x + 1) * 16, y * 16); if (!inS(x, y + 1)) seg(x * 16, (y + 1) * 16, (x + 1) * 16, (y + 1) * 16); if (!inS(x - 1, y)) seg(x * 16, y * 16, x * 16, (y + 1) * 16); if (!inS(x + 1, y)) seg((x + 1) * 16, y * 16, (x + 1) * 16, (y + 1) * 16); } }
      // Kombo-Partner: goldener Umriss um das Grundstück (Schild „Kombo +x %“ setzt ui.js als HTML)
      for (const kb of B2.kombo || []) for (let j = 0; j < kb.h; j++) for (let i = 0; i < kb.w; i++) { tintTile(kb.x + i, kb.y + j, [2.7, 2.1, 0.5], 0.75, cx, cy, true); tintTile(kb.x + i, kb.y + j, [2.4, 1.9, 0.6], 0.2, cx, cy, 2); }
      // Gesichter nur an betroffenen Häusern, dazu höchstens EIN Symbol (der Hauptgrund)
      const AUS = SIM.AUS, sym = (X0, Y0, k) => { const a = AUS[k]; if (!a) return; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const dd = x * x + y * y; if (dd > 30) continue; dot(X0 + x, Y0 + y, dd > 20 ? a.rgb : [1.9, 1.8, 1.5], 0.94); } for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (a.px[y][x] === '#') dot(X0 + x - 3, Y0 + y - 3, a.rgb.map(c => c * 0.55), 1); };
      const E = ok && window.ui && ui.ghostEff; if (E && E.homes) for (const h of E.homes) { const p = toScreen((h.x + h.w / 2) * 16, (h.y + h.h / 2) * 16, 30 + h.h * 6), X0 = Math.round(p[0] - cx), Y0 = Math.round(p[1] - cy), fc = h.face === 'g' ? [0.5, 1.9, 0.5] : h.face === 'r' ? [2.2, 0.45, 0.35] : [2.1, 1.8, 0.4], dk = [0.05, 0.04, 0.03];
        for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const dd = x * x + y * y; if (dd > 42) continue; dot(X0 + x, Y0 + y, dd > 30 ? dk : fc, 1); }
        dot(X0 - 2, Y0 - 2, dk, 1); dot(X0 + 2, Y0 - 2, dk, 1); dot(X0 - 2, Y0 - 1, dk, 1); dot(X0 + 2, Y0 - 1, dk, 1);
        const mo = h.face === 'g' ? [[-3, 1], [-2, 2], [-1, 3], [0, 3], [1, 3], [2, 2], [3, 1]] : h.face === 'r' ? [[-3, 3], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2], [3, 3], [-3, -4], [-2, -3], [3, -4], [2, -3]] : [[-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]]; for (const [mx, my] of mo) dot(X0 + mx, Y0 + my, dk, 1);
        if (h.face !== 'n' && h.ks[0]) sym(X0 + 12, Y0, h.ks[0]); }
      // Grundstück des Bau-Schattens: gültig = hell, sanft pulsierend; ungültig = rot schraffiert (auch ohne Farbe erkennbar)
      const pu = 0.5 + 0.5 * Math.sin(tS * 3.2); bbH = !!(window.BAUBODEN && (() => { try { return BAUBODEN({ ghost, d, ok, cx, cy, VW, VH, W, fR, fG, fB, NOF, KIND, toScreen, tintTile, tS, wish: SIM.ghostWish(ghost.t, ghost.x, ghost.y) }); } catch (e) { return false; } })());   // 31-WUNSCH2: Boden-Hervorhebung aus ui.js (Außenlinie + Wunschbereich)
      if (!bbH) for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const tx = ghost.x + i, ty = ghost.y + j;
        if (ok) { tintTile(tx, ty, [0.85, 1.9, 0.9], 0.42 + 0.14 * pu, cx, cy); tintTile(tx, ty, [2.4, 2.5, 2.3], 0.75, cx, cy, true); } }
    }
    const hatchG = () => { for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const tx = ghost.x + i, ty = ghost.y + j;   // BAU2: ungültig = rot schraffiert, ÜBER dem blassen Schatten (sonst verdeckt ihn das Haus)
        const [sx, sy] = toScreen(tx * 16, ty * 16), X0 = Math.round(sx - cx), Y0 = Math.round(sy - cy);
        for (let y = 0; y <= 16; y++) for (let x = -16; x <= 16; x++) { const q = Math.abs(x) / 16 + Math.abs(y - 8) / 8; if (q > 1.02) continue; const vx = X0 + x, vy = Y0 + y; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue;
          const o = vy * VW + vx, st = ((vx + cx) + (vy + cy) * 2) % 10 < 4, edge = q > 0.86, c = edge ? [2.4, 0.3, 0.22] : st ? [1.9, 0.12, 0.08] : [0.9, 0.22, 0.18], a = edge ? 1 : st ? 0.9 : 0.45; fR[o] = fR[o] * (1 - a) + c[0] * a; fG[o] = fG[o] * (1 - a) + c[1] * a; fB[o] = fB[o] * (1 - a) + c[2] * a; NOF[o] = 1; } } };
    if (!bbH) for (const gw of SIM.ghostWish(ghost.t, ghost.x, ghost.y)) {   // 31-WUNSCH2: nur ohne BAUBODEN · Wunsch-Reichweite: klare blaue Linie um das Haus der Wünschenden
      const wx = (gw.hx + 0.5) * 16, wy = (gw.hy + 0.5) * 16, K = (gw.r + 0.5) * 16, cor = [[wx + K, wy], [wx, wy + K], [wx - K, wy], [wx, wy - K], [wx + K, wy]];
      for (let e = 0; e < 4; e++) { const p = toScreen(cor[e][0], cor[e][1], 0), q = toScreen(cor[e + 1][0], cor[e + 1][1], 0), n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])))); for (let k = 0; k < n; k++) for (let w2 = 0; w2 < 2; w2++) { const vx = Math.round(p[0] + (q[0] - p[0]) * k / n - cx), vy = Math.round(p[1] + (q[1] - p[1]) * k / n - cy) + w2; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue; const o = vy * VW + vx; fR[o] = 0.3; fG[o] = 0.9; fB[o] = 2.2; NOF[o] = 1; } }
      tintTile(gw.hx, gw.hy, [0.4, 0.9, 2], 0.6, cx, cy, true); }
    if (!d.decor) { const dr = SIM.doorOf(ghost); tintTile(dr[0], dr[1], ok ? [1.6, 1.2, 0.3] : [1.3, 0.3, 0.2], 0.45, cx, cy, true); }   // Eingang: nur ein gelber Rahmen
    const mr = mvRef() /* 48-FEHLER */, sp = modelOf(ghost.t, mr ? mr.v || 0 : d.land ? (ghost.x * 7 + ghost.y * 13) & 3 : 0, mr, SIM.rot), bounce = snapT > 0 ? Math.round(Math.sin(snapT / 0.14 * Math.PI) * 3) : 0;
    { const gbx = OX + (ghost.x - ghost.y) * 16 - sp.ax, gby = OY + (ghost.x + ghost.y) * 8 - sp.ay - bounce; drawSpriteLit(sp, gbx, gby, ok ? 0.94 : 0.5, cx, cy);   // BAU2: Geist kräftiger + heller Umriss (hebt sich auch grau-auf-grau ab)
      const oc = ok ? [2.7, 2.6, 2.1] : [2.8, 0.9, 0.7], sw = sp.w, sh = sp.h, F0 = (x, y) => x >= 0 && y >= 0 && x < sw && y < sh && sp.dep[y * sw + x] > -1e8;
      for (let y = -1; y <= sh; y++) for (let x = -1; x <= sw; x++) { if (F0(x, y) || !(F0(x - 1, y) || F0(x + 1, y) || F0(x, y - 1) || F0(x, y + 1))) continue;
        const vx = gbx + x - cx, vy = gby + y - cy; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue; const o = vy * VW + vx; fR[o] = oc[0]; fG[o] = oc[1]; fB[o] = oc[2]; NOF[o] = 1; } }
    if (!ok && !bbH) hatchG();   // 31-WUNSCH2
  }
  { const bv = !ghost && window.BAUANTRAG && BAUANTRAG.vorschau; if (bv) {   // BAUANTRAG: Bau-Geist nur nach „Platz ansehen“ – hell, mit Umriss, eigener weicher Ring, Eingang
    const pu = 0.5 + 0.5 * Math.sin(performance.now() / 1000 * 3.2), d0 = G.BDEF[bv.t];
    if (d0.lg && d0.lg[1]) { const R0 = (d0.lg[1] + 0.5) * 16, cxw = (bv.x + bv.w / 2) * 16, cyw = (bv.y + bv.h / 2) * 16, n = Math.ceil(R0 * 6.3); for (let k = 0; k < n; k += 2) { const a = k / n * Math.PI * 2, p = toScreen(cxw + Math.cos(a) * R0, cyw + Math.sin(a) * R0, 0), vx = Math.round(p[0] - cx), vy = Math.round(p[1] - cy); if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue; const o = vy * VW + vx; fR[o] = fR[o] * 0.2 + 2.2; fG[o] = fG[o] * 0.2 + 2.0; fB[o] = fB[o] * 0.2 + 1.3; NOF[o] = 1; } }
    for (let j = 0; j < bv.h; j++) for (let i = 0; i < bv.w; i++) { tintTile(bv.x + i, bv.y + j, [0.9, 1.8, 2.2], 0.3 + 0.12 * pu, cx, cy); tintTile(bv.x + i, bv.y + j, [2.4, 2.5, 2.3], 0.7, cx, cy, true); }
    { const dr = SIM.doorOf({ id: -1, t: bv.t, x: bv.x, y: bv.y, q: bv.r, lv: 1 }); tintTile(dr[0], dr[1], [1.6, 1.2, 0.3], 0.45, cx, cy, true); }
    const sp = modelOf(bv.t, 0, null, bv.r); if (sp) { const gbx = OX + (bv.x - bv.y) * 16 - sp.ax, gby = OY + (bv.x + bv.y) * 8 - sp.ay; drawSpriteLit(sp, gbx, gby, 0.9, cx, cy);
      const sw = sp.w, sh = sp.h, F0 = (x, y) => x >= 0 && y >= 0 && x < sw && y < sh && sp.dep[y * sw + x] > -1e8;
      for (let y = -1; y <= sh; y++) for (let x = -1; x <= sw; x++) { if (F0(x, y) || !(F0(x - 1, y) || F0(x + 1, y) || F0(x, y - 1) || F0(x, y + 1))) continue; const vx = gbx + x - cx, vy = gby + y - cy; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue; const o = vy * VW + vx; fR[o] = 2.6; fG[o] = 2.7; fB[o] = 2.9; NOF[o] = 1; } } } }
  if (paintHover && tool) tintTile(paintHover[0], paintHover[1], SIM.canPaint(tool, paintHover[0], paintHover[1]) ? [1.4, 1.2, 0.5] : [1.2, 0.2, 0.2], 0.55, cx, cy, true);
  PR('rain+ghost');
  if (SZq) { G36.schwaden({ NOF, KIND, DEP, W, H, VW, VH, cx, cy, OX, OY, FLM, LKM, FW4, FH4, Tm, ganz: !!FOTOR }); SBf = G36.sw.buf; PR('g36n'); }   /* 36-GRAFIK: Bodennebel 2 (Schwaden in drei Lagen) → Puffer, alle Wege mischen ihn gleich ein */
  // 6) Nebel: Bodennebel, gesperrtes Land, Nebelmaschinen, Rauch
  const fkey = cx + ',' + cy + ',' + fw + ',' + fh; FC.n++;
  if (FC.k !== fkey || FC.buf !== fogD || !(FC.n % ((window.GQ && GQ.fogEvery) || 2))) { FC.k = fkey; FC.buf = fogD;
  fogPass(cx, cy, Tm, sun, lamp);   // 27B-LEISTUNG: eigene Funktion (siehe worldPass)
  }
  PR('fog');
  finalPass(cx, cy, F); const night = F.dark, offx = cx & 3, offy = cy & 3;
  PR('final');
  ctx.putImageData(img, 0, 0);
  { const bl0 = window.GQ && GQ.bloom != null ? GQ.bloom : 2; if (window.FPS32_AUS || (bl0 > 0 && BLANY)) bloomX.putImageData(bloomImg, 0, 0); }   /* 32-FPS: Leuchten nur hochladen, wenn es gezeichnet wird und etwas leuchtet */
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 0.32 + night * 0.22;
  if (window.FPS32_AUS || BLANY) { const bl = window.GQ && GQ.bloom != null ? GQ.bloom : 2;   // GRAFIK: Leuchten 0/1/2 Schichten   /* 32-FPS: ohne hellen Punkt (leeres Leuchtbild) entfällt das Überblenden – Ergebnis gleich */
    const b36 = window.GRAFIK36 && G36.teile.licht ? 2 : 0;   /* 36-GRAFIK: Schein mittig */ if (bl > 0) ctx.drawImage(bloomCv, -offx - 2 + b36, -offy - 2 + b36, fw * 4, fh * 4); ctx.globalAlpha = 0.18 + night * 0.12; if (bl > 1) ctx.drawImage(bloomCv, -offx - 8 + b36, -offy - 6 + b36, fw * 4 + 12, fh * 4 + 8); } ctx.restore();
  ctx.imageSmoothingEnabled = false;
  overlays(cx, cy); PR('put+bloom+ovl');
}
function digits(x, y, s, col, flat) {   // WAHL: flat = ohne Schatten (sonst doppelte, verschmierte Ziffer auf hellem Grund)
  const Fn = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', '-': '000000111000000' };
  let X = Math.round(x - s.length * 2), Y = Math.round(y);
  for (const ch of s) { const f = Fn[ch]; if (f) for (let i = 0; i < 15; i++) if (f[i] === '1') { if (!flat) { ctx.fillStyle = '#000'; ctx.fillRect(X + i % 3 + 1, Y + ((i / 3) | 0) + 1, 1, 1); } ctx.fillStyle = col; ctx.fillRect(X + i % 3, Y + ((i / 3) | 0), 1, 1); } X += 4; }
}
// kleine Ersatz-Symbole für Gefühlsblasen, falls BUBBLES (Agent KUNST) fehlt
const fbBub = {};
function bubbleImg(kind) {
  const B = window.BUBBLES; if (B && (kind in B) && B[kind]) return B[kind];
  if (window.SLART2 && SLART2.PICT && /^(baby|kalt|heiss|eis|schnee)$/.test(kind)) { const b2 = SLART2.bubble(kind); if (b2) return b2; }   // STADTLEBEN2: neue Blasen
  if (fbBub[kind]) return fbBub[kind];
  const c = A.cv(11, 11), x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  R(1, 0, 9, 10, '#f4ecda'); R(0, 1, 11, 8, '#f4ecda'); R(4, 10, 2, 1, '#f4ecda'); const ink = '#1d1b24', red = '#d0304a';
  const heart = (col) => { R(2, 3, 3, 2, col); R(6, 3, 3, 2, col); R(2, 4, 7, 2, col); R(3, 6, 5, 1, col); R(4, 7, 3, 1, col); R(5, 8, 1, 1, col); };
  if (kind === 'herz') heart(red); else if (kind === 'verknallt') { heart('#ff6aa0'); R(8, 1, 2, 2, '#ff6aa0'); }
  else if (kind === 'lachen') { R(3, 3, 1, 2, ink); R(7, 3, 1, 2, ink); R(2, 6, 7, 1, ink); R(3, 7, 5, 1, ink); R(4, 8, 3, 1, '#d0681e'); }
  else if (kind === 'nett') { R(3, 3, 1, 2, ink); R(7, 3, 1, 2, ink); R(3, 6, 1, 1, ink); R(4, 7, 3, 1, ink); R(7, 6, 1, 1, ink); }
  else if (kind === 'naja') { R(2, 5, 2, 2, ink); R(5, 5, 2, 2, ink); R(8, 5, 2, 2, ink); }
  else if (kind === 'genervt') { R(2, 3, 3, 1, ink); R(6, 3, 3, 1, ink); R(3, 4, 1, 1, ink); R(7, 4, 1, 1, ink); R(3, 7, 5, 1, ink); }
  else if (kind === 'streit') { R(6, 1, 2, 3, '#e0a020'); R(4, 4, 4, 1, '#e0a020'); R(4, 5, 2, 3, '#e0a020'); R(3, 8, 2, 1, '#e0a020'); }
  else if (kind === 'angst') { R(3, 2, 2, 3, ink); R(6, 2, 2, 3, ink); R(4, 6, 3, 3, ink); R(9, 2, 1, 3, '#50a0e0'); }
  else if (kind === 'idee') { R(4, 1, 3, 1, '#e0b020'); R(3, 2, 5, 4, '#f0d040'); R(4, 6, 3, 1, '#e0b020'); R(4, 7, 3, 2, '#8a8a90'); }
  else if (kind === 'wolke') { R(1, 0, 9, 10, '#d8d4cc'); R(0, 1, 11, 8, '#d8d4cc'); R(3, 3, 5, 3, '#4a4a58'); R(2, 4, 7, 2, '#4a4a58'); R(3, 7, 1, 2, '#50a0e0'); R(6, 7, 1, 2, '#50a0e0'); }
  else return null;   /* 33-KRAFT: unbekannte Art → lieber keine als eine leere Blase */
  return fbBub[kind] = c;
}
// ZOOMSCHARF: Gefühls-/Info-Blasen auf eigener Leinwand in Bildschirm-Auflösung (#zs-blasen, über Spielbild und Nah-Ebene).
// Größe je Blasen-Pixel = Zoom, aber gedeckelt: nie größer als 1,5× der Normalgröße, nie kleiner als 2 Punkte (lesbar); immer ganze Gerätepixel (scharf).
// Spitze der Blase sitzt mit kleinem Abstand über dem Kopf (Kopf-Anker + 4 Welt-Pixel), das Gesicht bleibt frei.
// (Variablen stehen oben bei SCALE: zsBase, zsCv, zsG, zsDirty, ZSQ, ZSE)   // ZSQ = Blasen dieses Bildes (overlays), ZSE = von außen (stadtleben.js, window.ZSBLASE)
function zsPx() { const dpr = devicePixelRatio || 1, hi = Math.max(2, zsBase * 1.5), bs = SCALE < 2 ? 2 : SCALE > hi ? hi : SCALE; return Math.max(1, Math.round(bs * dpr)) / dpr; }
// Lage einer Blase im Bildpuffer (Welt-Bildpunkte): Mitte x, Unterkante (Spitze) y, Breite, Höhe
function zsBox(sx, sy, im, lift) { const s = zsPx() / SCALE; return [sx, sy - 4 - lift * s, im.width * s, im.height * s]; }
const ZSS = {}; function zsSign(cl) { const k = cl ? 'c' : 'l'; if (ZSS[k]) return ZSS[k]; const c = A.cv(13, 11), x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  R(0, 0, 13, 11, '#2a1708'); R(1, 1, 11, 9, cl ? '#c9b48a' : '#ffd27a'); if (cl) { R(3, 3, 7, 1, '#2a1708'); R(3, 5, 7, 1, '#2a1708'); R(3, 7, 5, 1, '#2a1708'); } else { R(4, 2, 4, 1, '#2a1708'); R(7, 3, 2, 2, '#2a1708'); R(5, 5, 2, 1, '#2a1708'); R(5, 7, 2, 2, '#2a1708'); } return ZSS[k] = c; }
// 31-WARN: Warndreieck über Gebäuden ohne Straßen-Anschluss (statt Bauschild „NO ROAD YET“)
let ZSW = null; function zsWarn() { if (ZSW) return ZSW; const c = A.cv(17, 16), x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  for (let y = 0; y < 15; y++) { const h = Math.round(y * 8 / 14); R(8 - h, y, 2 * h + 1, 1, '#2a1708'); if (y > 1 && y < 14 && h > 1) R(9 - h, y, 2 * h - 1, 1, y < 6 ? '#ffd968' : '#f2a91c'); }
  R(2, 15, 13, 1, 'rgba(42,23,8,.3)'); R(8, 5, 1, 5, '#2a1708'); R(8, 11, 1, 2, '#2a1708'); return ZSW = c; }
// 31-PERF: Blasen-Leinwand nicht in voller Geräteauflösung (am Handy 1170×2532 = 11 MB): 1 Leinwand-Punkt = zsC Gerätepunkte. zsC teilt die Blasen-Pixelgröße sd,
// darum bleibt jede Blase pixelgenau scharf (Lage auf zsC Gerätepunkte gerundet, ≤ 1 CSS-Pixel). Umgeschaltet wird erst, wenn die Größe 0,3 s (feiner) bzw. 1 s (gröber) gleich bleibt – kein Neuanlegen mitten im Zoomen.
let zsC = 1, zsCw = 1, zsCt = 0;
function zsPickC(sd, dpr) { const m = Math.max(1, Math.min(4, Math.floor(dpr + 0.01))); for (let c = m; c > 1; c--) if (sd % c === 0) return c; return 1; }
function zsEnsure() {
  const dpr = devicePixelRatio || 1, sd = Math.round(zsPx() * dpr), want = window.__ZSFULL ? 1 : zsPickC(sd, dpr), now = performance.now();
  if (want !== zsC) { if (want !== zsCw) { zsCw = want; zsCt = now; } else if (now - zsCt > (want < zsC ? 300 : 1000)) zsC = want; } else zsCw = want;
  const c = zsC, D2 = Math.round(innerWidth * dpr), E2 = Math.round(innerHeight * dpr), W2 = Math.ceil(D2 / c), H2 = Math.ceil(E2 / c);
  if (!zsCv) { zsCv = document.createElement('canvas'); zsCv.id = 'zs-blasen'; zsCv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges'; zsG = zsCv.getContext('2d'); }
  if (zsCv.width !== W2 || zsCv.height !== H2) { zsCv.width = W2; zsCv.height = H2; zsCv.style.width = W2 * c / dpr + 'px'; zsCv.style.height = H2 * c / dpr + 'px'; zsDirty = []; zsCv._c = c; }
  let last = cvs; for (let n = cvs.nextElementSibling; n && n.tagName === 'CANVAS'; n = n.nextElementSibling) last = n;   // über allen Spiel-Ebenen (#game, #nah, #mo-cv, #sl-cv), unter der Oberfläche
  if (last !== zsCv) last.after(zsCv);
}
function zsDraw() {
  if (!zsCv && !ZSQ.length && !ZSE.length) return; zsEnsure(); const g = zsG, dpr = devicePixelRatio || 1;
  for (const d of zsDirty) g.clearRect(d[0], d[1], d[2], d[3]); zsDirty = [];
  if (OVR || (!ZSQ.length && !ZSE.length)) { ZSE.length = 0; if (zsCv.style.display !== 'none') zsCv.style.display = 'none'; return; }   // ZOOMSCHARF: ohne Blasen keine zusätzliche Bild-Ebene (spart Zusammensetzen am Handy)
  if (zsCv.style.display === 'none') zsCv.style.display = '';
  const r = { left: VERS[0], top: VERS[1] }, kx = SCALE, ky = SCALE, cx = cvs._cx, cy = cvs._cy /* 61-KAMERA */, zc = zsCv._c || 1, sd = Math.round(zsPx() * dpr) / zc;   // 31-PERF: in Leinwand-Punkten (zc Gerätepunkte); sd ist ganzzahlig, wenn zc passt, sonst kurz (≤ 1 s beim Zoomen) leicht ungleich
  g.imageSmoothingEnabled = false;
  for (const q of ZSQ.concat(ZSE)) { const [bx, by] = zsBox(q.sx, q.sy, q.im, q.lift), w = q.im.width * sd, h = q.im.height * sd;
    const X = Math.round((((bx - cx) * kx + r.left) * dpr - w * zc / 2) / zc), Y = Math.round(((by - cy) * ky + r.top) * dpr / zc - h); if (X < -w || Y < -h || X > zsCv.width || Y > zsCv.height) continue;
    g.globalAlpha = q.a; g.drawImage(q.im, X, Y, w, h); zsDirty.push([X - 1, Y - 1, Math.ceil(w) + 2, Math.ceil(h) + 2]); }
  g.globalAlpha = 1; ZSE.length = 0;
}
window.ZSBLASE = { push(im, wx, wy, wz, a, lift) { if (!im || OVR) return; const [sx, sy] = toScreen(wx, wy, wz || 0); ZSE.push({ im, sx, sy, a: a == null ? 1 : a, lift: lift || 0 }); }, get px() { return zsPx(); } };
// ---------- GEBIET: Schilder am Nebelrand, Sternwarte, Nebel hebt sich ----------
function signPos(a) { const [sx, sy] = toScreen(a.sign[0] * 16 + 8, a.sign[1] * 16 + 8, 0); return [sx, sy]; }
function signAreas() { const S = SIM.S, R = (window.GEBIET && GEBIET.RINGA) || [], nurKauf = !!GEBIET.kaufbar; return GEBIET.AREAS.concat(R.filter(r => S && S.ring === r.ring - 1)).filter(a => !nurKauf || GEBIET.kaufbar(a.id)); }   // GEBIET: Schild nur an kaufbarem Land (auch im Bau-Modus)
function signAt(bx, by) { if (!window.GEBIET) return null; for (const a of signAreas()) { if (GEBIET.has(a.id)) continue; const [sx, sy] = signPos(a); if (Math.abs(bx - sx) < Math.max(14, 24 / SCALE) && by > sy - 30 && by < sy + Math.max(4, 10 / SCALE)) return a; } return null; }
function signText(x, y, s) {   // kleine Pixelschrift (Ziffern + Punkt) mit Schatten
  const Fn = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111' };
  let X = x; for (const ch of s) { if (ch === '.') { ctx.fillStyle = '#fff3c8'; ctx.fillRect(X, y + 4, 1, 1); X += 3; continue; } const f = Fn[ch]; if (f) for (let i = 0; i < 15; i++) if (f[i] === '1') { ctx.fillStyle = '#3a220c'; ctx.fillRect(X + i % 3 + 1, y + ((i / 3) | 0) + 1, 1, 1); ctx.fillStyle = '#fff3c8'; ctx.fillRect(X + i % 3, y + ((i / 3) | 0), 1, 1); } X += 4; }
}
function drawSigns(cx, cy) {
  if (!window.GEBIET) return; const tk = SIM.clockT, night = F ? F.dark : 0;
  // Sternwarte auf dem Hügel: Umriss über dem Nebel, nachts ein schwaches Licht in der Kuppel
  { const h = GEBIET.AREAS.find(a => a.id === 'huegel'); if (h && !GEBIET.has('huegel')) { const [sx, sy] = toScreen(55 * 16, 3 * 16, 0), X = Math.round(sx - cx), Y = Math.round(sy - cy);
    if (X > -40 && Y > -60 && X < VW + 40 && Y < VH + 20) { ctx.fillStyle = night > 0.4 ? '#1c2430' : '#4a5260'; ctx.fillRect(X - 9, Y - 16, 18, 16); for (let r = 0; r < 9; r++) { const w = Math.round(Math.sqrt(81 - r * r)); ctx.fillRect(X - w, Y - 16 - r, w * 2, 1); }
      ctx.fillStyle = night > 0.4 ? '#141a22' : '#353c48'; ctx.fillRect(X + 1, Y - 24, 3, 9); ctx.fillRect(X + 3, Y - 27, 4, 3);
      if (night > 0.3) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(tk * 1.7); ctx.fillStyle = '#9fd6ff'; ctx.fillRect(X - 2, Y - 21, 3, 3); ctx.globalAlpha = 1; } } } }
  for (const a of signAreas()) {
    if (GEBIET.has(a.id)) continue; const [sx, sy] = signPos(a), X = Math.round(sx - cx), Y = Math.round(sy - cy);
    if (X < -30 || Y < -40 || X > VW + 30 || Y > VH + 10) continue;
    const bob = Math.round(Math.sin(tk * 2 + a.sign[0]) * 0.6), lk = (a.lock || 0) > ((SIM.S.flags && +SIM.S.flags.kapitel) || 1);
    ctx.fillStyle = '#2a1a0e'; ctx.fillRect(X - 1, Y - 12, 3, 13);   // Pfosten
    const s = lk ? '' : String(a.cost).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), w = lk ? 16 : s.length * 4 + 13, by = Y - 23 + bob, x0 = X - (w >> 1);
    ctx.fillStyle = '#1a0f07'; ctx.fillRect(x0 - 1, by - 1, w + 2, 12); ctx.fillStyle = lk ? '#5a5a66' : '#9a6a32'; ctx.fillRect(x0, by, w, 10); ctx.fillStyle = lk ? '#70707c' : '#b88442'; ctx.fillRect(x0, by, w, 2);
    if (lk) { ctx.fillStyle = '#e8d8a0'; ctx.fillRect(X - 2, by + 4, 5, 4); ctx.fillRect(X - 1, by + 2, 1, 2); ctx.fillRect(X + 1, by + 2, 1, 2); ctx.fillRect(X - 1, by + 2, 3, 1); }
    else { ctx.fillStyle = '#ffd24a'; ctx.fillRect(x0 + 2, by + 3, 3, 5); ctx.fillStyle = '#c89a20'; ctx.fillRect(x0 + 3, by + 4, 1, 3); signText(x0 + 7, by + 3, s); }
  }
}
let LIFT = null; const RFADE = {};   // Übergang der Ausstrahlungs-Ringe beim Platzieren
// WIRKUNG: Wirkungs-Ansicht für ALLE Gebäude mit Ausstrahlung (angetippt oder als Bau-Schatten).
// Je Wirkung ein dünner Ring in deren Farbe (Plus durchgezogen, Minus gestrichelt) + kleines Symbol am Ring (wie in der Liste „Ausstrahlung“);
// betroffene Häuser nur dezent umrandet (grün = spürt Plus, rot = Minus, beides = gestreift). Einzugsgebiet (cover) als feine Punktlinie.
// Häuser werden nur beim Wechsel von Auswahl/Platz/Stadt neu berechnet (Cache), je Bild nur Linien zeichnen.
let wkKey = '', wkC = null, wkFl = 0, wkQ = null;
function wirkCalc(src, dw, dh, au, gx) {
  const out = []; if (!au || !au.length) return out;
  for (const h of SIM.S.b) { if (h === gx) continue; const hd = SIM.DB(h); if (!hd || !hd.cap || h.closed) continue;
    const dx = Math.max(0, h.x - (src.x + dw), src.x - (h.x + hd.w)), dy = Math.max(0, h.y - (src.y + dh), src.y - (h.y + hd.h)), gap = Math.hypot(dx, dy); let p = 0, m = 0;
    for (const a of au) if (gap <= a[2]) { if (a[1] > 0) p = 1; else if (a[1] < 0) m = 1; }
    if (p || m) out.push({ x: h.x, y: h.y, w: hd.w, h: hd.h, p, m }); }
  return out;
}
function wirkung(cx, cy) {
  const UI = window.ui; let src = null, d = null, homes = true;
  if (UI && UI.flInfo && !UI.flInfo._wk) { const f0 = UI.flInfo; UI.flInfo = id => { wkFl = id; return f0(id); }; UI.flInfo._wk = 1; }   // Flächen-Fenster merken (auch aus Listen geöffnet)
  if (ghost) { d = SIM.PD(ghost.t); if (!d || d.paint || (G.S.gruend && G.S.gruend.t === ghost.t)) return; src = ghost; homes = !!G.canGhost(); }
  else if (UI && UI.open === 'binfo') { const b = UI.wkB && UI.wkB.t ? UI.wkB : sel; if (!b || !b.t || !G.BDEF[b.t] || !SIM.S.b.includes(b)) return; d = SIM.DB(b); if (!d || d.cap) return; src = b; }   // Wohnhäuser zeigen statt Ausstrahlung ihre Lage
  else if (UI && UI.open === 'fl' && wkFl && window.FLAECHE) { const f0 = FLAECHE.get && FLAECHE.get(+wkFl), qk = wkFl + '|' + (SIM.S.day || 0) + '|' + (f0 ? f0.n + ',' + f0.lv : ''); if (!wkQ || wkQ.k !== qk) wkQ = { k: qk, q: (FLAECHE.quellen() || []).find(q => q.fl === +wkFl) }; const q = wkQ.q; if (!q || !q.au) return; src = { id: 'fl' + q.fl, lv: q.lv + ',' + q.n, x: q.x, y: q.y }; d = { w: q.w, h: q.h, au: q.au }; }   // Flächen (Park …): Ausstrahlung ab dem Rechteck, wie sim.js rechnet
  if (!src) return;
  const au = d.au || [], cov = d.cover || 0; if (!au.length && !cov) return;
  const key = (ghost ? 'g' + ghost.t + ',' + ghost.x + ',' + ghost.y + ',' + SIM.rot + ',' + homes : 'b' + src.id + ',' + (src.lv || 1)) + '|' + SIM.S.b.length + '|' + (SIM.S.day || 0);
  if (key !== wkKey) { wkKey = key; wkC = { homes: homes ? wirkCalc(src, d.w, d.h, au, ghost ? null : src) : [] }; }
  const put = (vx, vy, c, al) => { vx = Math.round(vx); vy = Math.round(vy); if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) return; const o = vy * VW + vx; fR[o] = fR[o] * (1 - al) + c[0] * al; fG[o] = fG[o] * (1 - al) + c[1] * al; fB[o] = fB[o] * (1 - al) + c[2] * al; NOF[o] = 1; };
  const GRN = [0.45, 2.1, 0.55], RED = [2.5, 0.45, 0.3], DK = [0.06, 0.05, 0.04], CR = [2.0, 1.9, 1.6];
  // 1) betroffene Häuser: Grundstücks-Umriss (1 px) + ganz leichte Bodentönung
  for (const h of wkC.homes) { const both = h.p && h.m, c1 = h.p ? GRN : RED;
    for (let j = 0; j < h.h; j++) for (let i = 0; i < h.w; i++) tintTile(h.x + i, h.y + j, c1, 0.1, cx, cy, 2);
    const C = [[h.x, h.y], [h.x + h.w, h.y], [h.x + h.w, h.y + h.h], [h.x, h.y + h.h], [h.x, h.y]];
    let k0 = 0; for (let e = 0; e < 4; e++) { const p = toScreen(C[e][0] * 16, C[e][1] * 16, 0), q = toScreen(C[e + 1][0] * 16, C[e + 1][1] * 16, 0), n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))));
      for (let k = 0; k < n; k++, k0++) { const X = p[0] + (q[0] - p[0]) * k / n - cx, Y = p[1] + (q[1] - p[1]) * k / n - cy; put(X, Y, both ? ((k0 >> 2) & 1 ? RED : GRN) : c1, 0.85); } } }
  // 2) Einzugsgebiet (Raute, wie die Abdeckung zählt): feine helle Punktlinie
  if (cov) { const mx = (src.x + 0.5) * 16, my = (src.y + 0.5) * 16, K = (cov + 0.5) * 16, cor = [[mx + K, my], [mx, my + K], [mx - K, my], [mx, my - K], [mx + K, my]];
    for (let e = 0; e < 4; e++) { const p = toScreen(cor[e][0], cor[e][1], 0), q = toScreen(cor[e + 1][0], cor[e + 1][1], 0), n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))));
      for (let k = 0; k < n; k += 3) put(p[0] + (q[0] - p[0]) * k / n - cx, p[1] + (q[1] - p[1]) * k / n - cy, CR, 0.55); } }
  // 3) je Wirkung ein Ring (abgerundet um das Grundstück, Reichweite ab Kante); gleicher Radius → zweiter Ring leicht nach innen
  const AUS = SIM.AUS, used = [], marks = [];
  const order = au.slice().sort((p, q) => (q[1] > 0) - (p[1] > 0) || q[2] - p[2]);
  order.forEach((a, ix) => { const A = AUS[a[0]]; if (!A || !a[2]) return; let R0 = a[2] * 16; while (used.some(u => Math.abs(u - R0) < 3)) R0 -= 4; used.push(R0);
    const x0 = src.x * 16, y0 = src.y * 16, x1 = (src.x + d.w) * 16, y1 = (src.y + d.h) * 16, pts = [];
    const arc = (ax, ay, t0) => { for (let k = 0; k <= 12; k++) { const t = t0 + k / 12 * Math.PI / 2; pts.push([ax + Math.cos(t) * R0, ay + Math.sin(t) * R0]); } };
    arc(x1, y1, 0); arc(x0, y1, Math.PI / 2); arc(x0, y0, Math.PI); arc(x1, y0, Math.PI * 1.5); pts.push(pts[0]);
    const plus = a[1] > 0, col = A.rgb; let L = 0, best = null;
    const want = [[0, -1], [1, 0], [-1, 0], [0, 1]][ix % 4];   // Symbol-Platz: oben, rechts, links, unten am Ring
    for (let i = 0; i < pts.length - 1; i++) { const p = toScreen(pts[i][0], pts[i][1], 0), q = toScreen(pts[i + 1][0], pts[i + 1][1], 0), n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))));
      for (let k = 0; k < n; k++, L++) { const X = p[0] + (q[0] - p[0]) * k / n - cx, Y = p[1] + (q[1] - p[1]) * k / n - cy; const sc = X * want[0] + Y * want[1]; if (!best || sc > best[2]) best = [X, Y, sc];
        if (plus || (L % 8) < 5) { put(X, Y, col, 0.9); put(X, Y + 1, DK, 0.35); } } }
    if (best) marks.push([best[0], best[1], A, plus]); });
  // 4) Symbol-Plakette am Ring (gleich wie das Symbol in der Liste), kleiner Plus/Minus-Punkt
  for (const [X0r, Y0r, A, plus] of marks) { const X0 = Math.round(X0r), Y0 = Math.round(Y0r);
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const dd = x * x + y * y; if (dd > 40) continue; put(X0 + x, Y0 + y, dd > 30 ? DK : dd > 20 ? A.rgb : CR, 0.95); }
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (A.px[y][x] === '#') put(X0 + x - 3, Y0 + y - 3, A.rgb.map(c => c * 0.6), 1);
    const sx = X0 + 5, sy = Y0 - 5, sc = plus ? GRN : RED; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const dd = x * x + y * y; if (dd > 10) continue; put(sx + x, sy + y, dd > 5 ? DK : sc, 1); }
    put(sx - 1, sy, CR, 1); put(sx, sy, CR, 1); put(sx + 1, sy, CR, 1); if (plus) { put(sx, sy - 1, CR, 1); put(sx, sy + 1, CR, 1); } }
}
function liftTick(real) {
  if (LIFT && window.GRAFIK36 && G36.teile.rand) WS.sig = '';   /* 36-GRAFIK: Kartenrand folgt dem sich hebenden Nebel */
  if (!LIFT) return; const L = LIFT; L.t += real; const k = L.t / L.dur, [x0, y0, x1, y1] = L.box, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, R = Math.hypot(x1 - mx, (y1 - my) * 2) || 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * FW4 + x, d = Math.hypot(x - mx, (y - my) * 2) / R, q = clamp((k * 1.6 - d * 0.6), 0, 1), e = q * q * (3 - 2 * q); LKM[i] = L.from[i] + (L.to[i] - L.from[i]) * e; }
  if (L.t < L.dur * 0.6 && Math.random() < real * 14) { const a = L.a, tx = a.x0 + Math.random() * (a.x1 - a.x0 + 1), ty = a.y0 + Math.random() * (a.y1 - a.y0 + 1); vparts.push({ k: 'smoke', x: tx * 16, y: ty * 16, z: 4, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, vz: 14, t: 0, life: 3.5, r: 9, fog: 1 }); }
  if (k >= 1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) LKM[y * FW4 + x] = L.to[y * FW4 + x]; LIFT = null; }
}
// abgerundeter Ring um ein Grundstück (gleiche Form wie die Ausstrahlungs-Ringe beim Platzieren), direkt in den Lichtpuffer
function rring(s0, c, a, thick, cx, cy) {
  const dot = (vx, vy, al) => { vx = Math.round(vx); vy = Math.round(vy); if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) return; const o = vy * VW + vx; fR[o] = fR[o] * (1 - al) + c[0] * al; fG[o] = fG[o] * (1 - al) + c[1] * al; fB[o] = fB[o] * (1 - al) + c[2] * al; NOF[o] = 1; };
  const R0 = s0.r * 16, x0 = s0.x * 16, y0 = s0.y * 16, x1 = (s0.x + s0.w) * 16, y1 = (s0.y + s0.h) * 16, pts = [];
  const arc = (ax, ay, a0) => { for (let k = 0; k <= 12; k++) { const t = a0 + k / 12 * Math.PI / 2; pts.push([ax + Math.cos(t) * R0, ay + Math.sin(t) * R0]); } };
  arc(x1, y1, 0); arc(x0, y1, Math.PI / 2); arc(x0, y0, Math.PI); arc(x1, y0, Math.PI * 1.5); pts.push(pts[0]);
  for (let i = 0; i < pts.length - 1; i++) { const p = toScreen(pts[i][0], pts[i][1], 0), q = toScreen(pts[i + 1][0], pts[i + 1][1], 0), n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])))); for (let k = 0; k < n; k++) { const X = p[0] + (q[0] - p[0]) * k / n - cx, Y = p[1] + (q[1] - p[1]) * k / n - cy; dot(X, Y, a); if (thick) dot(X, Y + 1, a * 0.8); } }
}
// Fundstücke: Lichtspur hinter Wilma, Glühwürmchen-Schwarm, Glitzer-Ring am Fundort
function drawFund(cx, cy) {
  const W = window.FUND && FUND.W; if (!W) return; const tk = SIM.clockT;
  for (const p of W.trail) { const [sx, sy] = toScreen(p.x, p.y - 3, 10), X = Math.round(sx - cx), Y = Math.round(sy - cy), a = Math.max(0, 1 - p.t / 2.2); if (X < -4 || Y < -4 || X > VW + 4 || Y > VH + 4) continue; ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#cfeeff'; ctx.fillRect(X, Y, 1, 1); ctx.globalAlpha = a * 0.35; ctx.fillRect(X - 1, Y, 3, 1); ctx.fillRect(X, Y - 1, 1, 3); }
  ctx.globalAlpha = 1;
  const g = W.glow; if (g) { const [sx, sy] = toScreen(g.x, g.y, 0); for (let i = 0; i < 14; i++) { const a = tk * (0.7 + i * 0.05) + i * 2.1, X = Math.round(sx - cx + Math.cos(a) * (6 + (i % 4) * 2.5)), Y = Math.round(sy - cy - 8 + Math.sin(a * 1.3) * (4 + (i % 3) * 2)), on = 0.5 + 0.5 * Math.sin(tk * 3 + i); ctx.globalAlpha = 0.35 + on * 0.65; ctx.fillStyle = '#f8ff9a'; ctx.fillRect(X, Y, 1, 1); ctx.globalAlpha = on * 0.3; ctx.fillRect(X - 1, Y, 3, 1); ctx.fillRect(X, Y - 1, 1, 3); } ctx.globalAlpha = 1; }
  const k = W.spark; if (k) { const [sx, sy] = toScreen(k.x, k.y, 0), R = 4 + k.t * 14, a = Math.max(0, 1 - k.t / 2); ctx.globalAlpha = a; ctx.fillStyle = '#fff3b0'; for (let i = 0; i < 28; i++) { const q = i / 28 * Math.PI * 2; ctx.fillRect(Math.round(sx - cx + Math.cos(q) * R), Math.round(sy - cy + Math.sin(q) * R * 0.5), 1, 1); } ctx.globalAlpha = 1; }
}
function overlays(cx, cy) {
  rauchMalen(cx, cy);   /* 61-RAUCH: unter allen Anzeigen, auch auf Fotos */
  if (window.ALBUM_SAUBER) return;   // ALBUM: Album-Foto ohne Welt-Symbole (Info-/Wunsch-Symbole, Blasen, Schilder, Raster, Auswahl)
  if (window.HOFFELD) HOFFELD.draw(ctx, toScreen, cx, cy, VW, VH, sel);   // 29-H2: Umriss der Felder eines gewählten Hofs (unter Schildern)
  drawSigns(cx, cy); drawFund(cx, cy); if (window.BAUMOMENT && BAUMOMENT.teilchen) BAUMOMENT.draw(ctx, toScreen, cx, cy, VW, VH, F ? F.dark : 0);   // BAUMOMENT
  if (window.BESONDER) BESONDER.draw(ctx, toScreen, cx, cy, VW, VH, F ? F.dark : 0, SIM.clockT);   // BESONDER
  if (window.VIERTEL && VIERTEL.draw) VIERTEL.draw(ctx, toScreen, cx, cy, VW, VH, F ? F.dark : 0, SIM.clockT);
  if (window.FESTE) FESTE.draw(ctx, toScreen, cx, cy, VW, VH, F ? F.dark : 0);   // 29-FEST: Funkeln, Lichterketten, Kerzen, Sprechzeile
  if (window.BALLSAAL33 && BALLSAAL33.on) BALLSAAL33.draw(ctx, toScreen, cx, cy, VW, VH, F ? F.dark : 0);   /* 33-BALL: Lichterketten */
  if (window.REPARATUR) REPARATUR.draw(ctx, toScreen, cx, cy, VW, VH, F ? F.dark : 0, SIM.clockT);
  if (window.BUSLINIEN) BUSLINIEN.draw(ctx, toScreen, cx, cy, VW, VH, F ? F.dark : 0, SIM.clockT);   // 29-BUS: gelbes Schild (Wartende), Schirme, Linien-Schild   // REPARATUR R13: Schäden, Arbeiter, Schilder   // VIERTEL: festes Holzschild je Viertel
  const S = SIM.S, fid = SIM.followId, tk = SIM.clockT;
  for (const b of S.b) {
    const d = SIM.DB(b); if (d.land || d.flat) continue; const [sx, sy] = toScreen((b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16); const X = Math.round(sx - cx), Y = Math.round(sy - cy);
    if (X < -60 || Y < -60 || X > VW + 60 || Y > VH + 80) continue;
    // Schild über leeren Läden („Pächter gesucht“) und geschlossenen Gebäuden
    if ((b.betrieb === 'leer' || b.closed) && !b.hidden && ctx === cvs0ctx) ZSQ.push({ im: zsSign(!!b.closed), sx, sy: sy - 30 - d.h * 6 + 10 + 4, a: 1, lift: -Math.sin(tk * 2 + b.id) * 1.5 });
    else if ((window.WARN49 ? WARN49.auf(b, d) : b.ohneWeg || b.keinWeg) /* 49-FIRMA */ && !b.hidden && ctx === cvs0ctx) ZSQ.push({ w49: b, im: zsWarn(), sx, sy: sy - 30 - d.h * 6 + 8, a: 1, lift: -Math.sin(tk * 2.5 + b.id) * 2 });   /* 31-WARN */   // ZOOMSCHARF: Schild „Pächter gesucht“/geschlossen auf der Blasen-Leinwand (gleiches Bild wie vorher)
    if (sel === b) { ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1; ctx.beginPath(); const P = (x, y) => { const [a, c] = toScreen(x * 16, y * 16); return [Math.round(a - cx) + 0.5, Math.round(c - cy) + 0.5]; }; const p = [P(b.x, b.y), P(b.x + d.w, b.y), P(b.x + d.w, b.y + d.h), P(b.x, b.y + d.h)]; ctx.moveTo(...p[0]); for (const q of p.slice(1)) ctx.lineTo(...q); ctx.closePath(); ctx.stroke(); }
  }
  if (window.WARN49 && ctx === cvs0ctx) WARN49.pfeil(ZSQ, toScreen, tk);   // 49-FIRMA: Pfeil am Eingang, solange die Gebäudekarte offen ist
  // Markierung: verfolgte Person (Ring + Pfeil), Auswahl
  const mark = (e, col) => { const [sx, sy] = toScreen(e.x, e.y - 3, 0), X = Math.round(sx - cx), Y = Math.round(sy - cy); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(X + 0.5, Y + 0.5, 8, 4, 0, 0, Math.PI * 2); ctx.stroke(); const b = Math.round(Math.sin(tk * 5) * 1.5); ctx.fillStyle = col; ctx.fillRect(X - 2, Y - 29 + b, 5, 2); ctx.fillRect(X - 1, Y - 27 + b, 3, 1); ctx.fillRect(X, Y - 26 + b, 1, 1); };
  if (fid) { const p = SIM.personById(fid); if (p && p.st !== 'in' && p.st !== 'away') mark(p, '#7df0ff'); else if (p && p.st === 'in') { const b = SIM.bOf(p.loc); if (b) { const d = SIM.DB(b), [sx, sy] = toScreen((b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16); ctx.fillStyle = '#7df0ff'; const X = Math.round(sx - cx), Y = Math.round(sy - cy) - 34 - d.h * 6 + Math.round(Math.sin(tk * 5) * 1.5); ctx.fillRect(X - 2, Y, 5, 2); ctx.fillRect(X - 1, Y + 2, 3, 1); ctx.fillRect(X, Y + 3, 1, 1); } } }
  if (sel && sel.stats && sel.st !== 'in' && sel.id !== fid) mark(sel, '#ffd27a');
  // Bushaltestelle leuchtet sanft, wenn Zuzügler auf eine Entscheidung warten (kleine Zahl); gelb = Angenommene brauchen Wohnraum
  { const nO = G.arrivalsOpen, nW = G.arrivalsWaiting, bs = (nO || nW) && SIM.busStop();
    if (bs) { const [sx, sy] = toScreen(bs.x * 16 + 8, bs.y * 16 + 8), X = Math.round(sx - cx), Y = Math.round(sy - cy), pu = 0.5 + 0.5 * Math.sin(tk * 2.4), col = nO ? '125,240,255' : '255,210,122';
      if (X > -40 && Y > -40 && X < VW + 40 && Y < VH + 60) {
        ctx.lineWidth = 1; for (let k = 0; k < 2; k++) { const rr = 15 + k * 5 + pu * 4; ctx.strokeStyle = 'rgba(' + col + ',' + (0.55 - k * 0.25) * (0.5 + pu * 0.5) + ')'; ctx.beginPath(); ctx.moveTo(X, Y - rr / 2 + 0.5); ctx.lineTo(X + rr, Y + 0.5); ctx.lineTo(X, Y + rr / 2 + 0.5); ctx.lineTo(X - rr, Y + 0.5); ctx.closePath(); ctx.stroke(); }
        const s = String(nO || nW), w = s.length * 4 + 1, by = Y - 33 + Math.round(pu), x0 = X - (w >> 1); ctx.fillStyle = '#12202a'; ctx.fillRect(x0, by - 1, w, 9); ctx.fillRect(x0 - 1, by, w + 2, 7); ctx.fillStyle = 'rgb(' + col + ')'; ctx.fillRect(x0, by, w, 7); digits(x0 + 1 + s.length * 2, by + 1, s, '#12202a', 1);   // WAHL: kleines Zahlenschild direkt auf dem Haltestellen-Dach, saubere Ziffern ohne Schatten, runde Ecken
      } } }
  // Gefühlsblasen
  { const st2 = ghost && window.ui && ui.b2 && ui.b2.nah && ui.b2.nah.star; if (st2) { const [sx, sy] = toScreen((st2[0] + st2[2] / 2) * 16, (st2[1] + st2[3] / 2) * 16, 0), X = Math.round(sx - cx), Y = Math.round(sy - cy) - 22 - Math.round(Math.abs(Math.sin(tk * 3)) * 3);   // BAU2: Story-Stern am besten Platz (Nähe-Regel Laterne/Bahnsteig)
    const R = ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'];
    for (let y = -1; y <= R.length; y++) for (let x = -1; x <= 9; x++) { const on = R[y] && R[y][x] === '#', nb = !on && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([u, v]) => R[y + v] && R[y + v][x + u] === '#'); if (!on && !nb) continue; ctx.fillStyle = on ? (y < 4 && x < 5 ? '#fff3a8' : '#ffc93a') : '#4a2a08'; ctx.fillRect(X + x - 4, Y + y, 1, 1); }
    ctx.fillStyle = 'rgba(255,220,90,.55)'; ctx.fillRect(X - 1, Y + 11, 3, 1); ctx.fillRect(X, Y + 12, 1, 6); } }
  // MELD: höchstens 3 Blasen im Bild am Handy, 5 am PC; angeheftete Personen zuerst, dann starke (Wunsch-Blasen zählen mit)
  let bubN = 0; const bubCap = innerWidth <= 480 || innerHeight <= 430 ? 3 : 5, bubPP = window.NEWS && NEWS.pinList ? NEWS.pinList().map(p => p.id) : [], bubRk = b => (bubPP.includes(b.pid) ? 2 : 0) + (b.strong ? 1 : 0);
  if (!ghost && ctx === cvs0ctx) for (const b of SIM.bubbles.slice().sort((a, c) => bubRk(c) - bubRk(a))) {   // BAU2: beim Platzieren keine Gefühlsblasen – Gesichter bedeuten dann nur „Wirkung des neuen Gebäudes“   // ZOOMSCHARF: nur einmal sammeln (nicht für die Nah-Ebene), gezeichnet in zsDraw
    const [sx, sy] = toScreen(b.x, b.y - 3, b.z), k = b.t / b.life, im = bubbleImg(b.kind); if (!im) continue;
    if (sx - cx < -40 || sy - cy < -10 || sx - cx > VW + 40 || sy - cy > VH + 60) continue;
    if (++bubN > bubCap) break;   // MELD
    ZSQ.push({ im, sx, sy, a: k > 0.8 ? (1 - k) * 5 : Math.min(1, b.t * 6), lift: Math.min(1, b.t * 4) * 2 + k * 3 });
  }
  for (const p of SIM.parts) if (p.kind === 'num') { const [sx, sy] = toScreen(p.x, p.y - 3, p.z); digits(sx - cx, sy - cy, p.text, p.col); }
}

// NAH: was js/nahdetail.js vom Bild braucht (nur lesen). overlay(g) zeichnet die Anzeigen (Schilder, Markierungen, Blasen) noch einmal auf die Nah-Leinwand.
const gAtK = (X, Y, sx, sy, K) => { if (!(K > (NEU ? 1 : 2))) return gAt(X, Y, sx, sy); const tx = Math.floor(X / 16), ty = Math.floor(Y / 16); if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) { const z = FLB[ty * MW + tx]; if (z) { const g = z.k === 'sport' && window.SPART ? SPART.boden(X, Y, sx, sy, z) : FLART.boden(X, Y, sx, sy, z); if (g) return A.bodenKorn(g, sx, sy); } } return A.groundK(X, Y, sx, sy, terrF, K); };   /* 34-FEIN: 4-fach feiner Boden */
const P_FEIN = () => FOTOR ? !!NAPI.rec : NAH.alpha >= 1;
const NAPI = { staub: [] /* 74-REST */, ground: gAtK, figLicht, tiefGrund, /* 49-TIEFE */ W, H, OX, OY, MW, MH, LSC, ESC, cam, cvs, ALB, NRM, EMI, KIND, SPC, DEP, SKY, SUNB, SF, SF8: SF ? new Uint8Array(SF.buffer) : null, LD, WS, ALIN, TM, BAY, SNW, SNA, /* 28-WINTER */ get VW() { return VW; }, get VH() { return VH; }, get SCALE() { return SCALE; }, get zMin() { return zMin; }, get zMin1() { return zMin1; }, get vor() { return VOR.n ? VOR : null; }, /* 34-HD */ get ZMAX() { return ZMAX; }, get F() { return F; }, get fR() { return fR; }, get fG() { return fG; }, get fB() { return fB; }, get NOF() { return NOF; }, get fogD() { return fogD; }, get spg() { return SPG; }, get bakeV() { return bakeVer; }, get swb() { return SBf; }, get swz() { return SZ; }, /* 36-GRAFIK */ get fw() { return fw; }, get fh() { return fh; }, get bloom() { return bloomImg; }, get inst() { return inst; }, get busy() { return !!(ghost || tool); }, set rec(v) { NAHQ = v; }, overlay(g) { const c0 = ctx; ctx = g; try { overlays(Math.floor(cam.x), Math.floor(cam.y)); } finally { ctx = c0; } } };
// ---------- Hauptschleife ----------
// PRUEF26: Bildschleife läuft auch nach einem Fehler weiter
function frame(ts) { try { frameIn(ts); } catch (e) { if (!frame.w) { frame.w = 1; console.error('frame', e); } } requestAnimationFrame(frame); }
// 34-HANDY: Akku – Finger-Gerät, Spiel steht (Pause oder Fenster offen), nichts bewegt sich und nichts wird mehr gebaut: nur jedes 3. Bild zeichnen (Nebel und Feuer laufen ruhig weiter)
const COARSE = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches); let ruhK = '', ruhT = 0, ruhN = 0, ruhR = 0;
function ruhBild(ts) { if (!COARSE || !(paused || halt()) || OVR || cineOn || gest || ghost || tool || bakeQ.size || (window.FOTO && FOTO.on) || pan.vx || pan.vy || !window.NAH) { ruhK = ''; return false; }
  const k = cam.x + ',' + cam.y + ',' + zf + ',' + SCALE + ',' + VW + ',' + VH + ',' + (sel ? 1 : 0); if (k !== ruhK) { ruhK = k; ruhT = ts; } if (ts - ruhT < 1500 || NAH.voll) return false; NAH.ruh(); return ++ruhN % 3 !== 0; }
let simDebt = 0;   // 27B-LEISTUNG: Spielzeit, die noch nachgerechnet wird
function frameIn(ts) {
  BMRUN = true;   // BAUMOMENT: erst ab dem ersten Bild (nicht beim Laden)
  if (FOTOR) { lastT = ts; return; }   /* 34-HD: Foto wird gerechnet – Spiel und Bild stehen */
  const ts0 = performance.now();
  const real = Math.min(0.1, (ts - lastT) / 1000 || 0); lastT = ts;
  const S = SIM.S;
  liftTick(real);   // GEBIET
  if (window.STRASSENART && window.VERKEHR && VERKEHR.stand !== strStand) strNeu44(true);   /* 44-WEGE */   // WEG: Schilder/Ampeln/Brücken neu (Gelände- oder Stufen-Wechsel)
  if (!strWarm && window.STRASSENART && STRASSENART.vorwaermen) { strWarm = 1; VIEW.idle(() => STRASSENART.vorwaermen(2) > 0, 'strWarm'); }   // WEG G9: Auto-/Ampel-Bilder vorab (gegen Stocken beim ersten Auto)
  if (window.FOTO && FOTO.zeit != null) FOTO.mitZeit(() => litPoll(real)); /* 34-HD */ else litPoll(real); flPoll(real); wlPoll(real); /* 48-FEHLER */ spPoll(real);   // FLAECHE · SPORT
  if (cineOn && performance.now() - cineT > 6000 && !(window.REGIE && REGIE.busy)) cineOn = false;   // Sicherung: Regie-Kamera ohne Regie hängt fest → Eingaben wieder frei
  if (cineOn) SIM.cineTick(real);
  { const t0 = performance.now(); if (!paused && !halt()) { let dt = real * S.speed + simDebt; simDebt = 0; inSim = true; SIM.inFrame = true; try { while (dt > 0) { const d = Math.min(dt, 0.05); SIM.step(d); dt -= d; if (dt > 0 && performance.now() - t0 > 14) { simDebt = Math.min(dt, 0.6); break; } } } finally { inSim = false; SIM.inFrame = false; }   /* 27B-LEISTUNG: höchstens ~14 ms Simulation je Bild, der Rest kommt in den nächsten Bildern (vorher stapelten sich bei 3× nach einem schweren Schritt bis zu 6 Schritte in einem Bild) */ } else simDebt = 0; if (!paused && !uiHold) { /* TEMPO: SIM.inFrame */ G._tick(real); } PROF.sim = (PROF.sim || 0) * 0.95 + (performance.now() - t0) * 0.05; }
  if (pan.vx || pan.vy) { cam.x += pan.vx * real; cam.y += pan.vy * real; { const q = Math.pow(0.9, real * 60); pan.vx *= q; pan.vy *= q; } /* 61-KAMERA: gleich weit bei jeder Bildrate */ if (Math.abs(pan.vx) < 2) pan.vx = 0; if (Math.abs(pan.vy) < 2) pan.vy = 0; clampCam(); }
  const fp = cineOn || (window.FOTO && FOTO.on) /* 34-HD */ ? null : SIM.followPos(); if (fp && !gest) { const [sx, sy] = toScreen(fp[0], fp[1] - 3, 0), k = Math.min(1, real * 4); cam.x += (sx - VW / 2 - cam.x) * k; cam.y += (sy - VH / 2 - cam.y) * k; clampCam(); }
  dynStep(real);   // 31-PERF
  nah47Step(real);   /* 47-NAH+ */
  zoomSettle(real);
  if (snapT > 0) snapT -= real;
  { const t1 = performance.now(); if (!OVR || miStufe()) emitters(paused || halt() ? 0 : real * S.speed);   // weite Übersicht: keine Rauch-/Funken-Erzeugung
  const t2 = performance.now(); flushDirty(); VIEW.tFD = performance.now() - t2;   /* 31-PERF: Dauer Sim-/Spieler-Änderungen dieses Bildes (Prüfskripte) */ PROF.emit = (PROF.emit || 0) * 0.95 + (performance.now() - t1) * 0.05; }
  ZSQ.length = 0;   // ZOOMSCHARF
  if (OVR && BMB.size) bmFlush();   // 32-FERN: Bau-Momente, die beim Hinauszoomen noch liefen, abschließen (Haus wird im nächsten Bild gebacken)
  const tr = performance.now(); let tn = tr, bildR = real; const ruht = ruhBild(ts); if (ruht) ruhR += real; else { bildR = Math.min(0.1, real + ruhR); ruhR = 0; }
  const malen = () => { if (OVR) renderOverview(bildR); else render(bildR);
    tn = performance.now(); if (window.NAH) { if (!OVR) vorTief(true, Math.floor(cam.x), Math.floor(cam.y)); try { NAH.frame(OVR ? null : NAPI, bildR); } finally { vorTief(false); } } };
  if (!OVR && ovVor > 0 && --ovVor % 6 === 0 && ts0 > 9000 && !OV.ready && !(VIEW.bakeQ > 0)) { ovWork(2.5, OV); if (!OV.ready) ovVor += 6; }   /* 49-FERN: das weite Bild einmal in Ruhe vorbereiten */
  if (!OVR && MI.v && performance.now() - MI.tB > 15000) miFrei();   /* 49-FERN: länger nah – Speicher der mittleren Stufe frei */
  if (ruht) { /* Akku: letztes Bild bleibt stehen */ } else if (window.FOTO && FOTO.zeit != null) FOTO.mitZeit(malen); /* 34-HD: andere Tageszeit nur für dieses Bild, der Spielstand bleibt */ else malen();   // NAH: feine Detail-Ebene über dem Bild (js/nahdetail.js)
  if (!ruht) bildMerk(); versatz(); fadeStep();   /* 49-FERN */
  const tz = performance.now(); if (!ruht) try { zsDraw(); } catch (er) { /* ZOOMSCHARF: Blasen fehlen dann kurz */ }
  if (window.__FRREC) Object.assign(PRAW, { _pre: tr - ts0, _ren: tn - tr, _nah: tz - tn, _zs: performance.now() - tz });   // 31-PERF
  { const t1 = performance.now(); uiT += real; if (uiT > 0.25) { uiT = 0; ui.update(); } if (ghost && ui.lagePos) ui.lagePos(); PROF.ui = (PROF.ui || 0) * 0.95 + (performance.now() - t1) * 0.05; }
  const tq = performance.now(); flushQueue(ts0);   // TEMPO: Nachbacken mit dem Rest der Bildzeit
  const ti = performance.now(); runIdle(ts0);   // TEMPO: Häppchen anderer Module (VIEW.idle)
  { const te = performance.now(); PROF.frame = (PROF.frame || 0) * 0.95 + (te - ts0) * 0.05; if (window.__FRREC) { const R = window.__FRREC; if (R.length < 4000) { const o = { t: te - ts0, bake: ti - tq, idle: te - ti, fd: VIEW.tFD || 0, ui: tq - tz - PRAW._zs }; for (const k in PRAW) o[k] = PRAW[k]; for (const k in o) o[k] = +o[k].toFixed(1); R.push(o); } } }   // 31-PERF: Rohwerte je Bild nur für Prüfskripte (t gesamt, bake, idle, fd, ui, Abschnitte aus PRAW)
  fpsA += real; fpsN++; if (fpsA > 1) { fps = Math.round(fpsN / fpsA); fpsA = 0; fpsN = 0; }
}

// ---------- Eingabe ----------
const pan = { vx: 0, vy: 0 }; const ptrs = new Map(); let gest = null;
const toBuf = (cxp, cyp) => [cxp / SCALE + cam.x, cyp / SCALE + cam.y];
function tileAt(cxp, cyp) { const [bx, by] = toBuf(cxp, cyp), [X, Y] = screenToGround(bx, by); return [Math.floor(X / 16), Math.floor(Y / 16), X, Y]; }
function ghostAt(cxp, cyp) { const d = SIM.PD(ghost.t), [X, Y] = tileAt(cxp, cyp).slice(2); return SIM.clampGhost(ghost.t, Math.floor(X / 16 - d.w / 2 + 0.5), Math.floor(Y / 16 - d.h / 2 + 0.5)); }
function moveGhost(cxp, cyp) { const [gx, gy] = ghostAt(cxp, cyp); if (gx !== ghost.x || gy !== ghost.y) { ghost.x = gx; ghost.y = gy; snapT = 0.14; SIM.sfx('snap'); ui.placing && ui.placing(); } }
function onGhost(cxp, cyp) { const d = SIM.PD(ghost.t), [tx, ty] = tileAt(cxp, cyp); return tx >= ghost.x - 1 && tx <= ghost.x + d.w && ty >= ghost.y - 1 && ty <= ghost.y + d.h; }
let lastPaint = null;
function paintTo(tx, ty) {
  if (!tool) return; const from = lastPaint || [tx, ty]; let [x, y] = from; let n = 0;
  const step1 = () => { if (SIM.canPaint(tool, x, y)) { if (G.S.gold < G.BDEF[tool].cost) { if (!paintTo.warned) { paintTo.warned = 1; ui.toast(t('notEnough')); } } else SIM.paint(tool, x, y, true); } };
  step1();
  while ((x !== tx || y !== ty) && n++ < 60) { if (x !== tx && (Math.abs(tx - x) >= Math.abs(ty - y))) x += Math.sign(tx - x); else y += Math.sign(ty - y); step1(); }
  lastPaint = [tx, ty]; paintHover = [tx, ty];
}
cvs.addEventListener('pointerdown', e => {
  if (cineOn) return;
  SIM.audio();
  if (e.isPrimary && ptrs.size) { ptrs.clear(); gest = null; }   // erster Finger einer neuen Berührung: liegengebliebene Finger (verlorenes pointerup) vergessen – sonst wird Zoomen/Verschieben blockiert
  try { cvs.setPointerCapture(e.pointerId); } catch (er) { /* egal */ }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
  pan.vx = pan.vy = 0;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gest = { mode: 'pan2', d: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; paintHover = null; lastPaint = null; return; }
  if (ptrs.size > 2) return;
  const right = e.button === 1 || e.button === 2;
  if (!right && tool) { gest = { mode: 'paint' }; lastPaint = null; paintTo.warned = 0; const [tx, ty] = tileAt(e.clientX, e.clientY); paintTo(tx, ty); return; }
  if (!right && ghost && onGhost(e.clientX, e.clientY)) { gest = { mode: 'ghost' }; return; }
  gest = { mode: 'pan', drag: false };
  { const g0 = gest, cx0 = e.clientX, cy0 = e.clientY; if (window.TIPP && !ghost && !tool && !right) setTimeout(() => { if (gest !== g0 || g0.drag || ptrs.size !== 1) return; if (window.VIERTEL && VIERTEL.hold && VIERTEL.hold(cx0, cy0)) { gest = { mode: 'viertel' }; return; } /* VIERTEL: Schild halten */ if (TIPP.hold(hitsAt(cx0, cy0))) gest = { mode: 'ghost', hold: 1 }; }, 420); }   // TIPP: Halten (ohne Bewegung > 8 px) = Verschieben
});
cvs.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId); if (!p || !gest) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (gest.mode === 'pan2') { const [a, b] = [...ptrs.values()]; if (!b) return; const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)); if (SIM.followId) { const cx = innerWidth / 2, cy = innerHeight / 2; gest.mx = mx; gest.my = my; if (Math.abs(d / gest.d - 1) > 0.004) { zoomBy(d / gest.d, cx, cy, true); gest.d = d; } zAx = cx; zAy = cy; return; }   /* 28-FOLGEN: Pinch beendet das Verfolgen nicht, zoomt um die Person in der Bildmitte */ cam.x -= (mx - gest.mx) / SCALE; cam.y -= (my - gest.my) / SCALE; gest.mx = mx; gest.my = my; if (Math.abs(d / gest.d - 1) > 0.004) { zoomBy(d / gest.d, mx, my, true); gest.d = d; } zAx = mx; zAy = my; clampCam(); return; }
  if (gest.mode === 'paint') { const [tx, ty] = tileAt(e.clientX, e.clientY); paintTo(tx, ty); return; }
  if (gest.mode === 'viertel') { VIERTEL.drag(e.clientX, e.clientY, tileAt(e.clientX, e.clientY)); return; }   // VIERTEL: Schild ziehen
  if (gest.mode === 'ghost') { moveGhost(e.clientX, e.clientY); return; }
  if (!gest.drag && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) gest.drag = true;
  if (gest.drag) { /* 28-FOLGEN: Ziehen beendet das Verfolgen nicht – nach dem Loslassen gleitet die Kamera zurück */ cam.x -= dx / SCALE; cam.y -= dy / SCALE; clampCam(); const now = performance.now(), dtt = Math.max(1, now - p.t) / 1000; pan.vx = -dx / SCALE / dtt * 0.5; pan.vy = -dy / SCALE / dtt * 0.5; p.t = now; }
});
/* 47-NAH+: Doppeltipp auf eine Person → Kamera gleitet ganz nah heran (4-fach feine Zeichnung) und bleibt bei ihr; noch einmal Doppeltipp → zurück zum Zoom davor.
   Der erste Tipp öffnet wie immer sofort die Akte (keine Wartezeit); kommt der zweite, geht sie wieder zu. */
let dt47 = null, nah47 = null, schluck47 = 0;
const NAHZ = () => Math.min(ZMAX, Math.max(8, Math.min(12, Math.min(innerWidth, innerHeight) / 40)));
function merk47(e) { dt47 = null; if (OVR || ghost || tool || (e.pointerType === 'mouse' && e.button)) return; const h = hitsAt(e.clientX, e.clientY).find(q => q.k === 'p'); if (h && h.ref.kind !== 'ghost' && !h.ref.queue && h.ref.id) dt47 = { id: h.ref.id, x: e.clientX, y: e.clientY, t: performance.now(), f: SIM.followId }; }
function nahPlus(id) { const p = SIM.personById(id); if (!p || p.st === 'in' || p.st === 'away') return false; const z = NAHZ(), zu = nah47 && nah47.z1 === z ? zf > z * 0.8 : zf > z * 0.9; nah47 = zu ? { z1: (nah47 && nah47.zurueck) || start47(zsBase), t: 0, z0: zf } : { z1: z, t: 0, z0: zf, zurueck: zf }; G.follow(zu ? 0 : id); return true; }
function nah47Step(real) { const n = nah47; if (!n || n.t >= 1) return; if (gest || cineOn) { n.t = 1; return; } n.t = Math.min(1, n.t + real / 0.7); const q = n.t * n.t * (3 - 2 * n.t); zAx = innerWidth / 2; zAy = innerHeight / 2; zf = n.z0 * Math.pow(n.z1 / n.z0, q); applyZoom(zAx, zAy); zSettleT = 0.1; }
document.addEventListener('pointerdown', e => { const d = dt47; if (!d || !e.isPrimary) return; dt47 = null; if (performance.now() - d.t > 340 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 30 || cineOn || (window.REGIE && REGIE.busy)) return; if (!nahPlus(d.id)) return;
  e.stopPropagation(); e.preventDefault(); schluck47 = performance.now() + 500; sel = null; try { if (window.TIPP && TIPP.close) TIPP.close(); ui.close && ui.close(); } catch (er) { /* egal */ } }, true);
for (const ev of ['pointerup', 'click', 'touchend', 'dblclick']) document.addEventListener(ev, e => { if (schluck47 && performance.now() < schluck47) { e.stopPropagation(); if (e.cancelable) e.preventDefault(); if (ev === 'click') schluck47 = 0; } }, { capture: true, passive: false });
function endPtr(e, cancel) {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (!p || !gest) return;
  const g = gest; if (ptrs.size === 0) gest = null; else { if (g.mode === 'pan2') gest = { mode: 'none' }; return; }
  if (g.mode === 'viertel') { VIERTEL.drop(e.clientX, e.clientY, !!cancel); return; }   // VIERTEL: Schild absetzen bzw. Schild-Menü
  if (cancel) return;
  if (g.mode === 'paint') { lastPaint = null; setTimeout(() => { if (!gest) paintHover = null; }, 350); ui.update(); return; }
  if (g.mode === 'ghost') { if (g.hold && window.TIPP) TIPP.drop(); return; }   // TIPP: loslassen = absetzen
  if (g.mode === 'pan') { if (performance.now() - p.t > 80 || SIM.followId) pan.vx = pan.vy = 0;   /* 28-FOLGEN: kein Nachschwung gegen das Zurückgleiten */ if (!g.drag && !(performance.now() - e.timeStamp > 400)) { merk47(e); tap(e.clientX, e.clientY); } }   // 28-HAENGER: aufgestaute Tipps nach einer Blockade verwerfen
}
cvs.addEventListener('pointerup', e => endPtr(e));
cvs.addEventListener('pointercancel', e => endPtr(e, true));
cvs.addEventListener('lostpointercapture', e => { if (ptrs.has(e.pointerId)) endPtr(e, true); });
cvs.addEventListener('contextmenu', e => e.preventDefault());
cvs.addEventListener('wheel', e => { e.preventDefault(); const dy = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY; const fo = !!SIM.followId, ax = fo ? innerWidth / 2 : e.clientX, ay = fo ? innerHeight / 2 : e.clientY; zAx = ax; zAy = ay; zoomBy(Math.exp(-clamp(dy, -240, 240) * (e.ctrlKey ? 0.012 : 0.0016)), ax, ay, true);   /* 28-FOLGEN: Mausrad beendet das Verfolgen nicht, zoomt um die Bildmitte (Person) */ zSettleT = 0.3; }, { passive: false });
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });   // Browser-Zoom der Seite verhindern (Safari)
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
cvs.style.touchAction = 'none';
// TIPP (Agent Wirtschaft/UI, Logik in ui.js): alle Treffer unter dem Finger – Personen, Gebäude, Natur – für Auswahl-Fensterchen und Halten-zum-Verschieben
function hitsAt(cxp, cyp) { const [bx, by] = toBuf(cxp, cyp), S = SIM.S, out = [], hb = [], seen = new Set(), pw = Math.max(9, 22 / SCALE), pd = Math.max(14, 30 / SCALE);
  const cand = S.people.filter(p => p.st !== 'in' && p.st !== 'away'); for (const q of S.queue) for (const m of q.members) if (!m.hid) cand.push(m); if (SIM.wilma) cand.push(SIM.wilma);
  const bigId = S.flags && S.flags.showP, tw = Math.max(12, 24 / SCALE), th = Math.max(18, 26 / SCALE);
  for (const e of cand) { const [sx, sy] = toScreen(e.x, e.y - 3, 0), dx = bx - sx, dy = by - (sy - 10), hit = e.id === bigId ? Math.abs(dx) < tw && Math.abs(dy) < th : Math.abs(dx) < pw && dy < pd && dy > -Math.max(30, pd); if (hit) out.push({ k: 'p', ref: e, z: -(dx * dx + dy * dy) }); }
  if (!out.length) for (const bu of SIM.bubbles) { const p = bu.pid && SIM.personById(bu.pid); if (!p || p.st === 'in' || p.st === 'away') continue; const im = bubbleImg(bu.kind); if (!im) continue; const [sx, sy] = toScreen(bu.x, bu.y - 3, bu.z), m = Math.max(2, 6 / SCALE), zb = zsBox(sx, sy, im, 5); if (Math.abs(bx - sx) < zb[2] / 2 + m && by > zb[1] - zb[3] - m && by < sy + m) { out.push({ k: 'p', ref: p, z: 0 }); break; } }   // ZOOMSCHARF: Tipp-Fläche = sichtbare Blase   // Sprechblase zählt als Person
  const ix = Math.floor(bx), iy = Math.floor(by);
  for (const s of inst) { const r = s.ref; if (!r || r.bs || r.moving) continue; const isO = !s.isB && r.kind && r.n != null; if (!s.isB && !isO) continue; const sp = s.spr, x = ix - s.bx, y = iy - s.by; if (x < 0 || y < 0 || x >= sp.w || y >= sp.h) continue; const d = sp.dep[y * sp.w + x]; if (!(d > -1e8) || seen.has(r)) continue; seen.add(r); hb.push({ k: s.isB ? 'b' : 'o', ref: r, z: d + s.base }); }
  const [tx, ty] = tileAt(cxp, cyp); if (tx >= 0 && ty >= 0 && tx < MW && ty < MH) { const id = SIM.occ[ty * MW + tx], b = id > 0 && SIM.bOf(id); if (b && !seen.has(b) && !(G.BDEF[b.t].flat && !(tx === b.x && ty === b.y))) hb.push({ k: 'b', ref: b, z: -1e9 }); if (!hb.length && SIM.isRoad(tx, ty) && SIM.unlocked(tx, ty)) hb.push({ k: 'r', x: tx, y: ty, z: -2e9 }); }
  if (window.AUTOKARTE) AUTOKARTE.hits(cxp, cyp, out);   // AUTOKARTE: Autos/Lieferwagen/Bus unter dem Finger (nur beim Tipp)
  out.sort((a, b) => b.z - a.z); hb.sort((a, b) => b.z - a.z); return out.slice(0, hb.length ? 4 : 5).concat(hb).slice(0, 5); }   // WAHL: Gebäude bleibt in der Liste, auch wenn viele Leute davor stehen
function openHit(h, pick) { const ST = window.STORY, e = h.ref; if (h.k === 'p') { if (e.kind === 'ghost') return ST && ST.tapWilma(); if (e.queue && !pick) return ui.arrivals ? ui.arrivals() : null; sel = e; if (ST) return ST.openFile(e); return ui.file && ui.file(G.person(e)); } if (h.k === 'b') { sel = e; if (ST && ST.tapBuilding(e)) { sel = null; return; }   /* 47: Geschichte statt Fenster → Rahmen weg */ return ui.binfo(e); } }
function tap(cxp, cyp) {
  { const el = document.elementFromPoint(cxp, cyp); if (el && el !== cvs) return; }   // VIERTEL: liegt am Tipp-Punkt Leiste/Knopf/Fenster, geht der Tipp nie an die Welt
  if (window.VIERTEL && VIERTEL.tap && !ghost && VIERTEL.tap(cxp, cyp, tileAt(cxp, cyp))) return;   // VIERTEL: Schild setzen (Verschiebe-Modus) / Hinweis
  if (ghost) { moveGhost(cxp, cyp); return; }
  if (SIM.followId) { const fid = SIM.followId; let selbst = false; try { selbst = hitsAt(cxp, cyp).some(h => h.k === 'p' && h.ref && h.ref.id === fid); } catch (e) { /* egal */ } if (!selbst) G.follow(0); }   // 28-FOLGEN: nur ein Tipp (ins Leere oder auf etwas anderes) beendet das Verfolgen
  { const oh = window.GEBIET && ovHit(cxp, cyp); if (oh) { sel = null; ui.close && ui.close(); return GEBIET.offer(oh); } }   // GEBIET: Schild in der Übersicht → Kaufkarte
  const [bx, by] = toBuf(cxp, cyp), S = SIM.S, ST = window.STORY;
  if (window.FUND) { const [X, Y] = screenToGround(bx, by + 8); if (FUND.tapAt(X, Y)) return; }   // Glühwürmchen-Schwarm
  if (!OVR) for (const q of ZSQ) if (q.w49 && S.b.includes(q.w49)) { const zb = zsBox(q.sx, q.sy, q.im, q.lift), m = Math.max(zb[2] / 2, 22 / SCALE); if (Math.abs(bx - q.sx) < m && by > zb[1] - zb[3] - 6 / SCALE && by < zb[1] + 6 / SCALE) { sel = q.w49; if (ST && ST.tapBuilding(sel)) return; return ui.binfo(q.w49); } }   /* 49-FIRMA: Tipp aufs Dreieck öffnet die Gebäudekarte */
  if (window.BUSLINIEN && BUSLINIEN.tapBuf(bx, by)) return;   // 29-BUS: gelbes Schild → Fahrplan
  if (window.K3GAST) { const [X, Y] = screenToGround(bx, by + 8); if (K3GAST.tapAt(X, Y)) return; }   // K3-P5: wartende Figur antippen → Szene
  { const [hx, hy] = tileAt(cxp, cyp); if (window.K3WELT && K3WELT.at && hx >= 0 && hy >= 0 && hx < MW && hy < MH && K3WELT.at(hx, hy) === 'k3_hotel') { sel = null; ui.close && ui.close(); return K3WELT.tap('hotel'); } }   // HOTFIX-HOTEL: Tipp auf die Fläche der Hotel-Ruine hat Vorrang (Gebäude daneben/dahinter fangen ihn nicht ab)
  if (OVR && window.BAUANTRAG && BAUANTRAG.weltAn && BAUANTRAG.tapOv) { const [X, Y] = screenToGround(...toBuf(cxp, cyp)); if (BAUANTRAG.tapOv(X, Y, SCALE)) return; }   // 31-WUNSCH2: Absteckung/Schild in der Umschau antippbar (bauantrag.js)
  if (window.TIPP && TIPP.tap(hitsAt(cxp, cyp), cxp, cyp, openHit)) return;   // TIPP: mehrere Treffer → Auswahl-Fensterchen, Natur → Baum-Fenster
  let best = null, bd = 1e9;
  const cand = S.people.filter(p => p.st !== 'in' && p.st !== 'away'); for (const q of S.queue) for (const m of q.members) if (!m.hid) cand.push(m); if (SIM.wilma) cand.push(SIM.wilma);
  const bigId = G.S.flags && G.S.flags.showP, tw = Math.max(12, 24 / SCALE), th = Math.max(18, 26 / SCALE);   // gesuchter Zuzügler: Tipp-Fläche mind. 48×52 Bildschirmpunkte
  // Personen haben Vorrang vor Gebäuden: Tipp-Fläche mind. ~44 Bildschirmpunkte breit, nach oben bis über den Kopf (Sprechblase) – Gebäude dahinter werden nicht mehr versehentlich getroffen
  const pw = Math.max(9, 22 / SCALE), pd = Math.max(14, 30 / SCALE);
  for (const e of cand) { const [sx, sy] = toScreen(e.x, e.y - 3, 0); const dx = bx - sx, dy = by - (sy - 10), big = e.id === bigId;
    const hit = big ? (Math.abs(dx) < tw && Math.abs(dy) < th) : (Math.abs(dx) < pw && dy < pd && dy > -Math.max(30, pd)); if (hit) { const d = dx * dx + (dy < 0 ? dy * 0.5 : dy) ** 2; if (d < bd) { bd = d; best = e; } } }
  // Sprechblasen zählen als Tipp auf ihre Person
  if (!best) for (const b of SIM.bubbles) { const p = b.pid && SIM.personById(b.pid); if (!p || p.st === 'in' || p.st === 'away') continue; const im = bubbleImg(b.kind); if (!im) continue;
    const [sx, sy] = toScreen(b.x, b.y - 3, b.z), m = Math.max(2, 6 / SCALE), zb = zsBox(sx, sy, im, 5); if (Math.abs(bx - sx) < zb[2] / 2 + m && by > zb[1] - zb[3] - m && by < sy + m) { best = p; break; } }   // ZOOMSCHARF
  if (best) {
    if (best.kind === 'ghost') return ST && ST.tapWilma();
    if (best.queue) return ui.arrivals ? ui.arrivals() : null;
    sel = best; if (ST) return ST.openFile(best); return ui.file && ui.file(G.person(best));
  }
  if (window.BAUANTRAG && BAUANTRAG.weltAn /* 28-BAUPLATZ */) { const [X, Y] = screenToGround(bx, by + 8); if (BAUANTRAG.tapAt(X, Y)) return; }   // BAUANTRAG: Absteckung antippen → Brief
  { const sg = window.GEBIET && signAt(bx, by); if (sg && !GEBIET.has(sg.id)) { sel = null; ui.close && ui.close(); return GEBIET.offer(sg.id); } }   // GEBIET: Schild
  let bb = null, bD = -1e9, bbB = null, bBD = -1e9;   /* TEST27 */ const ix = Math.floor(bx), iy = Math.floor(by); const BSf = window.BESONDER ? BESONDER.found() : [];   // BESONDER (Schleife darunter: Besonderheiten antippbar)
  for (const s of inst) { if (!s.isB && !(s.ref && s.ref.bs && !s.ref.fill && BSf.includes(s.ref.bs))) continue; const sp = s.spr, x = ix - s.bx, y = iy - s.by; if (x < 0 || y < 0 || x >= sp.w || y >= sp.h) continue; const d = sp.dep[y * sp.w + x]; if (d > -1e8 && d + s.base > bD) { bD = d + s.base; bb = s.ref; } if (s.isB && d > -1e8 && d + s.base > bBD) { bBD = d + s.base; bbB = s.ref; } }
  if (bb && bbB && bb.bs && /^k3_/.test(bb.bs)) bb = bbB;   // TEST27: ein Kapitel-3-Ort fängt nie den Tipp auf ein Gebäude darunter ab
  const [tx, ty] = tileAt(cxp, cyp);
  { const bsId = bb && bb.bs ? bb.bs : (!bb && window.BESONDER && tx >= 0 && ty >= 0 && tx < MW && ty < MH ? BESONDER.at(tx, ty) : null); if (bsId) { sel = null; ui.close && ui.close(); return BESONDER.tap(bsId); } }   // BESONDER: Besonderheit antippen
  if (!bb && tx >= 0 && ty >= 0 && tx < MW && ty < MH) { const id = SIM.occ[ty * MW + tx]; if (id > 0) bb = SIM.bOf(id); }
  if (bb && G.BDEF[bb.t].flat && !(tx >= bb.x && ty >= bb.y && tx < bb.x + 1 && ty < bb.y + 1)) bb = null;
  if (bb) { sel = bb; if (ST && ST.tapBuilding(bb)) { sel = null; return; }   /* 47: Geschichte statt Fenster → Rahmen weg */ return ui.binfo(bb); }
  { const ga = window.GEBIET && signAt(bx, by) || (window.GEBIET && tx >= 0 && ty >= 0 && tx < MW && ty < MH && !SIM.unlocked(tx, ty) ? GEBIET.areaAt(tx, ty) : null); if (ga && !GEBIET.has(ga.id)) { sel = null; ui.close && ui.close(); return GEBIET.offer(ga.id); } }   // GEBIET: Nebel-Gebiet → Kaufkarte
  if (tx >= 0 && ty >= 0 && tx < MW && ty < MH && !SIM.unlocked(tx, ty)) { if (tx >= 44 || ty >= 30 || tx === 0 || ty === 0) { sel = null; return ui.close && ui.close(); } sel = null; return ui.expand(); }
  if (window.FLAECHE && tx >= 0 && ty >= 0 && tx < MW && ty < MH && FLAECHE.at(tx, ty) && ui.flInfo) { sel = null; wkFl = FLAECHE.at(tx, ty); return ui.flInfo(wkFl); }   /* WIRKUNG: Fläche merken */   // FLAECHE: Fläche antippen → Flächen-Fenster
  if (tx >= 0 && ty >= 0 && tx < MW && ty < MH && SIM.ter(tx, ty) === SIM.TER.WATER && window.TIPP && TIPP.wasser) { sel = null; ui.close(); if (TIPP.wasser(tx, ty, cxp, cyp)) return; }   // 29-WASSER: Wasser antippen → Karte Bach/Teich
  sel = null; ui.close();
}

// ---------- Vorschaubilder ----------
// 29-WASSER: Vorschaubild „Wasser zuschütten“: Wasser-Raute, hinten schon Wiese, vorne ein Erdhaufen mit Schaufel
function fillThumb(w, h) {
  const tile = tt => litCanvas(w, h, (x, y) => { const sx = x - 32, sy = y - 1; if (Math.abs(sx) / 32 + Math.abs(sy - 16) / 16 > 1) return null; const X = 24 + sy + sx / 2, Y = 24 + sy - sx / 2; const g = A.ground(X, Y, x, y, () => tt); return [g.c.slice(), [0, 0, 1], [0, 0, 0], g.sp]; });
  const c = tile(2), g = c.getContext('2d'), gr = tile(0);
  g.save(); g.beginPath(); g.moveTo(0, 17); g.lineTo(32, 1); g.lineTo(64, 17); g.lineTo(40, 21); g.lineTo(24, 13); g.closePath(); g.clip(); g.drawImage(gr, 0, 0); g.restore();   // hintere Hälfte schon Wiese
  const P = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  // Erdhaufen als Kuppel (links Licht, rechts Schatten), Krümel drumherum
  const cx = 30, base = 24, rw = 15, rh = 13;
  for (let x = -rw; x <= rw; x++) { const u = x / rw, top = Math.round(base - rh * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.15 * Math.abs(u)));
    for (let y = top; y <= base + Math.round(2 * Math.sqrt(Math.max(0, 1 - u * u))); y++) { const v = (y - top) / Math.max(1, base - top + 2), l = 0.95 - u * 0.45 - v * 0.55 + (y === top ? 0.2 : 0);
      P(cx + x, y, l > 0.9 ? '#c39a64' : l > 0.65 ? '#a5784a' : l > 0.4 ? '#865a34' : l > 0.15 ? '#684426' : '#4c301a'); } }
  for (const [x, y] of [[cx - 6, base - 9], [cx - 2, base - 6], [cx + 3, base - 10], [cx - 9, base - 4]]) P(x, y, '#d8b07a');   // helle Erdkrumen
  for (const [x, y] of [[13, 25], [12, 23], [47, 24], [49, 22], [20, 27], [42, 27]]) { P(x, y, '#6a4628'); P(x + 1, y, '#8a6038'); }
  // Schaufel steckt schräg im Haufen: Stiel, Griff, Blatt
  for (let k = 0; k < 13; k++) { P(44 - (k >> 2), 2 + k, '#8a5a30'); P(45 - (k >> 2), 2 + k, '#5e3c1e'); }
  g.fillStyle = '#3e2814'; g.fillRect(42, 1, 6, 2); g.fillStyle = '#6e4a28'; g.fillRect(43, 1, 4, 1);
  g.fillStyle = '#7d8791'; g.fillRect(39, 14, 5, 6); g.fillStyle = '#d2d9e0'; g.fillRect(39, 14, 1, 6); g.fillStyle = '#a9b2bb'; g.fillRect(40, 14, 2, 6); g.fillStyle = '#5a626b'; g.fillRect(43, 15, 1, 5); g.fillRect(40, 20, 3, 1);
  return c; }
const thumbs = {};
function litCanvas(w, h, get) {
  const c = A.cv(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data;
  const amb = AMBD.map(v => v * 1.05), sun = NOON.map(v => v * 1.75);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const p = get(i, y); if (!p) continue; const [al, n, e, sp, a] = p;
    const nl = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]), sk = 0.55 + 0.45 * n[2], hl = sp * Math.pow(nl, 10) * 0.4;
    const o = (y * w + i) * 4; for (let c2 = 0; c2 < 3; c2++) { const v = (al[c2] * (amb[c2] * sk + sun[c2] * nl) + e[c2] * 0.5 + hl) * 1.25; d[o + c2] = 255 * Math.pow(1 - Math.exp(-v), 1 / 2.2); } d[o + 3] = a === undefined ? 255 : a * 255;
  }
  x.putImageData(im, 0, 0); return c;
}
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  if (id === 'tier_kuh' || id === 'tier_schaf') { try { return thumbs[id] = tierThumb(id === 'tier_kuh' ? 'fl_kuh' : 'fl_schaf'); } catch (e) { return null; } }   /* 32-HOF: Bild-Knöpfe Tierwahl */
  if (id === 'deko_ab' && window.FWEG) return thumbs[id] = FWEG.thumb(thumb);   /* 42-FLAECHE */
  const d = G.BDEF[id];
  try { const A2 = window.ART2; if (A2 && A2.thumb) { if (d && d.paint && d.terr > 2) return thumbs[id] = A2.thumb(id === 'road_cross' ? 'crossing' : id, 0, 0); if (d && !d.paint && A2.has(ARTID(id))) return thumbs[id] = A2.thumb(ARTID(id), 0, 0); } } catch (e) { /* alter Weg unten */ }
  if (d && (d.fl || d.flAb) && window.FLART && !(d.fl === 'park' && !d.paintObj)) return thumbs[id] = flThumb(id, d);   // FLAECHE: Vorschaubild Boden + typisches Teil
  if (d && d.paint) {
    const tt = d.terr, w = 64, h = 34, terr = () => tt;
    const c = litCanvas(w, h, (x, y) => { const sx = x - 32, sy = y - 1; if (Math.abs(sx) / 32 + Math.abs(sy - 16) / 16 > 1) return null; const X = 24 + sy + sx / 2, Y = 24 + sy - sx / 2; const g = A.ground(X, Y, x, y, terr); return [g.c.slice(), [0, 0, 1], [0, 0, 0], g.sp]; });
    if (id === 'water_fill') return thumbs[id] = fillThumb(w, h);   // 29-WASSER
    if (id === 'road_remove') { const x = c.getContext('2d'); x.strokeStyle = '#ff5a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(22, 9); x.lineTo(42, 25); x.moveTo(42, 9); x.lineTo(22, 25); x.stroke(); }
    return thumbs[id] = c;
  }
  const sp = modelOf(id, 0);
  return thumbs[id] = litCanvas(sp.w, sp.h, (x, y) => { const k = y * sp.w + x; if (sp.dep[k] < -1e8) return null; const k3 = k * 3; return [[sp.alb[k3], sp.alb[k3 + 1], sp.alb[k3 + 2]], [sp.nrm[k3], sp.nrm[k3 + 1], sp.nrm[k3 + 2]], [sp.emi[k3], sp.emi[k3 + 1], sp.emi[k3 + 2]], sp.sp[k]]; });
}

// FLAECHE: Vorschaubild einer Fläche: Rauten-Kachel mit Flächen-Boden + ein typisches Teil darauf
const FLTH = { sport: ['rasen', 'sp_tor', 2], eis: ['rasen', 'sp_tonne', 1], /* SPORT */ feld: ['acker', 'fl_vogelscheuche', 0], weide: ['weide', 'fl_kuh', 1], forst: ['waldboden', 'fl_laubbaum', 2], markt: ['pflaster', 'fl_marktstand', 0], park: ['rasen', 'fl_baum', 1] };
// 32-HOF: kleine Herde auf einem Stück Weide (2×2 Felder) für die Bild-Knöpfe der Tierwahl – drei Tiere in verschiedenen Farben, eins mit Jungtier
function tierThumb(mid) { const w = 64, h = 34, R = FLART, sp0 = [], P = mid === 'fl_kuh' ? [[0, 1, 64 | 0, 3], [1, 0, 64 | 1, 1], [1, 1, 64 | 16 | 2, 0]] : [[0, 1, 64 | 0, 3], [1, 0, 64 | 3, 1], [1, 1, 64 | 16 | 0, 0]];
  const g = litCanvas(w, h, (x, y) => { const sx = x - 32, sy = y - 1; if (Math.abs(sx) / 32 + Math.abs(sy - 16) / 16 > 1) return null; const X = 24 + sy + sx / 2, Y = 24 + sy - sx / 2, z = { x: Math.floor(X / 16), y: Math.floor(Y / 16), k: 'weide', v: 1, dir: 0, rand: 0, mask: 15, jz: 1 };
    const q = R.boden(X, Y, x, y, z) || A.ground(X, Y, x, y, () => 0); return [q.c.slice(), [0, 0, 1], [0, 0, 0], q.sp || 0]; });
  for (const [i, j, v, r] of P) { const sp = A.model(mid, v, r); if (!sp) continue; sp0.push([sp, 32 + (i - j) * 16, 1 + (i + j) * 8]); }
  let top = 0; for (const [sp, , y0] of sp0) top = Math.max(top, sp.ay - y0 + 1);
  const c = A.cv(w, h + top), x = c.getContext('2d'); x.drawImage(g, 0, top);
  for (const [sp, x0, y0] of sp0.sort((a, b) => a[2] - b[2])) { const s = litCanvas(sp.w, sp.h, (px, py) => { const k = py * sp.w + px; if (sp.dep[k] < -1e8) return null; const k3 = k * 3; return [[sp.alb[k3], sp.alb[k3 + 1], sp.alb[k3 + 2]], [sp.nrm[k3], sp.nrm[k3 + 1], sp.nrm[k3 + 2]], [sp.emi[k3], sp.emi[k3 + 1], sp.emi[k3 + 2]], sp.sp[k]]; });
    x.drawImage(s, Math.round(x0 - sp.ax), Math.round(top + y0 - sp.ay)); }
  return c; }
function flThumb(id, d) {
  const th = FLTH[d.fl] || ['rasen', null, 0], w = 64, h = 34, R = FLART;
  const g = litCanvas(w, h, (x, y) => { const sx = x - 32, sy = y - 1; if (Math.abs(sx) / 32 + Math.abs(sy - 16) / 16 > 1) return null; const X = 24 + sy + sx / 2, Y = 24 + sy - sx / 2, z = { x: Math.floor(X / 16), y: Math.floor(Y / 16), k: th[0], v: 1, dir: 0, rand: 0, mask: 15, jz: 1 };
    const q = R.boden(X, Y, x, y, z) || A.ground(X, Y, x, y, () => 0); return [q.c.slice(), [0, 0, 1], [0, 0, 0], q.sp || 0]; });
  if (d.flAb) { const x = g.getContext('2d'); x.strokeStyle = '#ff5a4a'; x.lineWidth = 3; x.beginPath(); x.moveTo(22, 9); x.lineTo(42, 25); x.moveTo(42, 9); x.lineTo(22, 25); x.stroke(); return g; }
  if (!th[1]) return g; const sp = A.model(th[1], th[2], 0); if (!sp) return g;
  const s = litCanvas(sp.w, sp.h, (x, y) => { const k = y * sp.w + x; if (sp.dep[k] < -1e8) return null; const k3 = k * 3; return [[sp.alb[k3], sp.alb[k3 + 1], sp.alb[k3 + 2]], [sp.nrm[k3], sp.nrm[k3 + 1], sp.nrm[k3 + 2]], [sp.emi[k3], sp.emi[k3 + 1], sp.emi[k3 + 2]], sp.sp[k]]; });
  const top = Math.max(0, sp.ay - 1), c = A.cv(Math.max(w, sp.w), Math.max(h + top, top + 1 - sp.ay + sp.h)), x = c.getContext('2d'); x.drawImage(g, 0, top); x.drawImage(s, Math.round(32 - sp.ax), Math.round(top + 1 - sp.ay)); return c;
}
// ---------- Anbindung an Logik und Menü ----------
function fullBake() { buildInst(); bakeRegion(0, 0, W - 1, H - 1, true); bakeFogLights(); bakeLock(); bakeFogMachines(); }
if (window.G36) G36.backMess = (x0, y0, x1, y1) => { const t = performance.now(); bakeRegion(x0, y0, x1, y1, true); return [Math.round(performance.now() - t), Object.assign({}, BPROF)]; };   /* 36-GRAFIK: Backzeit messen (Prüfskripte) */
// TEMPO: Start ohne 2-Sekunden-Hänger – Bildausschnitt (+Rand) sofort backen, übrige Kacheln in die Warteschlange (sichtbare zuerst, beim Start größeres Zeitfenster je Bild)
let bootQ = 0;   // Zeitpunkt, bis zu dem die Start-Warteschlange mit größerem Zeitfenster läuft
function bootBake() {
  if (OVR || VW * VH > W * H * 0.5) { fullBake(); return; }
  buildInst(); bakeQ.clear(); dirty = null; dirtyG = false; dirtyS = null;
  const m = 96, x0 = Math.max(0, Math.floor(cam.x - m)), y0 = Math.max(0, Math.floor(cam.y - m)), x1 = Math.min(W - 1, Math.ceil(cam.x + VW + m)), y1 = Math.min(H - 1, Math.ceil(cam.y + VH + m));
  bakeRegion(x0, y0, x1, y1, true); queueBake(0, 0, W - 1, H - 1, [0, 0, W - 1, H - 1], true);
  for (const [k, q] of bakeQ) if (q.r[0] >= x0 && q.r[1] >= y0 && q.r[2] <= x1 && q.r[3] <= y1) bakeQ.delete(k);   // schon fertig
  bootQ = bakeQ.size > 0 ? performance.now() + 6000 : 0; bakeFogLights(); bakeLock(); bakeFogMachines();
}
// Akte = sichtbarer Zustand: Stimmung mit konkretem Grund (PEOPLE.moodLine), „unterwegs“ statt Tätigkeit, solange jemand noch läuft
{ const gp = window.G && G.person; if (gp && !gp._akte) { const w = function (id) { const d = gp.apply(this, arguments); if (!d) return d; try {
  const p = id && typeof id === 'object' ? (id.ref || id) : SIM.personById(id), en = window.LANG === 'en';
  if (p && p.stats && window.PEOPLE && PEOPLE.moodLine) { const sat = d.satis || [], pct = sat.length ? Math.round(sat.reduce((q, x) => q + x.pct, 0) / sat.length) : d.mood; d.moodText = PEOPLE.moodLine(p, pct); if (PEOPLE.moodKeyOf) { d.moodKey = PEOPLE.moodKeyOf(pct); d.mood = pct; } }   // Wort = angezeigte Zufriedenheit
  // „gerade“ = was man sieht: wer draußen ist, schläft/kocht/arbeitet nicht drinnen
  if (p && p.st !== 'in' && p.st !== 'away' && !(p.talkT > 0) && p.act && !p.queue) { const a = p.act, b = a.bid ? SIM.bOf(a.bid) : null, bd = b ? SIM.DB(b) : null, outdoorOk = a.see || a.aussen || ['weg', 'fest', 'bus', 'warten'].includes(a.type) || (bd && (bd.outdoor || bd.land || bd.flat)) || (a.type === 'freizeit' && a.sub === 'helfen');
    if (!outdoorOk) { const home = b && b.id === p.home, nm = b ? SIM.bn(b) : ''; d.doing = d.gerade = p.st === 'walk' ? (home ? (en ? 'on the way home' : 'auf dem Heimweg') : nm ? (en ? 'on the way to ' : 'auf dem Weg: ') + nm : (en ? 'out for a walk' : 'ist unterwegs')) : (en ? 'standing outside' : 'steht draußen'); } }
} catch (e) { /* egal */ } return d; }; w._akte = 1; G.person = w; } }
const VIEW = window.VIEW = {
  get fern() { return OVR; }, versatz: versEl,   /* 61-KAMERA: Übersicht? · Ebene nach dem eigenen Zeichnen zurechtrücken (js/momente.js, js/stadtleben.js) */
  boot(fresh) {
    ghost = null; tool = null; sel = null; vparts = [];
    resize();
    const S = SIM.S;
    if (S.cam && S.cam.x !== undefined) { cam.x = S.cam.x - VW / 2; cam.y = S.cam.y - VH / 2; }
    else { const [sx, sy] = toScreen(21 * 16, 15 * 16); cam.x = sx - VW / 2; cam.y = sy - VH / 2; }
    clampCam();
    const t0 = performance.now(); bootBake(); VIEW.bakeMs = Math.round(performance.now() - t0);
    setTimeout(prewarm, 1500);   // TEMPO   // TEMPO: nur der sichtbare Teil sofort, der Rest verteilt (flushDirty)
  },
  run() { requestAnimationFrame(frame); },
  requal() { if (FOTOR) return; /* 34-HD */ const b47 = zoomLimits(); if (zf && zf === z47) zf = z47 = start47(b47); /* 47-MASS */ zf = clamp(zf || SCALE, zMin, ZMAX); applyZoom(); },
  dynRes(l) { l = Math.max(0, l | 0); if (l === dynL) return; dynL = l; zoomLimits(); },   // 31-PERF: Stufe der dynamischen Auflösung (grafik.js)
  fa31() { return { used: FA.used, mb: +(FA.used * 4 / 1048576).toFixed(1), sprites: FA.all.size, n: FA.n, stale: FA.stale, ev: FA.ev, lights: LIGHTS.length, lgrBusy: !!LGN }; },   // 31-PERF3: Figuren-Atlas (Prüfskripte)
  mi49: () => MI.ms,   /* 49-FERN: Zeiten der mittleren Stufe (Prüfskripte) */
  dynInfo() { const q = DPR(), s0 = Math.ceil(zMin1 * q - 1e-6) / q, s = l => s0 + l / q; return { lvl: dynL, ovr: OVR, scale: SCALE, zMin, zMin1, atLimit: !OVR && !cineOn && SCALE <= Math.ceil(zMin * q - 1e-6) / q + 0.5 / q, canDown: (s0 / s(dynL + 1)) ** 2 >= 0.6, ratioUp: dynL ? (s(dynL - 1) / s(dynL)) ** 2 : 1 }; },   // GRAFIK: Stufe gewechselt → Zoom-Grenze neu
  lift(a, fn) {   // GEBIET: Gebiet gekauft → Nebel hebt sich (3,5 s), Gebiet neu backen; fn = Kauf selbst (z. B. alter Ring über G.expand)
    const from = LKM.slice(); if (fn) fn(); bakeLock(); const to = LKM.slice(); LKM.set(from);
    const b = tileBox(a.x0 - 1, a.y0 - 1, a.x1 + 1, a.y1 + 1), box = [Math.max(0, Math.floor(b[0] / 4) - 14), Math.max(0, Math.floor(b[1] / 4) - 9), Math.min(FW4 - 1, Math.ceil(b[2] / 4) + 14), Math.min(FH4 - 1, Math.ceil(b[3] / 4) + 9)];   /* NEBELRAND: weicher Rand reicht weiter */
    if (LIFT) { const P = LIFT.box; box[0] = Math.min(box[0], P[0]); box[1] = Math.min(box[1], P[1]); box[2] = Math.max(box[2], P[2]); box[3] = Math.max(box[3], P[3]); }   // NEBELRAND: zweiter Kauf während der Animation – alten Bereich mitnehmen, sonst bleibt ein halb gelichtetes Rechteck stehen
    LIFT = { a, from, to, box, t: 0, dur: 3.5 };
    queueBake(b[0] - 40, b[1] - 80, b[2] + 40, b[3] + 20, [b[0] - 40, b[1] - 80, b[2] + 40, b[3] + 20], true); fogLightsSync();   // TEMPO
  },
  flNeu(o) { flBuild(true); buildInst(); const b = tileBox(o.x0 - 1, o.y0 - 1, o.x1 + 1, o.y1 + 1); queueBake(b[0] - 24, b[1] - 96, b[2] + 24, b[3] + 24, [b[0] - 40, b[1] - 110, b[2] + 90, b[3] + 30], true); fogLightsSync(); },   // FLAECHE: Fläche aus der Uhr neu (Markttag, Monat) – verteilt nachbacken, kein Hänger (flaechen-art.js uhrTakt)
  viertel(L) { buildInst(); for (const o of L || []) { const b = tileBox(o[0] - 4, o[1] - 4, o[0] + 4, o[1] + 4); queueBake(b[0] - 24, b[1] - 96, b[2] + 24, b[3] + 24, [b[0] - 40, b[1] - 110, b[2] + 90, b[3] + 30], true); } bakeFogLights(); },   // VIERTEL: Schild neu/umgezogen – nur diese Stücke verteilt nachbacken
  ortsschild() { buildInst(); const o = window.ORTSSCHILD && ORTSSCHILD.spot && ORTSSCHILD.spot(); if (!o) return; const b = tileBox(o.x - 1, o.y - 1, o.x + 3, o.y + 3); queueBake(b[0] - 24, b[1] - 96, b[2] + 24, b[3] + 24, [b[0] - 40, b[1] - 110, b[2] + 90, b[3] + 30], true); bakeFogLights(); },   // ORTSSCHILD: Tafel neu (Stufe, Einwohnerzahl einmal je Tag) – nur dieses Stück verteilt nachbacken
  changed(kind, o) {
    if (kind === 'b' && o && window.BAUMOMENT && !window.__BM_AUS) {   // BAUMOMENT
      if (BORN.has(o) && !SIM.S.b.includes(o)) { BORN.delete(o); BMB.delete(o.id); /* 32-FERN */ BAUMOMENT.abbruch(o.id); }
      else if (!BORN.has(o) && SIM.S.b.includes(o) && !inst.some(s => s.ref === o) && BMRUN && !OVR /* 32-FERN: in der Übersicht ohne Bau-Moment, gleich gebacken */) bmStart(o);
    }
    if (kind === 'fl') { flBuild(true); buildInst(); const b = tileBox(o.x0 - 1, o.y0 - 1, o.x1 + 1, o.y1 + 1); markDirty(b[0] - 24, b[1] - 96, b[2] + 24, b[3] + 24, true, [b[0] - 40, b[1] - 110, b[2] + 90, b[3] + 30]); fogLightsSync(); return; }   // FLAECHE: Fläche gemalt/ausgebaut/abgerissen
    if (kind === 'o' && window.FUND && !(o && o.bs)) try { FUND.cut(o); } catch (e) { /* egal */ }   // Fundstücke: Baum gefällt (BESONDER: Ausbau einer Besonderheit zählt nicht)
    if (kind === 'ring') { bakeLock(); { const R = SIM.RINGS[Math.min(2, SIM.S.ring)], b = tileBox(R.x - 1, R.y - 1, R.x + R.w, R.y + R.h); queueBake(b[0], b[1] - 60, b[2], b[3], [b[0], b[1] - 60, b[2], b[3]], true); } return; }   // altes Tal neu backen (Schatten/Verdeckung, verteilt)
    if (inSim && kind !== 't' && o) { simCh.push(o); return; }   // aus der Simulation: gesammelt und verteilt nachbacken (flushDirty)
    if (kind === 't') { (terNeu44 || (terNeu44 = [])).push([o.x, o.y]); /* 44-WEGE */ const b = tileBox(o.x - 1, o.y - 1, o.x + 1, o.y + 1); markDirty(b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2, true); return; }
    // Gebäude/Objekt geändert: altes und neues Bild + Schatten/Lichtbereich neu backen – TEMPO: gesammelt am Anfang des nächsten Bildes (plChanges)
    if (o && !plCh.includes(o)) plCh.push(o);
  },
  unsel(e) { if (sel === e) { sel = null; } },
  center() { const [X, Y] = screenToGround(cam.x + VW / 2, cam.y + VH / 2); return [X, Y + 3]; },
  camSave() { return { x: cam.x + VW / 2, y: cam.y + VH / 2 }; },
  get fps() { return fps; },
  // 34-HD: Foto in beliebiger Größe (js/foto.js). an(vw, vh, X, Y) → backen()/bild() → aus(). Zustand (Ausschnitt, Zoom, Kamera, Übersicht) kommt genau zurück.
  foto: { api: NAPI, W, H, s: null, ohneBau: false,
    an(o) { const s = this.s = { VW, VH, SCALE, zf, x: cam.x, y: cam.y, OVR, cw: cvs.width, ch: cvs.height, iw: innerWidth, ih: innerHeight, fl: flakes.slice(), mf: window.__MAXFIG, gq: Object.assign({}, window.GQ) };
      Object.assign(window.GQ || {}, { shadow: true, charLights: true, bloom: 2, cars: 1e9, rainK: 1 }); window.__MAXFIG = 1e9; pan.vx = pan.vy = 0;
      FOTOR = true; OVR = false; VW = Math.min(W - 2, o.vw); VH = Math.min(H - 2, o.vh); SCALE = o.zoom; cvs.width = VW; cvs.height = VH; viewBufs(); if (o.x != null) { const [sx, sy] = toScreen(o.x, o.y - 3, 0); cam.x = Math.round(sx - VW / 2); cam.y = Math.round(sy - VH / 2); } else { cam.x = Math.round(s.x + s.VW / 2 - VW / 2); cam.y = Math.round(s.y + s.VH / 2 - VH / 2); } clampCam(); cam.x = Math.round(cam.x); cam.y = Math.round(cam.y); return [VW, VH]; },
    licht() { litT = 0; litPoll(1); },
    backen() { flushDirty(); const t = performance.now(); do { const u = performance.now(); bootQ = u + 100; flushQueue(u); } while (bakeQ.size && performance.now() - t < 45); let n = FLQ.length; for (const q of bakeQ.values()) if (q.r[2] >= cam.x - 24 && q.r[0] <= cam.x + VW + 24 && q.r[3] >= cam.y - 24 && q.r[1] <= cam.y + VH + 48) n++; return n; },
    bild() { WS.sig = ''; WS.n0 = null; WS.cyc = -1; FC.k = ''; render(0); return cvs; },
    tief(an) { vorTief(an, Math.floor(cam.x), Math.floor(cam.y)); },
    aus() { const s = this.s; if (!s) return; this.s = null; FOTOR = false; if (s.mf === undefined) delete window.__MAXFIG; else window.__MAXFIG = s.mf; if (window.GQ && GQ.lvl === s.gq.lvl) for (const k of ['shadow', 'charLights', 'bloom', 'cars', 'rainK']) GQ[k] = s.gq[k];
      VW = s.VW; VH = s.VH; SCALE = s.SCALE; zf = s.zf; cam.x = s.x; cam.y = s.y; OVR = s.OVR; cvs.width = s.cw; cvs.height = s.ch; VB.cap = VB.fcap = 0; WB0.key = ''; WB0.r = WB0.g = WB0.b = WB0.wl = null; VOR.m = new Uint8Array(0); VOR.r = null; VOR.n = VOR.z = VOR.t = 0; if (OVR) ovKey = ''; else viewBufs(); FC.k = ''; WS.sig = ''; WS.n0 = null; WS.cyc = -1; flakes.length = 0; for (const f of s.fl) flakes.push(f);
      if (innerWidth !== s.iw || innerHeight !== s.ih) { img = null; resize(); } else zoomLimits(); if (!OVR) render(0); },
    sonne(R) { buildInst(); lightSig = -1; WS.sig = ''; const r = R ? [Math.max(0, Math.floor(R[0])), Math.max(0, Math.floor(R[1])), Math.min(W - 1, Math.ceil(R[2])), Math.min(H - 1, Math.ceil(R[3]))] : [0, 0, W - 1, H - 1]; queueBake(r[0], r[1], r[2], r[3], r.slice(), false); if (window.NAH && NAH.clear) NAH.clear(); return r; },   /* 36-GRAFIK: Sonnenstand geändert (G36.sonneSetzen) → Modelle neu zuordnen, Schatten im Bereich neu backen */
    get offen() { return bakeQ.size; },
    stand() { return { zf: zf || SCALE, x: cam.x, y: cam.y }; }, setze(q) { zf = q.zf; pan.vx = pan.vy = 0; applyZoom(); zSettleT = 0; cam.x = q.x; cam.y = q.y; clampCam(); },
    zoom(k, ax, ay) { zAx = ax; zAy = ay; zoomBy(k, ax, ay); if (zf < zMin) { zf = zMin; applyZoom(ax, ay); } }, schieb(dx, dy) { cam.x -= dx / SCALE; cam.y -= dy / SCALE; clampCam(); }, get zMin() { return zMin; } },
  idle(fn, k) { if (k && IDLEK.has(k)) return false; if (k) IDLEK.add(k); IDLEQ.push({ fn, k }); return true; },   // TEMPO: Häppchen-Läufer (siehe runIdle)
  get idleN() { return IDLEQ.length; },
};
Object.defineProperties(G, Object.getOwnPropertyDescriptors({
  setTool(id) {
    if (!id) { tool = null; ghost = null; paintHover = null; SIM.relocEnd(); return; }
    const d = G.BDEF[id]; if (!d) return;
    if (d.paint || d.paintObj) { tool = id; ghost = null; return; }
    tool = null; G.setGhost(id);
  },
  get tool() { return tool || (ghost ? ghost.t : null); },
  ghostTo(x, y) { if (ghost) { ghost.x = x; ghost.y = y; const d = SIM.PD(ghost.t); G.focus((x + d.w / 2) * 16, (y + d.h / 2) * 16); } },
  setGhost(tp) {
    mfS = null;   // MEHRFACH: neuer Bau-Schatten (Menü/Ende) → Zähler von vorn
    if (!tp) { ghost = null; tool = null; paintHover = null; SIM.relocEnd(); return; }
    if (G.BDEF[tp].paint || G.BDEF[tp].paintObj) { tool = tp; ghost = null; return; }
    tool = null; const [X, Y] = screenToGround(cam.x + VW / 2, cam.y + VH / 2); SIM.setRot(0);
    let d = SIM.PD(tp), gc = SIM.clampGhost(tp, Math.floor(X / 16 - d.w / 2 + 0.5), Math.floor(Y / 16 - d.h / 2 + 0.5));
    SIM.setRot(SIM.bestRot(tp, gc[0], gc[1]));
    if (!SIM.canPlace(tp, gc[0], gc[1])) { let best = null, bd = 1e9, br = 0; for (const r of [0, 1, 2, 3]) { SIM.setRot(r); /* DREH */ for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) { const dd = Math.abs(dx) + Math.abs(dy); if (dd < bd && SIM.canPlace(tp, gc[0] + dx, gc[1] + dy)) { bd = dd; best = [gc[0] + dx, gc[1] + dy]; br = r; } } } SIM.setRot(best ? br : 0); if (best) gc = best; }   // der Bau-Schatten startet auf dem nächsten freien Platz, mit dem Eingang zur Straße   // der Bau-Schatten startet auf dem nächsten freien Platz
    ghost = { t: tp, x: gc[0], y: gc[1] }; snapT = 0.14;
  },
  get ghost() { return ghost; },
  ghostBild() { if (!ghost || !window.ART2 || !ART2.lit) return null; const d = G.BDEF[ghost.t] || {}, mr = mvRef() /* 48-FEHLER */, v = mr ? mr.v || 0 : d.land ? (ghost.x * 7 + ghost.y * 13) & 3 : 0, k = ghost.t + ':' + v + ':' + SIM.rot + (mr ? ':' + mr.id + ':' + (mr.lv || 1) : ''); if (GBL.k === k) return GBL.o;   // 32-FERN: Bau-Schatten der Übersicht in aktueller Drehung (dasselbe Modell wie nah), je Typ/Drehung einmal beleuchtet
    try { const sp = modelOf(ghost.t, v, mr, SIM.rot); GBL.o = sp ? { c: ART2.lit(sp, 0), ax: sp.ax, ay: sp.ay, w: sp.w, h: sp.h } : null; } catch (e) { GBL.o = null; } GBL.k = k; return GBL.o; },
  // Drehen (Q/E, Dreh-Knopf): der Bau-Schatten bleibt um seine Mitte
  rotGhost(dir) { if (!ghost) return false; const a = SIM.PD(ghost.t), cxg = ghost.x + a.w / 2, cyg = ghost.y + a.h / 2; SIM.setRot((SIM.rot + (dir < 0 ? 3 : 1)) & 3); /* DREH: Eingang wandert reihum über alle 4 Seiten */ const kk = Math.trunc((a.w - a.h) / 2), gc = SIM.clampGhost(ghost.t, ghost.x + kk, ghost.y - kk); ghost.x = gc[0]; ghost.y = gc[1]; snapT = 0.14; SIM.sfx && SIM.sfx('tick'); return true; },
  confirmGhost() { const mw = ghost && wegModus(ghost);   // WEG: „Bauen + Weg“ bzw. „wartet auf Weg“ in einem Tipp
    const mv = !!SIM.movingB;   // MEHRFACH: Verschieben endet nach dem Setzen wie bisher
    const einmal = !!ghost && ((() => { try { const M = window.BAUANTRAG && BAUANTRAG.modus; return !!(M && M.rec && M.rec.t === ghost.t); } catch (e) { return false; } })() || !!(G.S && G.S.gruend && G.S.gruend.t === ghost.t));   // 28-EIGEN: Bau, den ein Bewohner/Gründer bezahlt = genau ein Bau, danach kein MEHRFACH
    if (ghost && (mw ? SIM.placeMitWeg(ghost.t, ghost.x, ghost.y) : G.place(ghost.t, ghost.x, ghost.y))) { const tp = ghost.t;
      // MEHRFACH: gleiches Gebäude gleich nochmal – Schatten springt neben das eben gesetzte (Straßenrichtung bzw. zuletzt benutzte Richtung)
      const px = ghost.x, py = ghost.y, w = mv || einmal ? 'aus' : mfWeiter(tp);   /* 28-EIGEN */ G.mfEnde = w;
      if (w) { ghost = null; mfS = null; } else { const n0 = mfS && mfS.t === tp ? mfS : { t: tp, n: 0, dir: null, last: null }; if (n0.last && (n0.last[0] !== px || n0.last[1] !== py)) { const dx = px - n0.last[0], dy = py - n0.last[1]; n0.dir = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; } n0.n++; n0.last = [px, py]; mfS = n0; mfNext(px, py); }
      return true; } return false; },
  get mehrfach() { return mfS ? { t: mfS.t, n: mfS.n } : null; },   // MEHRFACH: für die Bau-Leiste (Zähler)
  // Regie-Kamera: Mitte in Weltkoordinaten + Zoom frei setzen (Pinch-Grenzen gelten hier nicht), Eingaben ruhen
  cine: {
    get on() { return cineOn; },
    start() { cineOn = true; gest = null; ptrs.clear(); cineT = performance.now(); cineZ0 = Math.max(zFar, Math.min(zMin, zf || SCALE)); },   // 28-FLACKERN: so weit heraus, wie beim Start der Szene (Übersicht)
    stop() { cineOn = false; zSettleT = 0.3; },
    get() { const [X, Y] = screenToGround(cam.x + VW / 2, cam.y + VH / 2); return { x: X, y: Y + 3, z: zf || SCALE }; },
    set(x, y, z) { cineT = performance.now(); if (z) { zf = clamp(z, cineOn ? Math.min(zMin, cineZ0) : zMin, ZMAX * 1.1); applyZoom(); }   /* 28-FLACKERN: Szene aus der Übersicht fährt sanft hinein und wieder hinaus (statt hartem Sprung auf zMin) */ const [sx, sy] = toScreen(x, y - 3, 0); cam.x = sx - VW / 2; cam.y = sy - VH / 2; clampCam(); },
  },
  canGhost() { return !!ghost && (SIM.canPlace(ghost.t, ghost.x, ghost.y) || (wegModus(ghost) && SIM.canPlaceWeg(ghost.t, ghost.x, ghost.y).ok)); },   /* WEG */ ghostLage() { return ghost ? SIM.lageInfo(ghost.t, ghost.x, ghost.y) : null; },
  clientOf(wx, wy, z) { const s = toScreen(wx, wy, z || 0); return [(s[0] - cam.x) * SCALE, (s[1] - cam.y) * SCALE]; }, ghostWish() { return ghost ? SIM.ghostWish(ghost.t, ghost.x, ghost.y) : []; }, ghostWhy() { if (!ghost) return ''; const w = SIM.whyNot(ghost.t, ghost.x, ghost.y); return w === 's_no_weg' && wegModus(ghost) && SIM.canPlaceWeg(ghost.t, ghost.x, ghost.y).ok ? '' : w; },   // WEG
  thumb,
  setSpeed(s) { if (s === 0) paused = true; else { paused = false; G.S.speed = s; } }, get paused() { return paused; }, hold(v) { uiHold = !!v; }, get held() { return uiHold; },
  zoom(d) { zAx = innerWidth / 2; zAy = innerHeight / 2; zoomBy(Math.pow(1.3, d), zAx, zAy); zSettleT = 0; }, get zoomScale() { return SCALE; },
  focus(x, y) { const [sx, sy] = toScreen(x, y - 3, 0); cam.x = sx - VW / 2; cam.y = sy - VH / 2; clampCam(); },
  unselect() { sel = null; },
  get fps() { return fps; },
  view: { get cam() { return cam; }, get VW() { return VW; }, get VH() { return VH; }, get SCALE() { return SCALE; }, toScreen, W, H, OX, OY, bake: () => VIEW.bakeMs, bprof: () => BPROF, prof: () => Object.fromEntries(Object.entries(PROF).map(([k, v]) => [k, +v.toFixed(2)])), _dbg: () => ({ HM, SUNB, SKY, KIND, W, HMW, LD, LS, WETB, EMI }), _img(ch, x0, y0, w, h, sc) { const c = A.cv(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); const B = { LD, LS, EMI }[ch]; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const j = ((y + y0) * W + i + x0) * 3, o = (y * w + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = Math.min(255, B[j + k] * sc); im.data[o + 3] = 255; } x.putImageData(im, 0, 0); return c.toDataURL(); }, tileScreen: (x, y) => { const [sx, sy] = toScreen(x * 16 + 8, y * 16 + 8); return [(sx - cam.x) * SCALE, (sy - cam.y) * SCALE]; } },
}));
addEventListener('resize', () => { img = null; resize(); });

// Übergang für die alte Menü-Datei (ui.js aus 0.1): ART.bld/mon/hero liefern die neuen Vorschaubilder
const ART = window.ART = { cv: A.cv, bld: {}, mon: {}, hero: {} };
for (const k in G.BDEF) Object.defineProperty(ART.bld, k, { get: () => ({ get img() { return thumb(k); }, w: G.BDEF[k].w, h: G.BDEF[k].h }) });
}
