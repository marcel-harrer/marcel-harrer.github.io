// 30-STIMME (Vorarbeit 29-STIMME): fester Ton je Person (p.ton), Ton-Sätze (Schicht A), Klammern (Schicht B), Blasen-Verhalten (Schicht C).
// Konzept: Feinschliff Persoenlichkeit Konzept.md 1.1–1.3. Nichts läuft je Bild: Ton 1× berechnet, Blasen nur beim Entstehen (SIM 'bubble').
(function (root) {
'use strict';
const S = () => root.G && root.G.S, day = () => { const s = S(); return s ? s.day || 0 : 0; }, en = () => root.LANG === 'en';
const TX = (k, o, l) => root.STTXT ? root.STTXT.tx(k, o, l) : '';
const pById = id => { try { return root.SIM.personById(+id); } catch (e) { return null; } };
const TONE = ['s', 'f', 't', 'h', 'g', 'v'];
const hash = (a, b, c) => { let x = Math.imul((a | 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul((b | 0) + 0x7f4a7c15, 1597334677) ^ Math.imul((c | 0) + 3, 374761393); x ^= x >>> 15; x = Math.imul(x, 2246822519); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const story = p => !!(p && (p.main || p.key || p.pate || p.story));
const lvl = p => { try { if (root.LW && root.LW.lvlK) return root.LW.lvlK(p); } catch (e) { /* egal */ } return Math.min(5, Math.floor(Math.max(p.favMax || 0, p.fav || 0) / 20)); };

// ---------- 1.2 Punkte-Tabelle ----------
function punkte(p) {
  const s = p.stats || {}, T = new Set(p.traits || []), v = k => (s[k] == null ? 5 : s[k]), age = p.age || 30, P = { s: 0, f: 0, t: 0, h: 0, g: 0, v: 0 };
  if (v('gesellig') <= 3) P.s += 2; if (v('mut') <= 3) P.s += 2; if (T.has('angsthase')) P.s += 3; if (T.has('eigenbroetler')) P.s += 1;
  if (v('mut') >= 7) P.f += 2; if (v('gesellig') >= 7) P.f += 1; if (T.has('draufgaenger')) P.f += 3; if (T.has('abenteuerlustig')) P.f += 1; if (T.has('rebell')) P.f += 1;
  if (v('ordnung') >= 7) P.t += 1; if (v('herz') <= 4) P.t += 1; if (T.has('gelassen')) P.t += 2; if (T.has('verschwiegen')) P.t += 2; if (T.has('geizig')) P.t += 1; if (T.has('pflichtbewusst')) P.t += 1; if (T.has('scharfe_augen')) P.t += 1;
  if (v('herz') >= 7) P.h += 3; if (T.has('hilfsbereit')) P.h += 2; if (T.has('tierlieb')) P.h += 1; if (T.has('geniesser')) P.h += 1; if (T.has('klatschmaul')) P.h += 1;
  if (v('gesellig') <= 4 && v('herz') <= 5) P.g += 1; if (age >= 55) P.g += 1; if (T.has('reizbar')) P.g += 3; if (T.has('morgenmuffel')) P.g += 1; if (T.has('gewohnheitstier')) P.g += 1;
  if (v('neugier') >= 8 && v('ordnung') <= 4) P.v += 2; if (T.has('vertraeumt')) P.v += 3; if (T.has('romantisch')) P.v += 1; if (T.has('nachtaktiv')) P.v += 1;
  return P;
}
let CNT = null, CNT_S = null;   // Ton-Zähler der Stadt (für Verteilung), wird beim Laden einmal aufgebaut
function zaehl() { const s = S(); if (CNT && CNT_S === s) return CNT; CNT_S = s; CNT = { n: 0 }; for (const t of TONE) CNT[t] = 0; if (s) for (const q of s.people) if (q.ton) { CNT[q.ton]++; CNT.n++; } return CNT; }
function berechne(p) {
  const P = punkte(p), sd = (p.seed >>> 0) || (p.id * 2654435761 >>> 0), order = TONE.slice().sort((a, b) => (P[b] - P[a]) || (hash(sd, TONE.indexOf(a), 7) - hash(sd, TONE.indexOf(b), 7)));
  const c = zaehl(), s = S(), hh = s ? s.people.filter(q => q !== p && q.ton && q.home && q.home === p.home && (q.unit || 0) === (p.unit || 0)) : [];
  const ok = t => { if ((p.age || 30) < 12 && (t === 'g' || t === 't')) return false; if (hh.filter(q => q.ton === t).length >= 2) return false;
    if (c.n >= 8 && (c[t] + 1) > Math.ceil((c.n + 1) * (t === 'g' ? 0.12 : 0.25))) return false; return true; };
  return order.find(ok) || order.find(t => !((p.age || 30) < 12 && (t === 'g' || t === 't'))) || 'h';
}
function ton(p) {   // fest, ändert sich nie; Story-Figuren nehmen nicht teil ('')
  if (!p || story(p)) return ''; if (p.ton && TONE.includes(p.ton)) return p.ton;
  p.ton = berechne(p); const c = zaehl(); c[p.ton]++; c.n++; return p.ton;
}
// alte Stände: still für alle berechnen (1× beim Laden, in Id-Reihenfolge)
let lastS = null;
function ensure() { const s = S(); if (!s || s === lastS) return; lastS = s; CNT = null; zaehl();
  for (const p of s.people.slice().sort((a, b) => a.id - b.id)) if (!p.ton && !story(p)) ton(p);
  try { root.GED && root.GED.mig(); } catch (e) { console.warn('GED mig', e); } try { root.MEIN && root.MEIN.mig(); } catch (e) { console.warn('MEIN mig', e); } }

// ---------- Schicht A: Ton-Sätze ----------
// n: 1 Gruß · 2 guter Tag · 3 grauer Tag · 4 Dank · 5 genug · 6 Hobby · 7 Zettel · 8 Brief-Anfang · 9 Brief-Schluss. Fehlt der Schlüssel → '' (neutral).
function satz(p, n, l) { const t = ton(p); return t ? TX('st_' + n + '_' + t, null, l) : ''; }
function brief(p, body, l) { const a = satz(p, 8, l), b = satz(p, 9, l); return [a, body, b].filter(Boolean).join(' '); }

// ---------- Schicht B: Klammern ----------
const LOW_EN = /^(A|An|The|It|It’s|My|We|That|There|This|Maybe|Not|Nothing|No|Yes|Just|Someday|One|Work|To|Somebody|Someone)\b/;
const LOW_DE = /^(Ein|Eine|Einen|Es|Das|Der|Die|Ich|Vielleicht|Nichts|Mein|Meine|Irgendwann|Noch|Nur|So|Wenn|Da|Zwei|Vier|Eines|Jemand)\b/;
function klebe(vor, s, l) { if (!/–\s*$/.test(vor)) return vor + s; const re = l === 'en' ? LOW_EN : LOW_DE; return vor + (re.test(s) ? s[0].toLowerCase() + s.slice(1) : s); }
// liefert {art:'v'|'n'|''} – gleiche Wahl für DE und EN
function klammerArt(p, q, salt) {
  const t = ton(p); if (!t) return ''; const lv = lvl(p), d = day(), r = hash(p.id, d * 7 + (salt | 0), 31);
  if (r < (lv <= 1 ? 0.7 : 0.5)) return '';   // bei der Hälfte keine (Bekannte knapper)
  let opt = ['v', 'n'];
  if (lv <= 1) { if (t === 's') return ''; if (t === 'g') opt = ['v']; }   // bis Bekannter: Schüchterne ohne, Grantige nur Vorspann
  else if (lv >= 3) { if (t === 'g' || t === 's') opt = ['n']; }   // ab Freund: weicher Kern / einen Halbsatz länger
  if (opt.length > 1 && p.stK) opt = opt.filter(x => x !== p.stK);   // nicht dieselbe Klammer zweimal hintereinander
  return opt[(hash(p.id, d, 41 + (salt | 0)) * opt.length) | 0];
}
function klammer(p, s, art, l) { if (!art || !s) return s; const t = ton(p); if (!t) return s;
  if (s.length > 105) return s;   // Zeile würde auf 360 px zu lang
  return art === 'v' ? klebe(TX('st_kv_' + t, null, l), s, l) : s + ' ' + TX('st_kn_' + t, null, l); }
// Haken: LW.fragen umhüllen – Antwort bekommt höchstens eine Klammer oder (Gedächtnis) einen Erinnerungs-Nachsatz
function wrapFragen() {
  const LW = root.LW; if (!LW || !LW.fragen || LW.fragen._st) return !!(LW && LW.fragen);
  const o = LW.fragen, w = function (id, q) { const r = o.apply(this, arguments); try { if (r != null) nach(id, q); } catch (e) { console.warn('STIMME fragen', e); } return r; };
  w._st = 1; LW.fragen = w; return true;
}
function nach(id, q) {
  ensure(); const p = pById(id); if (!p || !p.lw || !p.lw.ans || !p.lw.ans[q]) return; const A = p.lw.ans[q];
  const er = root.GED ? root.GED.nachsatz(p) : null;   // Erinnerung geht vor der Klammer
  if (er) { A.de = A.de + ' ' + er.de; A.en = A.en + ' ' + er.en; A.gd = 1; return; }
  const t = ton(p); if (!t) return;
  if (q === 'w' && 'sft'.includes(t)) return;   // Ziel-Satz hat schon einen Ton-Satz
  const art = klammerArt(p, q, q.charCodeAt(0)); if (!art) return;
  A.de = klammer(p, A.de, art, 'de'); A.en = klammer(p, A.en, art, 'en'); p.stK = art;
}
// Akte (Auf ein Wort): Kopf-Zeile im Ton – Gruß / guter / grauer Tag / Dank / für heute genug
function kopf(id, F) {
  ensure(); const p = pById(id); if (!p) return ''; const t = ton(p); if (!t) return '';
  let n = 1; const d = day(), dank = root.GED && root.GED.frisch(p);
  if (F && F.heute) n = 5; else if (dank) n = 4; else if ((p.mood || 0) < -3) n = 3; else if ((p.mood || 0) > 3 && hash(p.id, d, 5) < 0.5) n = 2;
  const s = satz(p, n); if (!s) return '';
  return '<p class="st-kopf st-' + t + '">' + esc(en() ? '“' + s + '”' : '„' + s + '“') + '</p>';
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Schicht C: Blasen-Verhalten (nur das Bild; talk() bleibt unberührt) ----------
let notenBild = {};
function wrapBubbles() {   // verträumt: kleine Note vor der Blase (zusammengesetztes Bild, 1× je Art)
  const B = root.BUBBLES; if (!B || B._st === true) return !!B;   /* 33-KRAFT: „=== true“ – das Grundobjekt liefert zu jedem Namen ein Bild, darum wurde nie eingehängt und die Blase blieb leer */
  try { const P = new Proxy(B, { get: (t, k) => { if (typeof k === 'string' && k.indexOf('stv~') === 0) return note(t, k.slice(4)); if (k === '_st') return true; return t[k]; },
    has: (t, k) => (typeof k === 'string' && k.indexOf('stv~') === 0 ? k.slice(4) : k) in t }); root.BUBBLES = P; } catch (e) { /* ohne */ }
  return true;
}
function note(B, k) {
  if (notenBild[k]) return notenBild[k]; const im = B[k]; if (!im || typeof document === 'undefined') return im;
  const c = document.createElement('canvas'); c.width = im.width + 5; c.height = im.height + 1; const x = c.getContext('2d'); x.drawImage(im, 5, 1);
  const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };   // Achtelnote, warmes Violett, dunkler Rand
  R(2, 0, 1, 5, '#3a2a4a'); R(3, 0, 2, 1, '#3a2a4a'); R(4, 1, 1, 1, '#3a2a4a'); R(0, 4, 3, 2, '#3a2a4a'); R(1, 4, 1, 1, '#b48ad8'); R(0, 6, 2, 1, 'rgba(58,42,74,.35)');
  return notenBild[k] = c;
}
function onBubble(o) {
  if (!o || !o.pid) return; const p = pById(o.pid); if (!p) return; const t = ton(p); if (!t) return;
  let real = o.kind;
  if (t === 'g' && real === 'nett' && p.lastEmo === 'nett') real = 'naja';   // grantig: „naja“ statt „nett“ bei mittlerer Chemie
  if (t === 'h') { if (real === 'naja' && p.lastEmo === 'naja') real = 'nett'; o.life *= 1.3; }   // herzlich: öfter „nett“, hält länger
  if (t === 't' && !o.strong && hash(p.id, Math.floor(o.x + o.y), day()) < 0.5) { o.life = 0; return; }   // trocken: selten
  if (t === 'f') { o.life = Math.max(o.life, 3.2); }   // forsch: sofort, lange
  if (t === 's' && real !== 'naja') {   // schüchtern: erst drei Punkte, dann das Zeichen
    o.life += 0.45; const r0 = real; try { Object.defineProperty(o, 'kind', { configurable: true, enumerable: true, get() { return this.t < 0.45 ? 'naja' : r0; }, set(v) { /* fest */ } }); } catch (e) { o.kind = r0; } return; }
  if (t === 'v' && root.BUBBLES && root.BUBBLES._st === true && !/^stv~/.test(real) && real in root.BUBBLES) real = 'stv~' + real;   // verträumt: kleine Note davor
  if (real !== o.kind) o.kind = real;
}
// ---------- Einhängen ----------
function css() { if (typeof document === 'undefined' || document.getElementById('st-css')) return; const st = document.createElement('style'); st.id = 'st-css';
  st.textContent = '#sheet .st-kopf{margin:2px 0 6px;font-size:14px;line-height:1.3;font-style:italic;color:#4a2a12;overflow-wrap:anywhere}'
    + '#sheet .st-ua{list-style:none;margin:4px 0 6px;padding:0;display:flex;flex-direction:column;gap:3px}#sheet .st-ua li{min-width:0}#sheet .st-ua button{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:3px 8px!important;text-align:left;font:inherit;font-size:14px}'
    + '#sheet .st-ua button span{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#sheet .st-ua button i{flex:none;width:9px;height:9px;border-radius:50%;background:#6fd08a}#sheet .st-ua button.no i{background:#e0905a}#sheet .st-ua button.ki i{background:#9aa0c8}#sheet .st-ua button.ok i{background:#ffd27a}'
    + '#sheet .st-ua p{margin:2px 4px 4px;font-size:13px;line-height:1.3;font-style:italic;overflow-wrap:anywhere}#sheet .st-gd{list-style:none;margin:4px 0;padding:0}#sheet .st-gd li{font-size:14px;line-height:1.3;margin:2px 0;padding-left:14px;position:relative;overflow-wrap:anywhere}#sheet .st-gd li:before{content:"";position:absolute;left:2px;top:6px;width:6px;height:6px;background:#c98a3a;border-radius:1px}';
  document.head.appendChild(st); }
// Briefe: Anfang + Schluss im Ton der Person (einmal beim ersten Lesen, nur wenn die Person selbst schreibt)   // 30-STIMME
function wrapPost() {
  const P = root.G && root.G.post; if (!P || !P.read) return false; if (P.read._st) return true; const o = P.read;
  const w = function (id) { const it = o.apply(this, arguments); try { brieflein(it); } catch (e) { /* egal */ } return it; }; w._st = 1; P.read = w; return true;
}
function brieflein(it) {
  if (!it || it.st30 || !it.pid || !Array.isArray(it.lines) || !it.lines.length || it.lines.some(x => typeof x !== 'string')) return;
  const p = pById(it.pid); if (!p || story(p) || !p.first || String(it.who || '').indexOf(p.first) < 0) return; it.st30 = 1;
  const a = satz(p, 8), b = satz(p, 9); if (a) it.lines.unshift(a); if (b) it.lines.push(b);
}
let evOk = false;
function haken() {
  let ok = true; try { if (!wrapPost()) ok = false; } catch (e) { ok = false; } try { if (!wrapFragen()) ok = false; } catch (e) { ok = false; }
  try { if (!wrapBubbles()) ok = false; } catch (e) { ok = false; }
  try { if (!evOk && root.G && root.G.on) { evOk = true; root.G.on('bubble', o => { try { ensure(); onBubble(o); } catch (e) { /* egal */ } }); } else if (!evOk) ok = false; } catch (e) { ok = false; }
  try { if (root.G && root.G.on && !haken.day) { haken.day = 1; root.G.on('event', e => { if (e && e.type === 'day') { try { ensure(); } catch (er) { /* egal */ } } }); } } catch (e) { ok = false; }
  css(); return ok;
}
if (typeof document !== 'undefined') document.addEventListener('click', ev => {   // Akte: Zeile antippen → ganzer Satz
  const b = ev.target && ev.target.closest && ev.target.closest('[data-stua]'); if (!b) return; const pp = b.nextElementSibling; if (pp && pp.tagName === 'P') pp.hidden = !pp.hidden;
}, true);
(function warte(n) { const ok = haken(); try { ensure(); } catch (e) { /* egal */ } if (!ok && n < 200) setTimeout(() => warte(n + 1), 250); })(0);
setInterval(() => { try { haken(); ensure(); } catch (e) { /* egal */ } }, 3000);   // neue Spielstände (Laden) erkennen, Haken nachziehen
root.STIMME = { ton, punkte, berechne, satz, brief, klammer, klammerArt, kopf, ensure, TONE, lvl, hash, story, esc, tonName: p => { const t = ton(p); return t ? TX('st_ton_' + t) : ''; } };
})(typeof window !== 'undefined' ? window : globalThis);
