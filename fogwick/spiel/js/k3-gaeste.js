// Fogwick – Kapitel 3: Gäste-Sterne, Nells Reisebericht, wartende Figuren (Nell, Thorne).   // K3-P5
// Texte nur aus window.K3TXT (sterne, Q.nell.bericht, misc.nellWartet/thorneWartet). In der Demo fehlt K3TXT → Datei tut nichts.
// Rechnet auf dem Vorhandenen: gastDay / rooms / rate in sim.js. Haken dort: // K3GAST (Belegung × occF, Tages-Takt, Einkauf der Gäste).
// Speicher: S.k3g = { s: Sterne (0–5, halbe Schritte) | null, t: { ruf, laeden, sehens, laerm } je 0–1, w: Gäste der letzten 7 Tage, nellTag, bericht }
// API: window.K3GAST = { sterne(), teile(), woche(), occF(b), kauf(), tag(), fenster(), bericht(), figuren(list), tapAt(X, Y), W }
(() => {
'use strict';
if (window.FOGWICK_DEMO || !window.K3TXT || !window.SIM || !window.G) return;
const T3 = window.K3TXT, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const S = () => G.S, F = () => G.S.flags;
const tx = l => l == null ? '' : typeof l === 'string' ? l : (window.LANG === 'en' ? l.en : l.de) || '';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const k3ab = () => !!S() && (+F().kapitel || 1) >= 3;
const st = () => { const s = S(); if (!s.k3g) s.k3g = { s: null, t: null, w: [] }; return s.k3g; };
const DB = b => SIM.DB(b);
const FX = (x, y) => { const f = SIM.effectsAt || G.effectsAt; return f ? f(x, y) : { laerm: 0, abgas: 0, anziehung: 0 }; }, LW = (x, y) => { const f = SIM.landValue || G.landValue; return f ? f(x, y) : 60; };
// Startwerte [S]: Gewichte der vier Gründe und Wirkung der Sterne (hier anpassen)
const W = { basis: 0.5, ruf: 2, laeden: 1.5, sehens: 1.5, laerm: 1.5, rufVoll: 360, laedenVoll: 6, gehMin: 8, sehensVoll: 4, occ0: 0.82, occStern: 0.09, kaufG: 1.2 };
const SEHENS = { sternwarte: 1, bahnsteig: 0.5, square: 1, werk_k: 1.5, kirche: 0.5, kino: 0.5, minigolf: 0.5 };   // was Gäste sich ansehen (offen und in Betrieb)
const haeuser = () => S().b.filter(b => { const d = DB(b); return d && d.rooms && !b.closed; });
const offen = b => !b.closed && !b.ohneWeg && b.betrieb !== 'leer';
function laedenBei(h) {   // Läden, Lokale und Freizeit in Gehweite (Wegzeit, sonst Luftlinie)
  let n = 0; const dh = DB(h);
  for (const b of S().b) { const d = DB(b); if (!d || !d.gewinn || !offen(b) || !(d.cat === 'shops' || d.cat === 'food' || d.cat === 'fun')) continue;
    let ok = false; try { if (window.WEG && WEG.minutes) ok = WEG.minutes(h, b, { bus: false }).min <= W.gehMin; else ok = Math.abs(b.x - h.x) + Math.abs(b.y - h.y) <= 12; } catch (e) { ok = Math.abs(b.x + d.w / 2 - h.x - dh.w / 2) + Math.abs(b.y + d.h / 2 - h.y - dh.h / 2) <= 12; }
    if (ok) n++; }
  return n;
}
const werktag = () => (S().day % 7) < 5;
function rechne() {
  const s = S(), H = haeuser(); if (!H.length) return { s: null, t: null };
  let z = 0, la = 0, lr = 0;
  for (const h of H) { const d = DB(h), e = FX(Math.round(h.x + d.w / 2), Math.round(h.y + d.h / 2)); z += d.rooms; la += clamp(laedenBei(h) / W.laedenVoll, 0, 1) * d.rooms; lr += clamp((e.laerm + e.abgas) / 3, 0, 1) * d.rooms; }
  let seh = 0, rauch = 0;
  for (const b of s.b) { if (b.closed) continue; const v = SEHENS[b.t]; if (v) seh += v * (0.7 + 0.1 * Math.min(4, b.lv || 1));
    if (b.t === 'hotel') seh += 0.5 + ((b.lv || 1) >= 3 ? 0.5 : 0);   // Zimmer 13 – Gäste fragen danach; ab dem Ballsaal wird getanzt
    if (b.t === 'werk_t' && werktag()) rauch = Math.max(rauch, 0.3 + 0.05 * (b.lv || 1)); else if (b.t === 'werk_g' && werktag()) rauch = Math.max(rauch, 0.12); }   // Rauch über dem Tal: sieht und riecht man überall
  try { if (window.BESONDER) seh += Math.min(1, BESONDER.found().length * 0.2); } catch (e) { /* egal */ }
  const t = { ruf: clamp(s.ansehen / W.rufVoll, 0, 1), laeden: la / z, sehens: clamp(seh / W.sehensVoll, 0, 1), laerm: clamp(lr / z + rauch, 0, 1) };
  const roh = W.basis + W.ruf * t.ruf + W.laeden * t.laeden + W.sehens * t.sehens - W.laerm * t.laerm;
  return { s: clamp(Math.round(roh * 2) / 2, 0, 5), t };
}
function frisch() { const o = st(); let r = { s: null, t: null }; try { r = rechne(); } catch (e) { console.warn('k3 sterne', e); } o.s = r.s; o.t = r.t; return o; }   // darf die Simulation nie stören
const sterne = () => { const o = st(); if (o.s === undefined || (o.s == null && haeuser().length) || (o.s != null && !o.t)) frisch(); return o.s; };
const teile = () => { sterne(); return st().t; };
const woche = () => (st().w || []).reduce((a, n) => a + n, 0);
const fmtS = v => v == null ? '–' : String(v).replace('.', window.LANG === 'en' ? '.' : ',');
// Belegung: Sterne bringen mehr Gäste (nur ab Kapitel 3 – ältere Kapitel rechnen wie bisher)
function occF(b) { try { if (!k3ab()) return 1; const v = sterne(); return v == null ? 1 : W.occ0 + W.occStern * v; } catch (e) { return 1; } }
// Gäste kaufen in den Läden in Gehweite ein: G je Tag (vor ECO, wird in bookDay als Betriebs-Einnahme gebucht)
function kauf() { try { if (!k3ab()) return 0; return st().kauf || 0; } catch (e) { return 0; } }
function tag() {   // einmal je Spieltag (am Ende von gastDay)
  if (!S()) return; try { window.K3BAU && K3BAU.takt(); } catch (e) { console.warn('k3 takt', e); }
  if (!k3ab()) return;   // Kapitel 1 und 2 rechnen wie bisher (keine Sterne, kein Zähler)
  const o = frisch(); let g = 0; for (const h of haeuser()) g += h.gaeste || 0;
  o.w = (o.w || []).concat([g]).slice(-7); o.kauf = o.t ? g * W.kaufG * o.t.laeden : 0;
  if (F().k3_nell && o.nellTag == null) o.nellTag = S().day;
  if (F().k3_nell && !o.bericht && S().day >= o.nellTag + 2) { try { bericht(); } catch (e) { console.warn('k3 bericht', e); } }
}
// ---------- Nells Reisebericht: Überschrift nach stärkstem Ruf, Zeile aus echten Werten ----------
function schoenstes() {
  let best = null, bv = -1;
  try { for (const v of (window.VIERTEL ? VIERTEL.list() : [])) { if (!v.name || !v.center) continue; const lw = LW(Math.round(v.center[0]), Math.round(v.center[1])) + (v.stufe || 0) * 4; if (lw > bv) { bv = lw; best = v.name; } } } catch (e) { /* egal */ }
  return best || 'Fogwick';
}
function berichtText() {
  const B = (T3.Q.nell || {}).bericht || {}, r = (window.RUF && RUF.werte) || {}; let top = null, tv = 0;
  for (const k in r) if (r[k] > tv) { tv = r[k]; top = k; }
  const kopf = top === 'live' ? B.lebendig : top === 'chic' ? B.schick : top === 'myst' ? B.geheim : B.sonst;
  return { titel: tx(B.kopf), kopf: tx(kopf || B.sonst), zeile: tx(B.zeile).replace('{s}', fmtS(sterne() == null ? 0 : sterne())).replace('{v}', schoenstes()).replace('{g}', woche()) };
}
function bericht() {
  const o = st(), b = berichtText(), nm = tx((T3.names || {}).nell) || 'Nell'; o.bericht = S().day;
  window.SND && SND.play && SND.play('brief');
  G.post.add({ kind: 'info', who: nm, key: 'nell', title: b.titel, lines: [b.kopf, b.zeile], mood: 'nett' });
  try { window.ui && ui.toast && ui.toast(b.titel); } catch (e) { /* egal */ }
  try { G.debug.fame(Math.round((sterne() || 0) * 2), 'nell'); } catch (e) { /* egal */ }   // gute Presse: Ansehen nach Sternen
  return b;
}
// ---------- Fenster „Gäste-Sterne“ (nur die Listen scrollen) ----------
const STERN = ['....k....', '...kyk...', 'kkkkykkkk', 'kyyywyyyk', '.kyyyyyk.', '..kyyyk..', '.kyykyyk.', '.kyk.kyk.', 'kkk...kkk'];   // gleiches Pixel-Bild wie der Stern in ruf.js
function symStern(voll, halb) { let r = ''; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const c = STERN[y][x]; if (c === '.') continue; const an = voll || (halb && x <= 4); r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + (c === 'k' ? '#3a1f0c' : !an ? '#e9d3a8' : c === 'w' ? '#fff7e4' : '#f3c542') + '"/>'; }
  return '<svg viewBox="0 0 9 9" width="27" height="27" style="image-rendering:pixelated;margin:0 2px" shape-rendering="crispEdges">' + r + '</svg>'; }
const reihe = v => { let h = ''; for (let i = 1; i <= 5; i++) h += symStern(v >= i, v >= i - 0.5 && v < i); return h; };
function fenster() {
  const U = T3.sterne, v = sterne(), t = teile();
  let h = '<h2>' + esc(tx(U.titel)) + '</h2><div class="body">';
  if (v == null || !t) h += '<p class="mut">' + esc(tx(U.keine)) + '</p>';
  else {
    const G4 = [['ruf', t.ruf, 1], ['laeden', t.laeden, 1], ['sehens', t.sehens, 1], ['laerm', t.laerm, 0]], gut = [], schlecht = [];
    for (const [k, w, plus] of G4) { const ok = plus ? w >= 0.5 : w < 0.25; (ok ? gut : schlecht).push('<div class="kbk-row"><span>' + esc(tx(U[k])) + '</span><b>' + Math.round(w * 100) + '\u00a0%</b></div>'); }
    h += '<p style="text-align:center;margin:4px 0">' + reihe(v) + '<br><b>' + esc(tx(U.zeile).replace('{s}', fmtS(v))) + '</b></p><div class="kbk">' +
      (gut.length ? '<h3>' + esc(tx(U.gut)) + '</h3>' + gut.join('') : '') + (schlecht.length ? '<h3>' + esc(tx(U.schlecht)) + '</h3>' + schlecht.join('') : '') + '</div>';
  }
  h += '<p class="mut sm">' + esc(tx(U.tipp)) + '</p></div>';
  ui._sheet('k3sterne', h, null, 'kfit kfirma');
}
// ---------- Wartende Figuren: Thorne an der Bushaltestelle, Nell vor dem Grand (ohne Frist) ----------
const STUFE5 = () => { const q = (window.K3 && K3.STUFE3 && K3.STUFE3[5]) || { pop: 200, ans: 280 }; return S().people.length >= q.pop && S().ansehen >= q.ans; };
const laeuft = id => { try { const K = window.K3 && K3.on ? K3.state : null, q = K && K3.Q3[K.i]; return !!(q && q.id === id && K.intro[id]); } catch (e) { return false; } };
const WART = {
  thorne: { haus: 'bushalt', age: 52, da: () => laeuft('thorne') && !F().k3_thorne, txt: 'thorneWartet', tu: () => (K3.thorne || K3._t.thorne)() },
  nell: { haus: 'hotel', age: 31, da: () => laeuft('nell') && !F().k3_nell && STUFE5(), txt: 'nellWartet', tu: () => (K3.nell || K3._t.nell)() },
};
const ENT = {}; let blaseT = 0;
function figur(k) {
  const w = WART[k]; if (!w.da()) { if (ENT[k]) ENT[k].da = 0; return null; }
  const b = S().b.find(x => x.t === w.haus && !x.closed); if (!b || !window.CHARSK3) return null;
  let e = ENT[k]; if (!e) { const look = CHARSK3.look(k); if (!look) return null; e = ENT[k] = { kind: 'k3fig', id: 'k3_' + k, st: 'out', talkT: 0, anim: 0, moving: false, age: w.age, look, k3: k }; }
  const dr = SIM.doorOf(b), ph = Math.floor(performance.now() / 3400 + (k === 'nell' ? 1 : 0)) % 4;
  e.x = dr[0] * 16 + (k === 'nell' ? 3 : 13); e.y = dr[1] * 16 + 9 + 3; e._px = e.x; e._py = e.y; e._dir = [2, 2, 1, 3][ph];
  if (!e.da) { e.da = 1; const o = st(); o.gesagt = o.gesagt || {}; if (!o.gesagt[k]) { o.gesagt[k] = 1; try { ui.toast(tx((T3.misc || {})[w.txt])); } catch (x) { /* egal */ } } }
  return e;
}
function figuren(list) {
  try { if (!k3ab() || !window.K3) return; const now = performance.now();
    for (const k in WART) { const e = figur(k); if (!e) continue; list.push(e); if (now - blaseT > 9000) { blaseT = now; try { SIM.bubble(e, 'idee', false); } catch (x) { /* egal */ } } }
  } catch (e) { /* Bild nie wegen einer Figur stören */ }
}
function tapAt(X, Y) {   // Boden-Punkt in Welt-Pixeln (render.js)
  try { if (!k3ab() || !window.K3) return false;
    for (const k in WART) { const e = ENT[k]; if (!e || !e.da || !WART[k].da()) continue; if (Math.abs(X - e.x) <= 12 && Math.abs(Y - (e.y - 3)) <= 14) { WART[k].tu(); return true; } }
  } catch (e) { console.warn('k3 figur', e); }
  return false;
}
G.on('event', e => { if (!S()) return; if (e.type === 'k3nell') { st().nellTag = S().day; }
  if (e.type === 'built' || e.type === 'upgraded' || e.type === 'renovated' || e.type === 'k3werk') { const o = st(); o.s = undefined; } });   // Sterne beim nächsten Blick neu rechnen
window.K3GAST = { W, SEHENS, sterne, teile, woche, occF, kauf, tag, fenster, bericht, berichtText, figuren, tapAt, fmtS, reihe, haeuser, laedenBei, _wart: WART, _ent: ENT };
})();
