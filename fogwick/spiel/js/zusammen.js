// zusammen.js – 58-ZUSAMMEN: „Zusammen bauen“, Etappe 1 (Probe: zwei Leute, nur Kreativmodus). Nur mit ?zusammen=1 (Gerät merkt es sich, ?zusammen=0 schaltet aus).
// Ohne den Schalter endet diese Datei nach wenigen Zeilen: kein Knopf, keine Verbindung, keine Änderung.
// Gastgeber-Modell: Die Stadt läuft und speichert NUR beim Gastgeber. Der Gast bekommt beim Beitritt den ganzen Stand, danach etwa 2× je Sekunde kleine Änderungen
// (Gebäude, Gelände, Flächen, Natur, Leute, Uhr). Er schickt Bau-Befehle; der Gastgeber prüft sie mit den normalen Spielregeln (SIM.placeMitWeg, malListe …).
// Beim Gast laufen nur Leute, Autos und Lieferwagen (sim.js zbSchritt), kein Tageswechsel, kein Zuzug. Prüfsumme alle 4 s: Weicht etwas ab, kommt der Aufbau neu.
// Muss nach slots.js und VOR kreativ.js geladen werden: beim Gast ist zuerst der Geräte-Speicher gesperrt.
// 66-GELD: Welten „mit Geld“ (S.zwArt) haben eine Stadtkasse. Nur der Gastgeber bucht; Kasse und Einnahmen gehen mit der Uhr hinaus. Jeder Befehl hat eine Nummer,
// die ausgeführten Nummern stehen im Spielstand (S.zbE): ein wiederholter Befehl kostet nie ein zweites Mal, auch nicht nach Abbruch oder Neuladen.
// 67-TEMPO: 1–3×, schneller nur mit Zustimmung, langsamer und Pause sofort. Die offene Frage steht beim Gastgeber und geht mit der Uhr hinaus.
// Aufbau: 1 Schalter · 2 Prüfen fremder Daten · 3 Leitung · 4 Abbild und Änderungen · 5 Gastgeber · 6 Gast · 7 Sicherungen · 8 Zeiger · 9 Oberfläche · 10 Tempo
(() => {
'use strict';
if (window.FOGWICK_DEMO) return;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
// ==================== 1. Schalter ====================
const K_AN = 'fogwick_zusammen', q = safe(() => new URLSearchParams(location.search), null); if (!q) return;
const zq = q.get('zusammen'), roh = Storage.prototype.setItem;
const CODE = /^[2-9A-HJ-NP-Z]{24}$/, putz = s => String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
const hc = putz((/[#&]zb=([0-9A-Za-z-]+)/.exec(location.hash) || [])[1]), GAST = CODE.test(hc);
if (!GAST) { if (zq === '1') safe(() => localStorage.setItem(K_AN, '1')); else if (zq === '0') { safe(() => localStorage.removeItem(K_AN)); return; } if (safe(() => localStorage.getItem(K_AN), null) !== '1') return; }
const WELT = GAST ? 0 : +((/^[1-3]$/.exec(q.get('welt') || '') || [0])[0]), EINLADEN = !!WELT && q.get('einladen') === '1', rohLies = Storage.prototype.getItem;
const WUNSCHART = safe(() => { const o = JSON.parse(sessionStorage.getItem('fogwick_lobby') || 'null'); return !GAST && o && !o.gast && (o.welt == null || o.welt === WELT) && o.art === 'frei' ? 'frei' : 'geld'; }, 'geld');   // 66-GELD: gilt nur für eine NEUE Welt (kreativ.js boot), vor LOB lesen
const LOB = safe(() => { const o = JSON.parse(sessionStorage.getItem('fogwick_lobby') || 'null'); if (!o || !CODE.test(o.code)) return null; if (GAST) return o.gast && o.code === hc ? o : null; if (!EINLADEN || o.gast || o.welt !== WELT || Date.now() - o.t > 600000) return null; sessionStorage.removeItem('fogwick_lobby'); return o; }, null);   // 64-LOBBY: Übergabe aus lobby.js (Code, eigener Name, wer kommt)
if (LOB) for (const k of ['name', 'mit', 'host']) LOB[k] = String(LOB[k] || '').slice(0, 16);   // 63-ONLINETAB: gemeinsame Welt aus dem Hauptmenü (Reiter „Online“), Einladung geht von selbst auf
const LOKAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);   // Tests am eigenen Rechner reden nie mit dem echten Server
const L = (d, e) => (window.LANG || document.documentElement.lang) === 'en' ? e : d, $ = id => document.getElementById(id), jetzt = () => performance.now();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const zufall = n => { let s = ''; for (const x of crypto.getRandomValues(new Uint8Array(n))) s += '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[x & 31]; return s; };   // 5 Bit je Zeichen
const BAU = +((/[?&]v=(\d{8})/.exec((document.currentScript || {}).src || '') || [])[1] || 0);
const spieler = safe(() => JSON.parse(localStorage.getItem('fogwick_player') || 'null'), null);

// Gast: Speicher des Geräts sperren, bevor irgendetwas anderes lädt. Er kann ab hier weder speichern noch löschen (auch keine Einstellungen und Fotos).
if (GAST) {
  const SP = Storage.prototype, fremd = st => { try { return st !== window.localStorage; } catch (e) { return true; } }, set = SP.setItem, del = SP.removeItem, clr = SP.clear;
  SP.setItem = function (k, v) { if (fremd(this)) return set.call(this, k, v); }; SP.removeItem = function (k) { if (fremd(this)) return del.call(this, k); }; SP.clear = function () { if (fremd(this)) return clr.call(this); };
  safe(() => { const op = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n) { if (/^fogwick/.test(n)) throw new Error('Mitbauen'); return op.apply(this, arguments); }; });
  for (const k of ['new', 'mode', 'diff', 'ok', 'slot', 'gast', 'besuch', 'welt', 'einladen' /* 63-ONLINETAB */]) q.delete(k); q.set('kreativ', '1');
  safe(() => history.replaceState(null, '', location.pathname + '?' + q + '#zb=' + hc));
  window.ZGAST = { stand: (B, neu) => gastStand(B, neu), warte: los => gastWarte(los) };
}

// ==================== 2. Prüfen fremder Daten ====================
// Alles, was über die Leitung kommt (und zum Vergleich alles, was hinausgeht), läuft hier durch: nur einfache Werte, begrenzte Längen, keine Zeichen für HTML.
const LANG = { ter: 40000, flR: 200000 }, BOESE = { __proto__: 1, constructor: 1, prototype: 1 };
const text = (s, n) => String(s).slice(0, n).replace(/[<>"`\u0000-\u001f]/g, '').replace(/'/g, '\u2019');
function rein(o, t, k) {
  if (typeof o === 'number') return Number.isFinite(o) ? Math.max(-1e12, Math.min(1e12, o)) : 0;
  if (typeof o === 'string') return text(o, LANG[k] || 300); if (typeof o === 'boolean' || o === null) return o; if (typeof o !== 'object' || (t | 0) > 9) return null;
  if (Array.isArray(o)) return o.slice(0, 6000).map(x => rein(x, (t | 0) + 1));
  const r = {}; let n = 0; for (const s in o) { if (Object.prototype.hasOwnProperty.call(BOESE, s) || s.length > 40 || /[<>"'`&]/.test(s)) continue; if (++n > 6000) break; if (o[s] !== undefined) r[s] = rein(o[s], (t | 0) + 1, s); } return r;
}
const hat = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), ganz = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const imOrt = (x, y) => ganz(x, 0, SIM.MW - 1) && ganz(y, 0, SIM.MH - 1), strom = async (b, S) => new Response(new Blob([b]).stream().pipeThrough(new S('deflate-raw')));
const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 24576) s += btoa(String.fromCharCode.apply(null, a.subarray(i, i + 24576))); return s; };
const packe = async o => b64(new Uint8Array(await (await strom(JSON.stringify(o), CompressionStream)).arrayBuffer()));
async function auspacken(s) {   // höchstens 8 MB ausgepackt, sonst Abbruch
  const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < a.length; i++) a[i] = t.charCodeAt(i);
  const r = new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), T = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > 8e6) { r.cancel(); throw new Error('zu groß'); } T.push(value); } return JSON.parse(await new Blob(T).text());
}

// ==================== 3. Leitung ====================
// Schnittstelle: { senden(o), empfangen(fn), anwesend() → Kennungen der letzten 9 s, stand(fn), zu() }. Zwei Umsetzungen mit denselben Nachrichten (Phoenix 1.0.0):
// online Supabase Realtime Broadcast (nur Weiterleitung, keine Tabelle, nichts wird gespeichert), am eigenen Rechner der Test-Vermittler auf Port 8196.
const NETZ = { supabase: { url: 'wss://kgwlswqagrxzflypexru.supabase.co/realtime/v1/websocket', key: 'sb_publishable_wn14nncvKE1IY0VLTLI7aw_E0PpxJ5Y' /* öffentlicher Schlüssel wie in online-sync.js */ }, lokal: { url: 'ws://127.0.0.1:8196/realtime/v1/websocket', key: 'test' } };
const STUECK = 120000, JE_SEK = 12, VORRAT = 20;   // Zeichen je Stück (Grenze des Servers: 256 KB) · Nachrichten je Sekunde und Seite
function leitung(code, ich) {
  const N = NETZ[LOKAL ? 'lokal' : 'supabase'], topic = 'realtime:zb-' + code, Q = [], gesehen = new Map(), teile = new Map();
  let ws = null, ref = 0, jr = '', da = false, aktiv = true, versuch = 0, hbOffen = 0, vorrat = VORRAT, zuletzt = jetzt(), aufN = () => { }, aufS = () => { }, hbT = 0, qT = 0, reT = 0, gN = 0;
  const L_ = { ich, zahl: { raus: 0, rein: 0, rausB: 0, reinB: 0 }, get da() { return da; } };
  const roh_ = (t, ev, p, j) => { if (ws && ws.readyState === 1) { const s = JSON.stringify({ topic: t, event: ev, payload: p, ref: String(++ref), join_ref: j }); L_.zahl.raus++; L_.zahl.rausB += s.length; ws.send(s); } };
  const status = v => { if (da !== v) { da = v; aufS(v); } };
  function auf() {
    if (!aktiv) return; clearTimeout(reT); let w; try { w = ws = new WebSocket(N.url + '?apikey=' + encodeURIComponent(N.key) + '&vsn=1.0.0'); } catch (e) { return nochmal(); } hbOffen = 0;
    const zeit = setTimeout(() => { if (ws === w && !da) w.close(); }, 10000);
    w.onopen = () => { if (ws !== w) return w.close(); jr = String(ref + 1); roh_(topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: false } }, jr); };
    w.onmessage = e => { if (ws !== w || typeof e.data !== 'string' || e.data.length > 400000) return; L_.zahl.rein++; L_.zahl.reinB += e.data.length; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m || typeof m !== 'object') return;
      if (m.topic === 'phoenix') { hbOffen = 0; return; } if (m.topic !== topic) return; const p = m.payload || {};
      if (m.event === 'phx_reply' && m.ref === jr) { if (p.status === 'ok') { versuch = 0; clearTimeout(zeit); status(true); } else { L_.fehler = text(p.response && p.response.reason || 'Beitritt', 120); w.close(); } }
      else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); else if (m.event === 'system' && p.status === 'error') { L_.fehler = text(p.message || '', 120); versuch = Math.max(versuch, 2); }
      else if (m.event === 'broadcast' && p.event === 'zb') ankunft(p.payload); };
    w.onclose = () => { clearTimeout(zeit); if (ws !== w) return; ws = null; status(false); nochmal(); };
  }
  function nochmal() { if (!aktiv) return; clearTimeout(reT); reT = setTimeout(auf, [500, 1000, 2000, 4000][Math.min(3, versuch++)]); }
  function ankunft(m) {
    if (!m || m.v !== 1 || !/^[2-9A-HJ-NP-Z]{16}$/.test(m.von) || m.von === ich || (m.an && m.an !== ich)) return; gesehen.set(m.von, jetzt()); if (gesehen.size > 20) gesehen.delete(gesehen.keys().next().value);
    if (m.a !== '#') { if (typeof m.a === 'string') aufN(m.von, m.a, rein(m.d)); return; }
    const d = m.d || {}, k = m.von + d.g; if (!ganz(d.m, 1, 60) || !ganz(d.i, 0, d.m - 1) || typeof d.s !== 'string' || d.s.length > STUECK) return;   // große Nachricht in Stücken
    let T = teile.get(k); if (!T) { if (teile.size > 3) teile.delete(teile.keys().next().value); teile.set(k, T = { n: 0, s: [], m: d.m }); } if (T.m !== d.m || T.s[d.i] !== undefined) return; T.s[d.i] = d.s;
    if (++T.n === T.m) { teile.delete(k); auspacken(T.s.join('')).then(o => aktiv && o && typeof o.a === 'string' && aufN(m.von, o.a, rein(o.d))).catch(() => { }); }
  }
  const pump = () => { const t = jetzt(); vorrat = Math.min(VORRAT, vorrat + (t - zuletzt) / 1000 * JE_SEK); zuletzt = t; while (da && Q.length && vorrat >= 1 && ws.bufferedAmount < 500000) { vorrat--; const x = Q.shift(); roh_(topic, 'broadcast', { type: 'broadcast', event: 'zb', payload: x }, jr); } };
  L_.senden = (a, d, an) => { if (!aktiv || !da) return false; if (a === 'z' && Q.length) return false; if (Q.length > 200) Q.splice(0, 100); Q.push({ v: 1, von: ich, an, a, d }); pump(); return true; };   // Zeiger warten nie in der Schlange
  L_.gross = async (a, d, an) => { const s = await packe({ a, d }), g = ++gN + '.' + zufall(4), m = Math.ceil(s.length / STUECK); for (let i = 0; i < m; i++) L_.senden('#', { g, i, m, s: s.slice(i * STUECK, (i + 1) * STUECK) }, an); return { zeichen: s.length, stuecke: m }; };
  L_.empfangen = f => { aufN = f; }; L_.stand = f => { aufS = f; }; L_.anwesend = () => [...gesehen].filter(x => jetzt() - x[1] < 9000).map(x => x[0]); L_.weg = id => gesehen.delete(id);
  L_.zu = () => { if (!aktiv) return; pump(); aktiv = false; clearInterval(hbT); clearInterval(qT); clearTimeout(reT); roh_(topic, 'phx_leave', {}, jr); const w = ws; ws = null; da = false; setTimeout(() => safe(() => w.close()), 200); };
  L_.reiss = ms => { const w = ws; aktiv = false; if (w) w.close(); setTimeout(() => { aktiv = true; versuch = 0; auf(); }, ms); };   // nur für Tests: Leitung weg
  hbT = setInterval(() => { if (!ws || ws.readyState !== 1) return; if (hbOffen) return ws.close(); hbOffen = 1; roh_('phoenix', 'heartbeat', {}); }, 20000); qT = setInterval(pump, 80); auf(); return L_;
}

// ==================== 4. Abbild und Änderungen ====================
let H = null;   // Zugang zu sim.js (Haken dort): schritt, natur, flNeu
const O = {};   // ursprüngliche Bau-Befehle
const FELD = ['t', 'x', 'y', 'v', 'lv', 'r', 'q', 'skin', 'closed', 'betrieb', 'ohneWeg', 'keinWeg', 'eigName', 'nat', 'eigen', 'paechter', 'chefK', 'garden', 'built', 'gOpen', 'schild', 'staff', 'firma', 'pl', 'pn' /* 71-ERTRAG: Pachthöhe und Preis-Marke, damit der Gast dieselben Zahlen zeigt */, 'zi' /* 72-KLEIN: Einnahmen und Unterhalt je Tag, siehe ziVon */], NPRUEF = 14;   // die ersten 14 zählen für die Prüfsumme
// 72-KLEIN: Der Gast bucht nicht. Er bekommt die Tageszahl jedes Gebäudes vom Gastgeber: gerundet, höchstens alle 4 s und nur bei mehr als 4 % Unterschied (spart Nachrichten). Steht nie im Spielstand.
const ziM = new Map(); function ziVon(b) { if (GAST) return b.zi; const t = jetzt(); let m = ziM.get(b.id); if (m && t - m.t < 4000) return m.v; const r = SIM.bRate(b.id), g = v => Math.round(v * 10) / 10, nah = (a, c) => Math.abs(a - c) <= Math.max(0.2, Math.abs(c) * 0.04);
  if (!m) ziM.set(b.id, m = { v: undefined }); m.t = t; if (r && !(m.v && nah(r[0], m.v[0]) && nah(r[1], m.v[1]))) m.v = [g(r[0]), g(r[1])]; return m.v; }
const bauBild = b => { const o = { id: b.id }; for (const f of FELD) if (f === 'zi') { const z = ziVon(b); if (z) o.zi = z; } else if (b[f] !== undefined) o[f] = f === 'firma' && b.firma ? { name: b.firma.name, lv: b.firma.lv, kind: b.firma.kind, owner: b.firma.owner } : b[f]; return rein(o); };
const sigB = b => { const z = [b.id]; for (let i = 0; i < NPRUEF; i++) { const v = b[FELD[i]]; z.push(v === undefined ? '' : typeof v === 'string' ? text(v, 300) : v); } return JSON.stringify(z); };
const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return ((a ^ b >>> 15) >>> 0).toString(36) + ((b ^ a >>> 13) >>> 0).toString(36); };
const gelaende = () => { const t = SIM.terrain; let s = ''; for (let i = 0; i < t.length; i++) s += String.fromCharCode(48 + t[i]); return s; };
const flText = () => { const o = FLAECHE.speichern(null), l = {}; for (const k in o.fl.list) { const f = o.fl.list[k]; l[k] = [f.typ, f.lv, f.hs]; } return { flR: o.flR, fl: o.fl, sig: o.flR + JSON.stringify(l) }; };
const pruefsumme = () => hash(SIM.S.b.map(sigB).sort().join('\n') + '|' + gelaende() + '|' + flText().sig);
const uhr = () => { const S = SIM.S; return KREATIV.echt(() => ({ t: +S.time.toFixed(5), d: S.day, s: document.hidden || G.paused || G.dialogOpen && !zuzweit() ? 0 : KREATIV.laeuft ? 3 : Math.min(3, S.speed || 1), w: [S.rainT, S.wet, S.snowT, S.snow, S.thaw].map(v => +(+v || 0).toFixed(2)), a: Math.round(S.ansehen), h: Math.round(S.herz), g: S.stage, x: document.hidden ? 1 : 0, q: tFrage ? { i: tFrage.id, v: tFrage.v, w: tFrage.w, r: Math.max(0, Math.round(FRAGE_MS - (jetzt() - tFrage.t))) } : 0, m: KREATIV.geld ? +S.gold.toFixed(2) : null, f: S.fs && S.fs.max || 0, /* 69-LEITER: höchster Einwohnerstand */ r: KREATIV.geld ? raten(S.rateT) : null })); };
const raten = o => { const r = {}; for (const k in o || {}) if (Number.isFinite(o[k])) r[k] = +o[k].toFixed(3); return r; };   // 66-GELD
const buch = () => { const L_ = SIM.S.ledger || {}; return { today: raten(L_.today), yesterday: raten(L_.yesterday), month: raten(L_.month), hist: (L_.hist || []).slice(-12).map(h => ({ name: h.name, sum: h.sum, pop: h.pop, herz: h.herz })) }; };
const persSig = p => [p.home || 0, p.unit || 0, p.job || 0, p.pacht || 0].join(',');
const persBild = p => { const o = {}; for (const k in p) if (k[0] !== '_' && !['mod', 'path', 'mem', 'knows', 'visits', 'why', 'rel', 'idle'].includes(k)) o[k] = p[k]; o.rel = {}; return rein(o); };

// ---------- Gastgeber: was hat sich seit der letzten Nachricht geändert? ----------
let alt = null; const rohB = b => { let s = ''; for (const f of FELD) { const v = f === 'zi' ? (ziVon(b) || []).join() : b[f]; s += v === undefined ? '|' : (v && typeof v === 'object' ? [v.name, v.lv, v.kind, v.owner] : v) + '|'; } return s; };   // schneller Vorvergleich: das volle Abbild nur, wenn sich etwas geändert hat
function merken() { alt = { b: new Map(SIM.S.b.map(b => [b.id, JSON.stringify(bauBild(b))])), ter: gelaende(), wa: Object.assign({}, SIM.S.wegA), fl: flText().sig, cut: new Set(Object.keys(SIM.S.cut || {})), p: new Map(SIM.S.people.map(p => [p.id, persSig(p)])), tv: SIM.terVer, ov: SIM.occVer, r: new Map(SIM.S.b.map(b => [b.id, rohB(b)])) }; }
function aenderungen() {
  const S = SIM.S, d = {}, bs = [], da = new Set(); for (const b of S.b) { da.add(b.id); const rb = rohB(b); if (alt.r.get(b.id) === rb) continue; alt.r.set(b.id, rb); const o = bauBild(b), j = JSON.stringify(o); if (alt.b.get(b.id) !== j) { alt.b.set(b.id, j); bs.push(o); } } if (bs.length) d.b = bs;
  const w = []; for (const id of alt.b.keys()) if (!da.has(id)) { w.push(id); alt.b.delete(id); alt.r.delete(id); } if (w.length) d.w = w;
  if (SIM.terVer !== alt.tv) { alt.tv = SIM.terVer; const t = gelaende(), A = S.wegA || {}, l = []; for (let i = 0; i < t.length; i++) if (t[i] !== alt.ter[i] || (A[i] | 0) !== (alt.wa[i] | 0)) l.push([i, t.charCodeAt(i) - 48, A[i] | 0]); alt.ter = t; alt.wa = Object.assign({}, A); if (l.length) d.t = l; }
  if (SIM.occVer !== alt.ov) { alt.ov = SIM.occVer; const f = flText(); if (f.sig !== alt.fl) { alt.fl = f.sig; d.f = { fl: f.fl, flR: f.flR }; } const c = S.cut || {}, n = [], z = []; for (const k in c) if (!alt.cut.has(k)) { n.push(+k); alt.cut.add(k); } for (const k of alt.cut) if (!c[k]) { z.push(+k); alt.cut.delete(k); } if (n.length) d.c = n; if (z.length) d.cz = z; }
  const pn = [], pg = [], pa = [], ids = new Set(); for (const p of S.people) { ids.add(p.id); const s = persSig(p), v = alt.p.get(p.id); if (v === s) continue; if (v === undefined) { if (pn.length >= 25) continue; pn.push(persBild(p)); } else pa.push([p.id].concat(s.split(',').map(Number))); alt.p.set(p.id, s); }
  for (const id of alt.p.keys()) if (!ids.has(id)) { pg.push(id); alt.p.delete(id); } if (pn.length) d.pn = pn; if (pg.length) d.pg = pg; if (pa.length) d.pa = pa; return d;
}
const allesNeu = () => { const S = SIM.S, f = flText(); merken(); return { b: S.b.map(bauBild), ter: alt.ter, wa: Object.assign({}, S.wegA), f: { fl: f.fl, flR: f.flR }, c: Object.keys(S.cut || {}).map(Number), p: S.people.map(p => [p.id].concat(persSig(p).split(',').map(Number))) }; };

// ---------- Gast: Änderungen übernehmen ----------
const flBoxen = () => { const o = {}; for (const id of FLAECHE.liste()) { const f = FLAECHE.get(id); o[id] = JSON.stringify([f.typ, f.lv, f.n, f.box, f.hs]); } return o; };
const bauOk = b => b && hat(SIM.BDEF, b.t) && ganz(b.id, 1, 1e9) && imOrt(b.x, b.y) && (b.lv === undefined || ganz(b.lv, 1, 9)) && (b.q === undefined || ganz(b.q, 0, 3)) && b.x + (SIM.DB({ t: b.t, lv: b.lv || 1 }).w || 1) <= SIM.MW && b.y + (SIM.DB({ t: b.t, lv: b.lv || 1 }).h || 1) <= SIM.MH;
function nimmFlaechen(f) {
  if (!f || typeof f.flR !== 'string' || !f.fl || typeof f.fl !== 'object') return; const S = SIM.S, vor = flBoxen(), F0 = FLAECHE.FL.slice(), l = {}, li = f.fl.list || {}; for (const k in li) if (/^\d+$/.test(k) && li[k] && hat(FLAECHE.FLDEF, li[k].typ)) l[k] = li[k];
  S.flR = f.flR; S.fl = { next: f.fl.next | 0, salt: f.fl.salt, list: l }; FLAECHE.laden(S); const nach = flBoxen(), Z = [], w = SIM.MW, F1 = FLAECHE.FL; for (let i = 0; i < F1.length; i++) if (F1[i] !== F0[i]) Z.push([i % w, (i / w) | 0]);
  for (const o of [vor, nach]) for (const id in o) if (vor[id] !== nach[id]) { const b = JSON.parse(o[id])[3]; Z.push([b[0], b[1]], [b[2], b[3]]); } if (Z.length) H.flNeu(Z);
}
function uebernehmen(d, ganzNeu) {
  const S = SIM.S, w = SIM.MW, by = new Map(S.b.map(b => [b.id, b]));
  if (Array.isArray(d.t)) { const l = d.t.filter(x => Array.isArray(x) && ganz(x[0], 0, w * SIM.MH - 1) && ganz(x[1], 0, 7) && ganz(x[2], 0, 99)).map(x => [x[0] % w, (x[0] / w) | 0, x[1], x[2]]); if (l.length) O.terZurueck(l); }
  if (Array.isArray(d.c) || Array.isArray(d.cz)) H.natur(d.c || [], d.cz || []);
  if (Array.isArray(d.w)) { const l = d.w.map(id => by.get(id)).filter(Boolean); if (l.some(b => b.moving)) safe(() => ui.endPlacing()); if (l.length) { const ids = new Set(l.map(b => b.id)); for (const p of S.people) { if (ids.has(p.job)) p.job = 0; if (ids.has(p.pacht)) p.pacht = 0; } SIM.pDirty(); O.dekoWeg(l); } }
  if (Array.isArray(d.b)) { const neu = []; for (const r of d.b) { if (!bauOk(r)) continue; let b = by.get(r.id); const j = b && JSON.stringify(bauBild(b)); if (!b) { b = { id: r.id, inside: [] }; S.b.push(b); by.set(r.id, b); } else if (j === JSON.stringify(r)) continue;
      for (const f of FELD) if (r[f] === undefined) delete b[f]; else if (f === 'firma') b.firma = r.firma && typeof r.firma === 'object' ? Object.assign({}, b.firma, r.firma) : 0; else b[f] = r[f]; neu.push(b); }
    if (neu.length) { SIM.k3Neu(); const a = window.__BM_AUS; if (ganzNeu || neu.length > 6) window.__BM_AUS = 1; try { for (const b of neu) VIEW.changed('b', b); } finally { window.__BM_AUS = a; } } }
  if (d.f) safe(() => nimmFlaechen(d.f));
  if (Array.isArray(d.pg) && d.pg.length) { const g = new Set(d.pg); for (const p of S.people) if (g.has(p.id)) safe(() => PEOPLE.leave(p)); S.people = S.people.filter(p => !g.has(p.id)); SIM.pDirty(); }
  if (Array.isArray(d.pn)) { const c = safe(() => BESUCH.pruef58({ v: 1, s: { people: d.pn, b: [], ter: '' } }), null), da = new Set(S.people.map(p => p.id)); for (const p of c ? c.s.people : []) { if (da.has(p.id) || S.people.length > 1500) continue; p.loc = 0; p.st = 'out'; p.act = { type: 'warten', until: 0 }; p.x = +p.x || 0; p.y = +p.y || 0; safe(() => { PEOPLE.init(p); S.people.push(p); }); } SIM.pDirty(); }
  if (Array.isArray(d.pa)) { const m = new Map(S.people.map(p => [p.id, p])); for (const a of d.pa) { const p = Array.isArray(a) && m.get(a[0]); if (p) { p.home = a[1] | 0; p.unit = a[2] | 0; p.job = a[3] | 0; p.pacht = a[4] | 0; } } SIM.pDirty(); }
}
function uebernehmenGanz(d) {   // ganzer Aufbau: nur der Unterschied wird angefasst
  if (!d || typeof d.ter !== 'string' || !Array.isArray(d.b)) return; const S = SIM.S, t = gelaende(), A = S.wegA || {}, N = d.wa && typeof d.wa === 'object' ? d.wa : {}, x = {}, l = [], ids = new Set(d.b.map(b => b && b.id));
  if (d.ter.length === t.length) for (let i = 0; i < t.length; i++) { const k = d.ter.charCodeAt(i) - 48; if (d.ter[i] !== t[i] || (N[i] | 0) !== (A[i] | 0)) l.push([i, k, N[i] | 0]); }
  x.t = l; x.w = S.b.filter(b => !ids.has(b.id)).map(b => b.id); x.b = d.b; x.f = d.f; const c = new Set((d.c || []).map(String)); x.c = [...c].filter(k => !S.cut[k]).map(Number); x.cz = Object.keys(S.cut).filter(k => !c.has(k)).map(Number);
  const da = new Set(S.people.map(p => p.id)), pl = Array.isArray(d.p) ? d.p.filter(Array.isArray) : [], soll = new Set(pl.map(p => p[0])); x.pg = [...da].filter(i => !soll.has(i)); x.pa = pl; uebernehmen(x, true);
  const fehlt = pl.filter(p => !da.has(p[0])).map(p => p[0]).slice(0, 100); if (fehlt.length) Z.lt.senden('pw', fehlt, Z.host);
}

// ==================== 5. Gastgeber ====================
const Z = window.ZUSAMMEN = { an: true, gast: GAST, lt: null, code: '', host: '', partner: null, fremd: false, wunschArt: WUNSCHART, /* 66-GELD */ zahl: { befehle: 0, ok: 0, nein: 0, voll: 0, abweichung: 0 } };
const ICHNAME = () => text(LOB && LOB.name /* 64-LOBBY */ || safe(() => player().name, '') || (spieler && spieler.name) || '', 16).trim(), LAUF = zufall(6);
const linkVon = c => (LOKAL ? location.origin + location.pathname : 'https://marcel-harrer.github.io/fogwick/spiel/index.html') + '?zusammen=1#zb=' + c, schoen = c => c.replace(/(.{4})(?=.)/g, '$1-');
const merkS = o => safe(() => o ? sessionStorage.setItem('fogwick_zb', JSON.stringify(o)) : sessionStorage.removeItem('fogwick_zb'));
const merk = () => merkS({ code: Z.code, sich: Z.sich, gast: Z.gastSid, ich: Z.ich, welt: WELT /* 63-ONLINETAB */ });
let hostT = 0, nr = 0, takt = 0, erledigt = new Map(), eimer = 60, eimerT = 0, sichT = 0, gebaut = 0, baubar = null;
async function start(weiter) {
  if (Z.lt || !window.KREATIV || !KREATIV.an) return false; let s = weiter && weiter.sich;
  if (!weiter) { s = await sichern('sitzung').catch(() => 0); if (!s) { meld(L('Die Sicherungskopie ging nicht. Ohne Kopie startet keine Sitzung.', 'The backup copy failed. No session starts without one.')); return false; } }
  Z.code = weiter ? weiter.code : LOB && !LOB.weg ? LOB.code : zufall(24); if (LOB) LOB.weg = 1; /* 64-LOBBY: der Code, den der Freund schon hat, gilt genau für diese eine Sitzung */ Z.sich = s; Z.gastSid = weiter ? weiter.gast : ''; Z.ich = weiter && weiter.ich || zufall(16); merk(); merken(); nr = 0; erledigt = new Map(SIM.S.zbE && SIM.S.zbE.g === Z.gastSid && Array.isArray(SIM.S.zbE.l) ? SIM.S.zbE.l : []); /* 66-GELD */ Z.lt = leitung(Z.code, Z.ich); Z.lt.empfangen(hostHoert); Z.lt.stand(() => { nr && (Z.vollNoetig = 1); mal(); });
  clearInterval(hostT); hostT = setInterval(hostTakt, 500); mal(); return true;
}
function hostHoert(von, a, d) {
  if (a === 'hallo') { d = d || {}; const alter = Z.gastSid && Z.gastSid !== von && Z.lt.anwesend().includes(Z.gastSid); if (alter) return void Z.lt.senden('nein', { g: 'besetzt' }, von); if ((d.bau | 0) !== BAU) return void Z.lt.senden('nein', { g: 'version' }, von);
    if (Z.gastSid !== von) { Z.gastSid = von; erledigt = new Map(); merk(); } Z.partner = { name: text(d.n || '', 16).trim() || L('Gast', 'Guest'), t: jetzt(), da: d.wieder ? 1 : 0 }; zweiPruef(); safe(() => window.SND && SND.play('klick')); mal();
    if (d.wieder) vollSchicken(); else standSchicken(); return; }
  if (von !== Z.gastSid || !Z.partner) return; Z.partner.t = jetzt();
  if (a === 'da') { if (!Z.partner.da) { Z.partner.da = 1; zweiPruef(); weltMerk(Z.partner.name); /* 63-ONLINETAB */ mal(); } } else if (a === 'z') zeigerSoll(d); else if (a === 'voll') vollSchicken(); else if (a === 'b') befehl(d); else if (a === 'tw') { if (d && ganz(d.v, 0, 3)) tempoWunsch('g', d.v); } else if (a === 'ta') { if (d) tempoAntwort(d.i, !!d.ja, 'g'); }   // 67-TEMPO
  else if (a === 'pw' && Array.isArray(d)) { const w = new Set(d.slice(0, 100)), P = SIM.S.people.filter(p => w.has(p.id)); for (let i = 0; i < P.length; i += 25) schicke({ pn: P.slice(i, i + 25).map(persBild) }); }
  else if (a === 'tschuess') { const n = Z.partner.name; Z.partner = null; zweiPruef(n); Z.gastSid = ''; Z.lt.weg(von); merk(); zeigerWeg(); mal(); }
}
const schicke = d => { d.n = ++nr; d.l = LAUF; d.u = uhr(); return Z.lt.senden('d', d, Z.gastSid); };
let standL = 0;
async function standSchicken() {   // Beitritt: Auszug wie beim Stadt-Teilen (keine Geschichte, kein Postfach), ohne Beziehungen
  if (standL && jetzt() - standL < 4000) return; standL = jetzt(); const x = KREATIV.echt(() => { SIM.S.ter = gelaende(); FLAECHE.speichern(SIM.S); const o = BESUCH.auszug58(); merken(); return o; }); if (!x) return; x.n = ICHNAME() || L('Gastgeber', 'Host');
  for (const p of x.s.people) p.rel = {}; for (const k of ['dinge', 'eink', 'bst', 'sl', 'ent', 'el', 'fkal', 'netz', 'zl', 'rumors', 'bauA', 'zbE', 'zwHilf']) delete x.s[k]; if (x.s.fs) x.s.fs = Object.assign({}, x.s.fs, { ziel: '' }); /* 69-LEITER: Ziel gehört jedem selbst */ x.zb = { n: nr, l: LAUF, u: uhr(), F: SIM.S.flags };   // Merker mitschicken: daraus baut das Spiel Hexenhaus, Gleis und besondere Orte (sonst wäre die Karte beim Gast anders)
  Z.partner.da = 0; Z.stand = await Z.lt.gross('stand', x, Z.gastSid);
}
async function vollSchicken() { if (Z.vollL && jetzt() - Z.vollL < 1500) return; Z.vollL = jetzt(); Z.vollNoetig = 0; Z.zahl.voll++; const d = allesNeu(); d.n = ++nr; d.l = LAUF; d.u = uhr(); Z.voll = await Z.lt.gross('ganz', d, Z.gastSid); }
let blauT = 0;
function hostTakt() {
  if (!Z.lt) return; const P = Z.partner; if (P) { const weg = jetzt() - P.t > 9000; if (weg !== !!P.weg) { P.weg = weg; if (weg) zeigerWeg(); zweiPruef(); mal(); } }
  if (tFrage && jetzt() - tFrage.t > FRAGE_MS) { const f = tFrage; tFrage = null; tSag(f.w, 'ab', f.v); }   // 67-TEMPO
  if (gebaut && jetzt() - sichT > 20000) { gebaut = 0; sichT = jetzt(); safe(() => G.save()); }
  if (!P || P.weg || !Z.lt.da) { blauT = 1; if (Z.lt.da && ++takt % 4 === 0) Z.lt.senden('bin', {}); return; } if (blauT || Z.vollNoetig) { blauT = 0; if (P.da) return void vollSchicken(); }
  const t0 = jetzt(), d = aenderungen(); if (++takt % 8 === 0) { d.p = pruefsumme(); if (KREATIV.geld) d.k = buch(); } if (Object.keys(d).length || takt % 2 === 0) { if (JSON.stringify(d).length > 90000) vollSchicken(); else schicke(d); } Z.taktMs = Math.max((Z.taktMs || 0) * 0.98, jetzt() - t0);
}
// ---------- Befehle des Gasts: strenge Prüfung, dann die normalen Spielregeln ----------
const inListe = tp => { if (!baubar) { baubar = new Set(); for (const c of G.CATS) for (const t of c.items) baubar.add(t); } return hat(SIM.BDEF, tp) && (baubar.has(tp) || /^road_(w_[a-z0-9_]+|street|dirt)$/.test(tp)); };
const felder = l => Array.isArray(l) && l.length > 0 && l.length <= 1700 && l.every(z => Array.isArray(z) && imOrt(z[0], z[1])) ? l.map(z => [z[0], z[1]]) : null;
const drehung = r => ganz(r, 0, 3) ? r : 0, haus = id => ganz(id, 1, 1e9) ? SIM.bOf(id) : null, flTyp = t => hat(FLAECHE.FLDEF, t), box = c => imOrt(c.x, c.y) && imOrt(c.x2, c.y2) && Math.abs(c.x - c.x2) < 40 && Math.abs(c.y - c.y2) < 40;
const mitArt = (s, f) => { const W = window.WEGE32, m = W && W.modus; if (W) W.modus = s ? 'selbst' : 'auto'; try { return SIM.mitSelbst(f); } finally { if (W) W.modus = m; } };
function weg(tp, c) { const w = mitArt(c.s, () => SIM.canPlaceWeg(tp, c.x, c.y)); if (!w || !w.ok) return 'belegt'; const eig = w.plan && inListe(c.wt) && /^road_/.test(c.wt) && w.plan.tiles.every(z => SIM.canPaint(c.wt, z[0], z[1])), mb = SIM.movingB;
  if (KREATIV.geld /* 66-GELD: Haus und Weg zusammen prüfen, sonst wäre der Weg bezahlt und das Haus nicht */ && SIM.S.gold < (mb && mb.t === tp ? SIM.moveCost(mb) : SIM.BDEF[tp].cost || 0) + (eig ? w.plan.tiles.reduce((n, z) => n + SIM.paintCost(c.wt, z[0], z[1]), 0) : w.plan ? w.plan.cost : 0)) return 'geld'; if (eig) SIM.malListe(c.wt, w.plan.tiles); return ''; }
const gesperrt = t => !!(window.LEITER && LEITER.lock(t));   // 69-LEITER: der Gastgeber prüft die Freischaltung selbst
const BEF = {   // Antwort '' = erledigt, sonst Grund
  bau(c) { const d = SIM.BDEF[c.t]; if (!inListe(c.t) || !imOrt(c.x, c.y) || d.paint) return 'nein'; if (gesperrt(c.t)) return 'zu'; SIM.setRot(drehung(c.r)); if (d.paintObj || d.fl) return G.place(c.t, c.x, c.y) ? '' : 'belegt'; return weg(c.t, c) || (mitArt(c.s, () => SIM.placeMitWeg(c.t, c.x, c.y)) ? '' : 'belegt'); },
  schieb(c) { const b = haus(c.id); if (!b) return 'fort'; if (!imOrt(c.x, c.y)) return 'nein'; if (!SIM.moveStart(b)) return 'nein'; SIM.setRot(drehung(c.r)); const g = weg(b.t, c); if (g || !mitArt(c.s, () => SIM.moveMitWeg(c.x, c.y))) { SIM.moveCancel(); return 'belegt'; } return ''; },
  abriss(c) { const b = haus(c.id); if (!b) return 'fort'; G.demolish(b); return SIM.S.b.includes(b) ? 'schutz' : ''; },
  mal(c) { const l = felder(c.l); if (!l || !inListe(c.t)) return 'nein'; if (gesperrt(c.t)) return 'zu'; const d = SIM.BDEF[c.t]; if (d.fl || d.flAb || d.dekoAb) return 'nein'; if (d.paintObj) { let n = 0; for (const [x, y] of l) if (G.canPlace(c.t, x, y) && G.place(c.t, x, y)) n++; return n ? '' : 'belegt'; } if (SIM.malListe(c.t, l)) return ''; const f = l.find(z => SIM.canPaint(c.t, z[0], z[1])); return f && SIM.S.gold < SIM.paintCost(c.t, f[0], f[1]) ? 'geld' : 'belegt'; },
  flaeche(c) { if (!flTyp(c.t) || !box(c)) return 'nein'; { const k = Object.keys(SIM.BDEF).find(x => SIM.BDEF[x].fl === c.t && !SIM.BDEF[x].hidden); if (k && gesperrt(k)) return 'zu'; } const l = c.l && felder(c.l), r = SIM.flMalen(c.t, c.x, c.y, c.x2, c.y2, false, l ? new Set(l.map(z => z[1] * SIM.MW + z[0])) : undefined); return r && r.ids && r.ids.length ? '' : KREATIV.geld && r && r.zuTeuer && r.zuTeuer.length ? 'geld' : 'belegt'; },
  flweg(c) { if (!box(c)) return 'nein'; const r = SIM.flAbriss(c.x, c.y, c.x2, c.y2, { id: ganz(c.id, 0, 65535) ? c.id : 0 }); return r && r.felder ? '' : 'fort'; },
  flauf(c) { const f = ganz(c.id, 1, 65535) && FLAECHE.get(c.id); if (!f) return 'fort'; if (ganz(c.lv, 1, 9) && f.lv >= c.lv) return ''; /* 66-GELD: schon auf dieser Stufe, nichts mehr buchen */ return SIM.flAusbau(c.id) ? '' : 'nein'; },
  deko(c) { if (!Array.isArray(c.l) || c.l.length > 1700) return 'nein'; const l = c.l.map(haus).filter(b => b && SIM.DB(b).decor && SIM.DB(b).cat === 'deco' && !SIM.DB(b).fixed && b.t !== 'bahnsteig'); if (!l.length) return 'fort'; SIM.dekoWeg(l); return ''; },
  faell(c) { if (c.id) { const b = haus(c.id); return b && SIM.fellB(b) ? '' : 'fort'; } const o = ganz(c.n, 0, 1e7) && SIM.objs.find(x => x.n === c.n); return o && SIM.fell(o) ? '' : 'fort'; },
  ausbau(c) { const b = haus(c.id); if (!b) return 'fort'; const l = b.lv || 1; if (ganz(c.z, 1, 8) && l >= c.z) return ''; /* 66-GELD */ KREATIV.ausbau(b, ganz(c.z, 1, 9) ? c.z : l + 1); return (b.lv || 1) > l ? '' : 'nein'; },
};
function befehl(c) {
  if (!c || !ganz(c.nr, 1, 1e9)) return; Z.zahl.befehle++; const ant = g => { erledigt.set(c.nr, g); SIM.S.zbE = { g: Z.gastSid, l: [...erledigt].slice(-60) }; /* 66-GELD: gleicher Stand wie die Kasse */ if (erledigt.size > 300) erledigt.delete(erledigt.keys().next().value); Z.zahl[g ? 'nein' : 'ok']++; Z.lt.senden('ok', { nr: c.nr, g }, Z.gastSid); };
  if (erledigt.has(c.nr)) return void Z.lt.senden('ok', { nr: c.nr, g: erledigt.get(c.nr) }, Z.gastSid); if (!hat(BEF, c.k)) return ant('nein');
  const t = jetzt(); eimer = Math.min(60, eimer + (t - eimerT) / 1000 * 15); eimerT = t; if (eimer < 1) return ant('schnell'); eimer--; if (G.dialogOpen && !zuzweit()) return ant('warte');
  const S = SIM.S, hb = SIM.movingB, r0 = SIM.rot, E = KREATIV.einst, st = E.stufe, to = ui.toast; if (hb && c.id === hb.id) return ant('hand'); let g = 'nein'; Z.fremd = true;
  try { if (hb) SIM.moveCancel(); E.stufe = 1; let arm = 0; ui.toast = s => { if (armText(String(s))) arm = 1; }; g = BEF[c.k](c); if (g && arm) g = 'geld'; /* 66-GELD */ } catch (e) { console.warn('58-ZUSAMMEN', c.k, e); g = 'nein'; }
  finally { ui.toast = to; E.stufe = st; if (hb && S.b.includes(hb)) { hb.moving = 1; SIM.k3Neu(); } SIM.setRot(r0); Z.fremd = false; }   // was der Gastgeber gerade in der Hand hat, bleibt in der Hand
  gebaut = 1; if (Z.partner && Z.partner.da && !g) { const d = aenderungen(); if (Object.keys(d).length) schicke(d); } ant(g);
}
const armText = s => [t('notEnough'), ...t('s_no_geldX', { g: '§' }).split('§')].filter(x => x.length > 3).some(x => s.includes(x));   // 66-GELD: Meldung „zu wenig Geld“ aus sim.js
function beenden(still) { if (!Z.lt) return; if (Z.lt.da) Z.lt.senden('ende', {}, undefined); clearInterval(hostT); const l = Z.lt; Z.lt = null; Z.partner = null; zweiPruef(); Z.gastSid = ''; setTimeout(() => l.zu(), 300); merkS(null); zeigerWeg(); safe(() => G.save(true)); mal(); if (!still) meld(L('Gemeinsames Bauen beendet. Deine Stadt ist gespeichert.', 'Building together has ended. Your town is saved.')); }

// ==================== 6. Gast ====================
let gLos = null, gStand = null, gLauf = false, gN = 0, gL = '', gWart = [], bNr = Math.floor(Date.now() / 100) % 9e8 /* 66-GELD: nach dem Neuladen nie eine schon benutzte Nummer */, gRoh = null, offen = new Map(), gTaktT = 0, wegSeit = 0, falsch = 0, vollT = 0, gName = '', U = null, bereit = false, puffer = [];
const SID = () => { let s = safe(() => sessionStorage.getItem('fogwick_zb_sid'), ''); if (!/^[2-9A-HJ-NP-Z]{16}$/.test(s || '')) { s = zufall(16); safe(() => sessionStorage.setItem('fogwick_zb_sid', s)); } return s; };
function gastWarte(los) { if (bereit) return false; if (!gLos) { gLos = los; css(); if (LOB) gleichRein(LOB.name); /* 64-LOBBY */ else beitritt(); } return true; }   // aus sim.js, G.start: erst starten, wenn die Stadt da ist
function gastStand(B, neu) { const s = gStand.s; gStand = null; s.b = s.b.filter(b => hat(B, b.t) && ganz(b.id, 1, 1e9) && ganz(b.x, 0, SIM.MW - 1) && ganz(b.y, 0, SIM.MH - 1)); for (const k in neu) if (s[k] == null) s[k] = neu[k]; s.speed = 1; if (!s.cut || typeof s.cut !== 'object') s.cut = {}; return s; }
function verbinden(name) {
  gName = name; Z.lt = leitung(hc, SID()); Z.lt.empfangen(gastHoert); wegSeit = jetzt(); const hallo = () => Z.lt && Z.lt.da && Z.lt.senden('hallo', { n: gName, bau: BAU, wieder: gLauf ? 1 : 0 }, Z.host || undefined); Z.hallo = hallo;
  Z.lt.stand(da => { if (da) hallo(); }); clearInterval(gTaktT); gTaktT = setInterval(gastTakt, 1000);
}
function gastHoert(von, a, d) {
  if (Z.host && von !== Z.host) return; d = d || {}; if (a === 'nein' && !gLauf) return void beitritt(d.g === 'version' ? L('Ihr habt verschiedene Fassungen des Spiels. Ladet beide die Seite neu.', 'You are on different versions of the game. Both please reload the page.') : L('Da baut schon jemand mit. Es geht nur zu zweit.', 'Someone is already building along. It only works for two.'), true);
  if (a === 'stand' && !gLauf && !gStand) { const z = d.zb || {}, c = safe(() => BESUCH.pruef58(d), null); if (!c || typeof c.s.ter !== 'string' || !c.s.b.length) return void beitritt(L('Die Stadt kam nicht heil an. Versuch es noch einmal.', 'The town did not arrive intact. Please try again.'), true);
    if (z.F && typeof z.F === 'object') c.s.flags = Object.assign(z.F, { free: 1 }); Z.host = von; Z.hostName = c.n; gStand = c; gN = z.n | 0; gL = String(z.l || ''); U = z.u; wegSeit = 0; const T = $('zb-lt'); if (T) T.textContent = L('Die Stadt wird aufgebaut …', 'Setting up the town …'); return void setTimeout(gastBoot, 60); }
  if (a === 'bin' && !gStand) return void Z.hallo();
  if (von !== Z.host) return; wegSeit = 0; if (a === 'ende') return gastEnde();
  if (a === 'z') return zeigerSoll(d); if (a === 'tm') { if (typeof d.k === 'string' && ganz(d.v | 0, 0, 1e9)) tZeig(d.k, d.v | 0); return; } /* 67-TEMPO */ if (a === 'ok') { const o = offen.get(d.nr); offen.delete(d.nr); if (o && d.g) grund(d.g); return; }
  if (a === 'd' || a === 'ganz') { if (!gLauf) { gWart.push([a, d]); if (gWart.length > 400) gWart.shift(); } else nimm(a, d); }
}
const verlang = () => { if (jetzt() - vollT > 2500 && Z.lt) { vollT = jetzt(); Z.lt.senden('voll', {}, Z.host); } };
function nimm(a, d) {
  if (!ganz(d.n, 0, 1e9)) return; if (a === 'ganz') { gN = d.n; gL = d.l; try { uebernehmenGanz(d); } catch (e) { console.warn('58-ZUSAMMEN', e); } uhrSoll(d.u); for (const x of puffer.splice(0)) if (x.l === gL && x.n > gN) nimm('d', x); return; }   // Änderungen, die den ganzen Aufbau überholt haben, danach anwenden
  if (d.l !== gL || d.n > gN + 1) { puffer.push(d); if (puffer.length > 60) puffer.shift(); return verlang(); } if (d.n <= gN) return; gN = d.n; try { uebernehmen(d); } catch (e) { console.warn('58-ZUSAMMEN', e); verlang(); } uhrSoll(d.u); if (d.k && typeof d.k === 'object' && KREATIV.geld) buchSoll(d.k);
  if (d.p) { if (pruefsumme() === d.p) falsch = 0; else { Z.zahl.abweichung++; if (++falsch < 4 || falsch % 8 === 0) verlang(); } }
}
function uhrSoll(u) { if (!u || typeof u !== 'object') return; U = u; const S = SIM.S; if (ganz(u.d, 0, 1e6)) S.day = u.d; let dt = (+u.t || 0) - S.time; if (dt > 0.5) dt -= 1; else if (dt < -0.5) dt += 1; if (Math.abs(dt) > 0.02) { S.time = Math.max(0, Math.min(0.99999, +u.t || 0)); S.tickOfDay = Math.floor(S.time * SIM.TPD); } else S.time = (S.time + dt * 0.3 + 1) % 1;
  if (Array.isArray(u.w)) [S.rainT, S.wet, S.snowT, S.snow, S.thaw] = u.w.map(v => +v || 0); S.ansehen = S.fame = +u.a || 0; S.herz = +u.h || 0; if (ganz(u.g, 0, 20)) S.stage = u.g; if (window.LEITER && ganz(u.f, 1, 99999)) LEITER.hoch(u.f); /* 69-LEITER */ if (KREATIV.geld) { if (Number.isFinite(u.m)) S.gold = u.m; if (u.r && typeof u.r === 'object') S.rateT = Object.assign({ rent: 0, biz: 0, pacht: 0, foer: 0, sale: 0, up: 0 }, raten(u.r)); }   // 66-GELD
  const v = ganz(u.s, 0, 3) ? u.s : 1; if (gRoh) { gRoh.call(G, v); if (!v && !(S.speed > 0)) S.speed = 1; } else S.speed = v; tFrageSoll(u.q); }
function buchSoll(k) { const L_ = SIM.S.ledger || (SIM.S.ledger = {}); for (const f of ['today', 'yesterday', 'month']) L_[f] = raten(k[f]); L_.hist = (Array.isArray(k.hist) ? k.hist : []).slice(-12).filter(h => h && typeof h === 'object').map(h => ({ name: text(h.name || '', 40), sum: +h.sum || 0, pop: +h.pop || 0, herz: +h.herz || 0 })); }   // 66-GELD: Kassen-Fenster beim Gast
function gastBoot() {
  if (document.readyState !== 'complete') return void setTimeout(gastBoot, 100);
  bereit = true; const los = gLos; gLos = null; try { los(); } catch (e) { console.error(e); return beitritt(L('Die Stadt konnte nicht geöffnet werden.', 'The town could not be opened.'), true); }
  SIM.step = d => { if (SIM.S.speed) H.schritt(d); }; gRoh = G.setSpeed; if (G.paused) safe(() => gRoh.call(G, 1)); G.setSpeed = tKnopf;   // 67-TEMPO: Knöpfe und Leertaste fragen beim Gastgeber an
  gLauf = true; document.body.classList.add('zb-gast'); uhrSoll(U); for (const [a, d] of gWart.splice(0)) nimm(a, d); vollT = 0; verlang(); Z.lt.senden('da', {}, Z.host); kZu(); mal();
}
function gastTakt() {
  if (!Z.lt) return; const l = Z.lt; if (!gLauf) { if (!gStand && jetzt() - wegSeit > (LOB ? 150000 : 45000) /* 64-LOBBY: der Gastgeber macht die Welt gerade erst auf */) beitritt(L('Niemand da. Ist die Sitzung beim Gastgeber offen?', 'Nobody there. Is the session open on the host’s side?'), true); else if (!gStand && (gastTakt.n = (gastTakt.n | 0) + 1) % 6 === 0) Z.hallo(); return; }
  if (l.da) l.senden('da', {}, Z.host); const still = !l.da || !l.anwesend().includes(Z.host); if (still && !Z.weg) { Z.weg = jetzt(); zeigerWeg(); tFrage = null; SIM.S.speed = 0; } else if (!still && Z.weg) { Z.weg = 0; Z.hallo(); }
  if (Z.weg && jetzt() - Z.weg > 60000 && !Z.verloren) { Z.verloren = 1; l.zu(); Z.lt = null; clearInterval(gTaktT); verlorenKarte(); }
  for (const [n, o] of offen) if (jetzt() - o.t > 3000) { if (o.v++ > 2) { offen.delete(n); if (!Z.weg) grund('warte'); } else { o.t = jetzt(); l.senden('b', o.c, Z.host); } } mal();
}
const frei_ = () => { let g = SIM.S.gold; if (KREATIV.geld) for (const o of offen.values()) g -= o.c._g || 0; return g; };   // 66-GELD: Kasse ohne das, was gerade unterwegs ist
const teuer = g => { if (!KREATIV.geld || frei_() >= g) return false; meld(t('s_no_geldX', { g: Math.ceil(g - frei_()) })); return true; };
function schickB(c) { if (!gLauf || !Z.lt || Z.weg) { grund('leitung'); return false; } c.nr = ++bNr; offen.set(c.nr, { c, t: jetzt(), v: 0 }); Z.lt.senden('b', c, Z.host); return true; }
const grund = g => { const n = Z.hostName || ''; meld(({ zu: L('Das ist noch nicht freigeschaltet.', 'That is not unlocked yet.') /* 69-LEITER */, geld: L('In der Stadtkasse ist dafür zu wenig Geld.', 'There is not enough money in the town treasury for that.') /* 66-GELD */, belegt: L('Da geht es nicht mehr. ' + n + ' war wohl schneller.', 'Not possible there any more. ' + n + ' was probably faster.'), fort: L('Das ist schon weg.', 'That is already gone.'), schutz: L('Das bleibt stehen.', 'That has to stay.'), hand: L(n + ' versetzt das gerade.', n + ' is moving that right now.'), schnell: L('Kurz warten, das war sehr viel auf einmal.', 'One moment, that was a lot at once.'), warte: L(n + ' ist gerade in einem Fenster. Gleich noch einmal probieren.', n + ' has a window open. Try again in a moment.'), leitung: L('Gerade keine Verbindung.', 'No connection right now.') })[g] || L('Das geht hier nicht.', 'That does not work here.')); };
function gastEnde() { if (Z.lt) { Z.lt.zu(); Z.lt = null; } clearInterval(gTaktT); SIM.S && (SIM.S.speed = 0); zeigerWeg(); mal(); karte('<h3>' + esc(L('Feierabend!', 'That’s it for today!')) + '</h3><p>' + esc(L((Z.hostName || 'Der Gastgeber') + ' hat das gemeinsame Bauen beendet. Alles, was du gebaut hast, steht jetzt in der Stadt.', (Z.hostName || 'The host') + ' has ended the session. Everything you built now stands in the town.')) + '</p><div class="zb-r"><button class="pri" data-z="heim">' + esc(L('Zum Hauptmenü', 'Main menu')) + '</button></div>', true); }
function verlorenKarte() { karte('<h3>' + esc(L('Verbindung verloren', 'Connection lost')) + '</h3><p>' + esc(L('Seit einer Minute kommt nichts mehr an. Was ihr gebaut habt, ist beim Gastgeber sicher.', 'Nothing has arrived for a minute. What you built is safe with the host.')) + '</p><div class="zb-r"><button class="ghost" data-z="heim">' + esc(L('Zum Hauptmenü', 'Main menu')) + '</button><button class="pri" data-z="neu">' + esc(L('Nochmal verbinden', 'Reconnect')) + '</button></div>', true); }

// ---------- Haken aus sim.js: gleich nach dem Anlegen von SIM und G, bevor andere Dateien sich die Bau-Befehle merken ----------
Z.sim = (S, G_, h) => {
  H = h; for (const k of ['terZurueck', 'dekoWeg']) O[k] = S[k]; if (!GAST) return;
  const nix = () => false, nur = () => { meld(L('Das kann nur ' + (Z.hostName || 'der Gastgeber') + '.', 'Only ' + (Z.hostName || 'the host') + ' can do that.')); return false; };
  for (const k of ['save', 'reset', '_tick', 'boot']) if (k !== 'boot') G_[k] = nix; S.save = nix; if (window.FWSPEICHER) FWSPEICHER.schreiben = nix;   // der Gast speichert nie
  for (const k of ['chefSetzen', 'chefWeg', 'firmaGratis', 'firmaUp', 'firmaBuy', 'jobSetzen', 'takeLoan', 'repayLoan', 'setBankRate', 'fixRoad', 'flHs', 'selbstPacht', 'setzeLeute', 'buyLand']) S[k] = nur;
  for (const k of ['setBetrieb', 'setRent', 'renovate', 'setTax', 'setPolicy', 'startFest', 'expand', 'acceptImmigrant', 'rejectImmigrant', 'acceptGroup', 'rejectGroup', 'acceptQueue', 'helpPerson']) G_[k] = nur;
  for (const k of ['dekoZurueck', 'flZurueck', 'terZurueck', 'geldBuchen', 'bToObj']) S[k] = nix;
  const wt = () => { const id = safe(() => WEGE32.wahlKey(), ''); return id === 'asphalt' ? 'road_street' : id === 'feldweg' ? 'road_dirt' : id ? 'road_w_' + id : ''; };
  const setzen = (tp, x, y) => { const b = S.movingB, mv = b && b.t === tp; if (!mv && gesperrt(tp)) { meld(t(LEITER.lock(tp))); return false; } /* 69-LEITER */ const w = S.canPlaceWeg(tp, x, y), d = S.BDEF[tp]; if (!(d.paintObj || d.fl ? S.canPlace(tp, x, y) : w.ok)) { meld(t(w.grund || 'cantPlace')); return false; }
    const kst = (mv ? S.moveCost(b) : d.cost || 0) + (w.plan ? w.plan.cost : 0); if (teuer(kst)) return false;   // 66-GELD
    const ok = schickB(mv ? { k: 'schieb', id: b.id, x, y, r: S.rot, s: w.selbst ? 1 : 0, wt: wt(), _g: kst } : { k: 'bau', t: tp, x, y, r: S.rot, s: w.selbst ? 1 : 0, wt: wt(), _g: kst }); if (!ok) return false; if (mv) { S.moveCancel(); setTimeout(() => safe(() => ui.endPlacing()), 0); } else safe(() => S.sfx('tick')); return true; };
  G_.setTax = k => { nur(); return S.S.tax[k]; };   // 66-GELD
  G_.place = S.placeMitWeg = setzen; S.moveTo = S.moveMitWeg = (x, y) => !!S.movingB && setzen(S.movingB.t, x, y);
  let sam = null; S.paint = G_.paint = (tp, x, y) => { if (!S.canPaint(tp, x, y)) return false; if (!sam) { sam = new Map(); Promise.resolve().then(() => { const m = sam; sam = null; for (const [t_, l] of m) S.malListe(t_, l); }); } if (!sam.has(tp)) sam.set(tp, []); sam.get(tp).push([x, y]); return true; };   // Linie: kommt Feld für Feld, geht als eine Nachricht hinaus
  S.malListe = (tp, l) => { for (let i = 0; i < l.length; i += 1600) schickB({ k: 'mal', t: tp, l: l.slice(i, i + 1600) }); return 0; };
  S.dekoWeg = l => { schickB({ k: 'deko', l: l.map(b => b.id) }); return 0; };
  { const m = S.flMalen; S.flMalen = function (tp, x, y, x2, y2, nurP, nurF) { if (nurP) return m.apply(this, arguments); const w = S.MW; schickB({ k: 'flaeche', t: tp, x, y, x2, y2, l: nurF ? [...nurF].map(i => [i % w, (i / w) | 0]) : undefined }); return null; }; }
  { const a = S.flAbriss; S.flAbriss = function (x, y, x2, y2, o) { if (o && o.nurPruefen) return a.apply(this, arguments); schickB({ k: 'flweg', x, y, x2, y2, id: o && o.id || 0 }); return null; }; }
  S.flSetzen = nix; S.flAusbau = id => { const f = FLAECHE.get(id); schickB({ k: 'flauf', id, lv: f ? f.lv + 1 : 0 }); return false; }; S.upgrade = b => { schickB({ k: 'ausbau', id: b.id, z: (b.lv || 1) + 1 }); return false; };   // 66-GELD: Ziel-Stufe mitschicken, eine Wiederholung baut (und kostet) nichts
  G_.demolish = b => { if (S.DB(b).fixed) return meld(t('s_fixed')); schickB({ k: 'abriss', id: b.id }); setTimeout(() => safe(() => ui.close()), 0); };
  S.fell = o => schickB({ k: 'faell', n: o.n }) && 0; S.fellB = b => schickB({ k: 'faell', id: b.id }) && 0; S.objToB = () => { meld(L('Wilde Bäume versetzt nur ' + (Z.hostName || 'der Gastgeber') + '. Fällen geht.', 'Only ' + (Z.hostName || 'the host') + ' can move wild trees. Felling works.')); return null; };
};
function gastFertig() {   // nach allen Dateien: Gebäude-Fenster zeigt dem Gast nur, was er darf
  const i0 = G.buildingInfo; G.buildingInfo = function (b) { const I = i0.apply(this, arguments); safe(() => { const B = typeof b === 'object' && b.t ? b : SIM.bOf(b && b.id || b); if (!I || !I.actions) return; I.actions = I.actions.filter(a => ['move', 'up', 'krvoll'].includes(a.id)); for (const a of I.actions) if (a.id !== 'move') a.fn = () => { if (a.id === 'up' && teuer(+a.cost || 0)) return; schickB({ k: 'ausbau', id: B.id, z: a.id === 'up' ? (B.lv || 1) + 1 : 9 }); }; }); return I; };
}

// ==================== 7. Sicherungen (eigene Datenbank im Browser, damit der Spielspeicher nicht voll wird) ====================
const db = () => new Promise((ok, no) => { const r = indexedDB.open('fogwick_zusammen' + (WELT ? '_w' + WELT : '') /* 63-ONLINETAB: jede Welt hat ihre eigenen Kopien */, 1); r.onupgradeneeded = () => r.result.createObjectStore('sich', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tat = async (art, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('sich', art), r = f(t.objectStore('sich')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
async function sichern(grund_) {   // Stand sofort schreiben, Text unverändert kopieren, zurücklesen und vergleichen → Kennung oder 0
  G.save(true); const raw = localStorage.getItem('fogwick_v1'); if (!raw || !safe(() => FWSPEICHER.lesen(raw).b.length, 0)) return 0; const id = Date.now(), S = SIM.S; await tat('readwrite', s => s.put({ id, grund: grund_, tag: S.day, pop: S.people.length, haeuser: S.b.length, raw })); const z = await tat('readonly', s => s.get(id)); if (!z || z.raw !== raw) return 0;
  const l = (await tat('readonly', s => s.getAllKeys())).sort((a, b) => a - b); for (const k of l.slice(0, Math.max(0, l.length - 6))) if (k !== Z.sich) await tat('readwrite', s => s.delete(k)); return id;
}
const sicherungen = async () => (await tat('readonly', s => s.getAll())).map(x => ({ id: x.id, grund: x.grund, tag: x.tag, pop: x.pop, haeuser: x.haeuser, len: x.raw.length })).sort((a, b) => b.id - a.id);
async function zurueck(id) {   // der jetzige Stand wird vorher selbst zur Kopie; geht das nicht, passiert nichts
  const x = await tat('readonly', s => s.get(id)).catch(() => null); if (!x || !safe(() => FWSPEICHER.lesen(x.raw).b.length, 0)) return false; const j = await sichern('vorher').catch(() => 0); if (!j) { meld(L('Der jetzige Stand ließ sich nicht kopieren. Es bleibt alles, wie es ist.', 'The current state could not be copied. Everything stays as it is.')); return false; }
  beenden(true); const jz = localStorage.getItem('fogwick_v1'); FWSPEICHER.abbrechen(); FWSPEICHER.schreiben = () => false; try { localStorage.setItem('fogwick_v1', x.raw); } catch (e) { /* unten geprüft */ } if (localStorage.getItem('fogwick_v1') !== x.raw) safe(() => localStorage.setItem('fogwick_v1', jz)); setTimeout(() => location.reload(), 500); return true;
}

// ==================== 8. Zeiger des anderen ====================
const HAND = ['kk............', 'kwk...........', 'kwwk..........', 'kwwwk.........', 'kwwwwk........', 'kwccwwk.......', 'kwcccwwk......', 'kwccccwwk.....', 'kwcccccwwk....', 'kwccccckkkk...', 'kwcckccwk.....', 'kwwk.kccwk....', 'kwk..kccwk....', 'kk....kccwk...', '......kwwwk...', '.......kkk....'];
let zEl = null, zS = null, zI = null, zT = 0, zR = 0, mein = null, meinS = '';
function zeigerSoll(d) { if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.y)) return; const m = SIM.MW + 20; zS = [Math.max(-20, Math.min(m, d.x)), Math.max(-20, Math.min(m, d.y))]; zT = jetzt(); if (!zI) zI = zS.slice(); if (!zR) zR = requestAnimationFrame(zMal); }
function zeigerWeg() { zS = zI = null; if (zEl) zEl.hidden = true; }
function zMal() {
  zR = 0; if (!zS) return; const alt_ = jetzt() - zT; if (!zEl) { css(); zEl = document.createElement('div'); zEl.id = 'zb-zeiger'; const c = document.createElement('canvas'); c.width = 14; c.height = 16; const x = c.getContext('2d'), P = { k: '#3b2010', w: '#fffaf0', c: GAST ? '#ffd24a' : '#5ac8b4' }; HAND.forEach((r, j) => { for (let i = 0; i < 14; i++) if (P[r[i]]) { x.fillStyle = P[r[i]]; x.fillRect(i, j, 1, 1); } }); zEl.append(c, document.createElement('b')); document.body.appendChild(zEl); }
  for (const i of [0, 1]) zI[i] += (zS[i] - zI[i]) * 0.25; const p = G.clientOf(zI[0] * 16, zI[1] * 16, 0), n = GAST ? Z.hostName : Z.partner && Z.partner.name, raus = p[0] < 0 || p[1] < 0 || p[0] > innerWidth || p[1] > innerHeight; const b = zEl.lastChild; if (b.textContent !== (n || '')) b.textContent = n || '';
  zEl.hidden = raus || alt_ > 60000; zEl.style.opacity = alt_ > 12000 ? 0.45 : 1; zEl.classList.toggle('li', p[0] > innerWidth - 150); zEl.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)'; zR = requestAnimationFrame(zMal);
}
for (const ev of ['pointermove', 'pointerdown']) addEventListener(ev, e => { if (Z.lt && e.target && e.target.id === 'game') mein = [e.clientX, e.clientY]; }, { capture: true, passive: true });
setInterval(() => { if (!Z.lt || !mein || !window.G || !G.view || (GAST ? !gLauf || Z.weg : !Z.partner || Z.partner.weg)) return; const v = G.view, sx = mein[0] / v.SCALE + v.cam.x - v.OX, sy = mein[1] / v.SCALE + v.cam.y - v.OY, x = +((sy + sx / 2) / 16).toFixed(2), y = +((sy - sx / 2) / 16).toFixed(2), s = x + ',' + y; if (s === meinS) return; if (Z.lt.senden('z', { x, y }, GAST ? Z.host : Z.gastSid)) meinS = s; }, 220);

// ==================== 9. Oberfläche ====================
const meld = s => safe(() => { css(); let m = $('zb-meld'); if (!m) { m = document.createElement('div'); m.id = 'zb-meld'; m.setAttribute('role', 'status'); document.body.appendChild(m); } m.textContent = s; m.classList.add('an'); clearTimeout(meld.t); meld.t = setTimeout(() => m.classList.remove('an'), 3600); });
const ZWEI = ['................', '...hhh....ggg...', '..hhhhh..ggggg..', '..hsssh..gsssg..', '..sssss..sssss..', '...sss....sss...', '..rrrrr..bbbbb..', '.rrrrrrrbbbbbbb.', '.srrrrrssbbbbbs.', '..rrrrr..bbbbb..', '..rrrrr..bbbbb..', '..dd.dd..dd.dd..', '..dd.dd..dd.dd..', '.kkkkkkkkkkkkkk.', '.kyykyykyykyykk.', '.kkkkkkkkkkkkkk.'];
let zwei = ''; Z.bild = () => { if (!zwei) { const c = document.createElement('canvas'), P = { h: '#7a4a1c', g: '#c2452f', s: '#f0c090', r: '#5a8ac8', b: '#6f9a45', d: '#5a3010', k: '#8a5228', y: '#ffd24a' }; c.width = c.height = 16; const x = c.getContext('2d'); ZWEI.forEach((r, j) => { for (let i = 0; i < 16; i++) if (P[r[i]]) { x.fillStyle = P[r[i]]; x.fillRect(i, j, 1, 1); } }); zwei = c.toDataURL(); } return '<img src="' + zwei + '" alt="">'; };
Z.knopf = knopf => GAST ? '' : '<div class="kr-r">' + knopf('zusammen', Z.bild() + '<small>' + L('Zusammen bauen', 'Build together') + '</small>', !!Z.lt) + '</div>';   // aus kreativ.js, Reiter „Leute“
function css() {
  if ($('zb-css')) return; const s = document.createElement('style'); s.id = 'zb-css'; const pap = 'background:linear-gradient(#f7e8c4,#f1dcab);border:3px solid #8a5228;color:#3a2410;box-shadow:0 0 0 2px #5a3010,inset 0 2px 0 #fff6dc,0 4px 0 1px rgba(45,22,6,.4)';
  s.textContent = '#zb-decke{position:fixed;inset:0;z-index:99995;display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box;background:rgba(20,12,6,.55)}#zb-decke.dicht{background:linear-gradient(#2b2350,#4d2f68 38%,#8d4f7c 66%,#e0896f 84%,#e9a57c)}'
    + '#zb-karte{' + pap + ';border-radius:14px;padding:12px 14px;width:100%;max-width:460px;max-height:100%;overflow:auto;box-sizing:border-box;position:relative;font-family:inherit;touch-action:pan-y}#zb-karte h3{margin:0 44px 6px 0;min-height:36px;display:flex;align-items:center;font-size:22px;line-height:1.1;font-weight:400;color:#7a4a10}#zb-karte h4{margin:10px 0 4px;font-size:15px;font-weight:400;color:#8a5228;border-bottom:2px dashed rgba(138,82,40,.35);padding-bottom:2px}#zb-karte p{margin:4px 0 6px;font-size:15px;line-height:1.3}#zb-karte p.k{font-size:13px;color:#6b4a24}'
    + '#zb-karte input{display:block;width:100%;box-sizing:border-box;min-height:44px;padding:6px 10px;font:inherit;font-size:16px;color:#3a2410;background:#fffaf0;border:2px solid #c9a46a;border-radius:8px;user-select:text;-webkit-user-select:text}#zb-karte button{min-height:44px;font-family:inherit;font-size:16px;line-height:1.1;white-space:normal}#zb-karte .zb-r{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}#zb-karte .zb-r button{flex:1 1 130px}#zb-karte .zb-x{position:absolute;right:8px;top:8px;width:42px;min-height:40px;padding:0;font-size:20px}'
    + '#zb-karte .zb-s{display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(138,82,40,.25);font-size:14px}#zb-karte .zb-s span{flex:1;min-width:0}#zb-karte .zb-s small{display:block;font-size:12px;color:#6b4a24}#zb-karte .zb-s button{flex:none;font-size:14px;max-width:150px}.zb-p{display:inline-block;width:10px;height:10px;border-radius:50%;background:#4e9a3a;box-shadow:0 0 0 2px #3b2010;margin:0 8px 0 3px;flex:none}.zb-p.w{background:#e0a02a}.zb-p.a{background:#9a8a78}'
    + '#zb-pille{' + pap + ';position:fixed;z-index:8;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 62px);max-width:calc(100vw - 24px);box-sizing:border-box;border-radius:10px;padding:2px 10px 2px 8px;min-height:40px;display:flex;align-items:center;font-family:inherit;font-size:15px;line-height:1.1;text-align:left;cursor:pointer}#zb-pille span{overflow:hidden;text-overflow:ellipsis}body.dlg-open #zb-pille,body.kr-weg #zb-pille{display:none}body.zb-gast #kr,body.zb-gast #kr *,body.zb-gast #newg,body.zb-gast #kslot,body.zb-gast #kqm,body.zb-gast #kbes,body.zb-gast #kdev{display:none!important}'
    + 'body.zb-te-an #hpause.on::after{display:none}body.zb-te-hoch.zb-te-an #toasts{top:var(--zbte)!important}body.zb-te-hoch.zb-te-an #zb-meld{top:max(calc(env(safe-area-inset-top) + 112px),var(--zbte))}#zb-te{position:fixed;z-index:99990;left:8px;top:64px;width:max-content;display:flex;flex-direction:column;align-items:flex-end;gap:7px;max-width:calc(100vw - 16px);font-family:inherit}#zb-te[hidden]{display:none}#zb-te .zb-t{' + pap + ';border-radius:10px;box-sizing:border-box;font-size:15px;line-height:1.2}#zb-te button{min-height:44px;font-family:inherit;line-height:1.05}'
    + '#zb-te .zb-tp{display:flex;gap:5px;padding:5px}#zb-te .zb-tp button{min-width:50px;padding:2px 6px;font-size:18px;display:flex;flex-direction:column;align-items:center;justify-content:center}#zb-te .zb-tp small{font-size:12px}#zb-te .zb-tp .war{border-style:dashed}#zb-te .zb-tk{width:228px;max-width:100%;padding:7px 9px 8px}#zb-te .zb-tk p{margin:0;display:flex;align-items:center;gap:8px}#zb-te .zb-tk p span{min-width:0;overflow-wrap:anywhere}#zb-te .zb-tz{height:6px;margin:6px 0;border-radius:3px;background:#e0c890;overflow:hidden}#zb-te .zb-tz i{display:block;height:100%;width:100%;background:#d99a2b;transition:width .3s linear}#zb-te .zb-tk b{display:none;font-weight:400;white-space:nowrap}#zb-te.eng .zb-tk{width:max-content;display:flex;align-items:center;gap:6px;padding:0 3px 0 7px}#zb-te.eng .zb-tk p span,#zb-te.eng .zb-tz{display:none}#zb-te.eng .zb-tk b{display:flex}#zb-te .zb-tk u{text-decoration:none;max-width:92px;overflow:hidden;text-overflow:ellipsis}#zb-te.eng .zb-tr button{min-width:52px}#zb-te .zb-tr{display:flex;gap:7px}#zb-te .zb-tr button{flex:1;font-size:16px;padding:2px 6px}'
    + '#zb-te .zb-tw{display:flex;align-items:center;gap:8px;padding:3px 4px 3px 9px;max-width:270px}#zb-te .zb-tw span{min-width:0;overflow-wrap:anywhere}#zb-te .zb-tw img{image-rendering:pixelated;flex:none}#zb-te .zb-tw button{width:44px;padding:0;font-size:20px;flex:none}#zb-te .zb-tn{padding:7px 11px;max-width:260px;pointer-events:none}'   /* 67-TEMPO */
    + '#zb-meld{' + pap + ';position:fixed;z-index:99996;left:50%;top:calc(env(safe-area-inset-top) + 112px);transform:translate(-50%,-8px);max-width:min(92vw,420px);box-sizing:border-box;border-radius:10px;padding:7px 14px;font-size:15px;line-height:1.25;text-align:center;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s}#zb-meld.an{opacity:1;transform:translate(-50%,0)}'
    + '#zb-zeiger{position:fixed;left:0;top:0;z-index:6;pointer-events:none;will-change:transform}#zb-zeiger[hidden]{display:none}#zb-zeiger canvas{display:block;width:28px;height:32px;image-rendering:pixelated}#zb-zeiger b{position:absolute;left:24px;top:22px;font-weight:400;font-size:14px;line-height:1;white-space:nowrap;padding:4px 7px;border-radius:7px;border:2px solid #3b2010;background:' + (GAST ? '#ffd24a' : '#5ac8b4') + ';color:#2a1606}#zb-zeiger.li b{left:auto;right:20px}';
  document.head.appendChild(s);
}
let klickF = null;
function karte(html, dicht) { css(); let d = $('zb-decke'); if (!d) { d = document.createElement('div'); d.id = 'zb-decke'; document.body.appendChild(d); for (const ev of ['pointerdown', 'pointerup', 'wheel', 'touchstart', 'keydown']) d.addEventListener(ev, e => e.stopPropagation(), { passive: true }); d.addEventListener('click', e => { e.stopPropagation(); if (e.target === d && !d._dicht) return kZu(); const b = e.target.closest('[data-z]'); if (b) knopfZ(b.dataset.z, b); }); }
  d._dicht = dicht; d.classList.toggle('dicht', !!dicht && !gLauf); d.innerHTML = '<div id="zb-karte" role="dialog" aria-modal="true">' + (dicht ? '' : '<button class="ghost zb-x" data-z="zu" aria-label="' + esc(L('Schließen', 'Close')) + '">×</button>') + html + '</div>'; return d; }
const kZu = () => { const d = $('zb-decke'); if (d) d.remove(); }, kn = (z, s, art) => '<button type="button" class="' + (art || 'ghost') + '" data-z="' + z + '">' + esc(s) + '</button>';
function beitritt(fehler, neu) {   // Gast: Begrüßung über der Ladeseite
  if (Z.lt) { Z.lt.zu(); Z.lt = null; } clearInterval(gTaktT); gStand = null; Z.host = ''; safe(() => { const l = $('ldr'); if (l) l.style.display = 'none'; });
  karte('<h3>' + esc(L('Zusammen bauen', 'Build together')) + '</h3><p>' + esc(L('Du bist eingeladen, in einer fremden Stadt mitzubauen. Häuser, Straßen, Deko: Was du baust, steht sofort bei euch beiden.', 'You are invited to help build someone else’s town. Houses, roads, decorations: whatever you build appears for both of you right away.')) + '</p><p class="k">' + esc(L('Deine eigenen Städte bleiben unberührt. Der andere sieht deinen Namen und deinen Zeiger.', 'Your own towns are not touched. The other player sees your name and your pointer.')) + '</p>' + (fehler ? '<p style="color:#b0301c">' + esc(fehler) + '</p>' : '') + '<input id="zb-n" maxlength="16" autocomplete="off" aria-label="' + esc(L('Dein Name', 'Your name')) + '" placeholder="' + esc(L('Dein Name', 'Your name')) + '" value="' + esc(gName || ICHNAME()) + '"><div class="zb-r">' + kn('heim', L('Zum Hauptmenü', 'Main menu')) + kn('rein', neu ? L('Nochmal versuchen', 'Try again') : L('Mitbauen', 'Join in'), 'pri') + '</div>', true);
}
const zeit = id => safe(() => new Date(id).toLocaleString(L('de-AT', 'en-GB'), { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }), '');
async function open() {
  if (GAST) { const w = Z.weg; return void karte('<h3>' + esc(L('Du baust bei ' + Z.hostName + ' mit', 'You are building with ' + Z.hostName)) + '</h3><p><i class="zb-p' + (w ? ' w' : '') + '"></i>' + esc(w ? L('Verbindung wird gesucht …', 'Looking for the connection …') : L('Verbunden', 'Connected')) + '</p><p>' + esc(L('Einwohner und Speichern macht ' + Z.hostName + '. Du kannst bauen, versetzen, drehen, ausbauen und abreißen.', Z.hostName + ' handles residents and saving. You can build, move, rotate, upgrade and demolish.') + ' ' + (KREATIV.geld ? L('Die Stadtkasse gehört euch beiden.', 'You share the town treasury.') + ' ' /* 66-GELD */ : '') + L('Schneller läuft die Zeit nur, wenn ihr beide wollt. Pause geht immer.', 'Time only runs faster if you both agree. You can pause at any time.') /* 67-TEMPO */) + '</p><div class="zb-r">' + kn('heim2', L('Verlassen', 'Leave')) + kn('zu', L('Weiterbauen', 'Keep building'), 'pri') + '</div>'); }
  const l = await sicherungen().catch(() => []), P = Z.partner; let h = '<h3>' + esc(L('Zusammen bauen', 'Build together')) + '</h3>';
  if (!Z.lt) h += '<p>' + esc(WELT ? L('Lade jemanden in diese Welt ein. Ihr baut gleichzeitig, jeder auf seinem Gerät. Die Welt läuft und speichert nur bei dir.', 'Invite someone to this world. You build at the same time, each on your own device. The world runs and saves only on your side.') /* 63-ONLINETAB */ : L('Lade jemanden in diese Kreativstadt ein. Ihr baut gleichzeitig, jeder auf seinem Gerät. Die Stadt läuft und speichert nur bei dir.', 'Invite someone to this creative town. You build at the same time, each on your own device. The town runs and saves only on your side.')) + '</p><p class="k">' + esc(L('Vor dem Start legt das Spiel eine Sicherungskopie an. Während ihr baut, laufen Stadt und Namen über unseren Online-Dienst (Supabase) und werden dort nicht gespeichert.', 'The game makes a backup copy before you start. While you build, the town and your names pass through our online service (Supabase) and are not stored there.')) + '</p><div class="zb-r">' + kn('start', L('Sitzung starten', 'Start session'), 'pri') + '</div><h4>' + esc(L('Bei jemandem mitbauen', 'Join someone')) + '</h4><input id="zb-c" autocomplete="off" autocapitalize="characters" placeholder="' + esc(L('Link oder Code einfügen', 'Paste link or code')) + '"><div class="zb-r">' + kn('hin', L('Mitbauen', 'Join in')) + '</div>';
  else h += '<p id="zb-st">' + standTxt() + '</p><h4>' + esc(L('Einladung', 'Invitation')) + '</h4><input id="zb-l" readonly value="' + esc(linkVon(Z.code)) + '"><p class="k">' + esc(L('Wer diesen Link hat, kann mitbauen und abreißen. Schick ihn nur jemandem, dem du vertraust.', 'Anyone with this link can build and demolish. Only send it to someone you trust.')) + '</p>' + (WELT ? '<p class="k">' + esc(L('Lass diese Welt offen, solange ihr baut. Stadt und Namen laufen dabei über unseren Online-Dienst (Supabase) und werden dort nicht gespeichert.', 'Keep this world open while you build. The town and your names pass through our online service (Supabase) and are not stored there.')) + '</p>' : '') /* 63-ONLINETAB */ + '<p class="k" style="user-select:text;-webkit-user-select:text">Code: ' + schoen(Z.code) + '</p><div class="zb-r">' + kn('kopie', L('Link kopieren', 'Copy link'), 'pri') + (navigator.share ? kn('teil', L('Teilen …', 'Share …')) : '') + '</div><div class="zb-r">' + kn('ende', L('Beenden', 'End session')) + kn('alt:' + Z.sich, L('Zurück zum Stand vor der Sitzung', 'Back to before the session')) + '</div>';
  if (l.length) h += '<h4>' + esc(L('Sicherungskopien', 'Backup copies')) + '</h4>' + l.map(x => '<div class="zb-s"><span>' + esc(zeit(x.id)) + '<small>' + esc((x.grund === 'sitzung' ? L('vor der Sitzung', 'before a session') : L('vor dem Zurückholen', 'before restoring')) + ' · ' + L(x.haeuser + ' Bauten, ' + x.pop + ' Leute', x.haeuser + ' structures, ' + x.pop + ' people')) + '</small></span>' + kn('alt:' + x.id, L('Zurückholen', 'Restore')) + '</div>').join('');
  karte(h);
}
const standTxt = () => { const P = Z.partner; return '<i class="zb-p' + (!Z.lt || !Z.lt.da || P && P.weg ? ' w' : P ? '' : ' a') + '"></i>' + esc(!Z.lt && WELT ? L('Freunde einladen', 'Invite friends') /* 63-ONLINETAB */ : !Z.lt || !Z.lt.da ? L('Verbindung wird aufgebaut …', 'Connecting …') : !P && LOB && LOB.mit && jetzt() < 180000 ? L(LOB.mit + ' kommt gleich …', LOB.mit + ' is on the way …') /* 64-LOBBY */ : !P ? L('Bereit. Es ist noch niemand da.', 'Ready. Nobody has joined yet.') : P.weg ? L(P.name + ' ist gerade weg', P.name + ' is away') : !P.da ? L(P.name + ' kommt gerade an …', P.name + ' is arriving …') : L(P.name + ' baut mit', P.name + ' is building with you')); };
function mal() {   // kleine Pille: wer ist da?
  css(); let p = $('zb-pille'); const zeigen = GAST ? gLauf && !!Z.lt : !!Z.lt || !!WELT && !!(window.KREATIV && KREATIV.an) /* 63-ONLINETAB */; if (!zeigen) { if (p) p.remove(); } else { if (!p) { p = document.createElement('button'); p.id = 'zb-pille'; p.type = 'button'; for (const ev of ['pointerdown', 'pointerup', 'touchstart']) p.addEventListener(ev, e => e.stopPropagation(), { passive: true }); p.onclick = e => { e.stopPropagation(); open(); }; document.body.appendChild(p); }
    const h = GAST ? '<i class="zb-p' + (Z.weg ? ' w' : '') + '"></i><span>' + esc(Z.weg ? L('Kurz keine Verbindung, ich suche weiter …', 'Connection dropped, still looking …') : U && U.x ? L(Z.hostName + ' ist gerade nicht im Spiel', Z.hostName + ' is away from the game') /* 67-TEMPO: Fenster im Hintergrund, dort steht die Stadt */ : L('Du baust bei ' + Z.hostName + ' mit', 'Building with ' + Z.hostName)) + '</span>' : standTxt().replace('</i>', '</i><span>') + '</span>'; if (p._h !== h) { p._h = h; p.innerHTML = h; } }
  const s = $('zb-st'); if (s) { const h = standTxt(); if (s._h !== h) { s._h = h; s.innerHTML = h; } } lage();
}
function lage() { const p = $('zb-pille'), k = $('kr'); if (!p || GAST || !k) return; const r = k.getBoundingClientRect(); if (r.height) { const t_ = Math.round(r.bottom + 8) + 'px'; if (p.style.top !== t_) p.style.top = t_; } }
const heim = () => { const raus = () => { if (window.parent === window) return false; window.parent.postMessage({ fogwick: 'mainmenu' }, '*'); return true; };   /* 63-ONLINETAB: im Spiel-Rahmen das Menü wieder zeigen, nicht im Rahmen noch einmal laden */ if (Z.lt) { Z.lt.senden('tschuess', {}, Z.host || undefined); const l = Z.lt; Z.lt = null; clearInterval(gTaktT); setTimeout(() => l.zu(), 100); } setTimeout(() => { if (safe(raus, false)) return; location.href = location.pathname.replace(/spiel\/[^/]*$/, ''); }, 350); };
async function kopie(s) { try { await navigator.clipboard.writeText(s); } catch (e) { const i = $('zb-l'); if (!i) return false; i.focus(); i.select(); if (!safe(() => document.execCommand('copy'), false)) return false; } return true; }
function gleichRein(name) { const n = text(name, 16).trim() || L('Gast', 'Guest'); karte('<h3>' + esc(L('Zusammen bauen', 'Build together')) + '</h3><p id="zb-lt">' + esc(LOB && LOB.host ? L(LOB.host + ' macht die Welt gerade auf. Der Bus ist schon unterwegs …', LOB.host + ' is opening the world. The bus is already on its way …') /* 64-LOBBY */ : L('Der Bus fährt in die Stadt …', 'The bus is on its way to the town …')) + '</p><div class="zb-r">' + kn('heim', L('Abbrechen', 'Cancel')) + '</div>', true); return verbinden(n); }
async function knopfZ(z, b) {
  safe(() => window.SND && SND.play('klick')); if (z === 'zu') return kZu();
  if (z === 'start') { b.disabled = true; await start(); return open(); } if (z === 'ende') { beenden(); return kZu(); }
  if (z === 'kopie') return meld(await kopie(linkVon(Z.code)) ? L('Link kopiert', 'Link copied') : L('Kopieren ging nicht. Bitte den Link oben markieren.', 'Copying failed. Please select the link above.')); if (z === 'teil') return void navigator.share({ title: 'Fogwick', text: L('Bau mit mir an meiner Stadt!', 'Come build my town with me!'), url: linkVon(Z.code) }).catch(() => { });
  if (z.slice(0, 4) === 'alt:') { if (!b.dataset.sicher) { b.dataset.sicher = '1'; b.classList.add('pri'); b.textContent = L('Sicher? Der jetzige Stand wird vorher kopiert.', 'Sure? The current state is copied first.'); return; } b.disabled = true; if (!await zurueck(+z.slice(4))) { b.disabled = false; meld(L('Zurückholen ging nicht.', 'Restoring failed.')); } return; }
  if (z === 'hin') { const v = $('zb-c').value, c = putz((/zb=([0-9A-Za-z-]+)/.exec(v) || [0, v])[1]); if (!CODE.test(c)) return meld(L('Dieser Code passt nicht. Er hat 24 Zeichen.', 'This code does not fit. It has 24 characters.')); safe(() => G.save(true)); location.href = location.pathname + '?zusammen=1#zb=' + c; return; }
  if (z === 'rein') return gleichRein($('zb-n').value);
  if (z === 'neu') return location.reload(); if (z === 'heim' || z === 'heim2') heim();
}
// ---------- 63-ONLINETAB: gemeinsame Welt ----------
// Merkzettel fürs Menü (fogwick_zwelten): zuletzt offen, mit wem, kleines Bild. Geht an den Umleitungen vorbei; die Städte selbst fasst das nie an.
const K_W = 'fogwick_zwelten';
function weltMerk(name) { if (!WELT) return; safe(() => { const A = JSON.parse(rohLies.call(localStorage, K_W) || '{}') || {}, m = A[WELT] = A[WELT] || {}; m.t = Date.now(); if (name) m.mit = [name].concat((m.mit || []).filter(x => x !== name)).slice(0, 3); const b = weltBild(); if (b) m.bild = b; roh.call(localStorage, K_W, JSON.stringify(A)); }); }
function weltBild() { return safe(() => { const v = $('game'), h = Math.min(v.height, v.width / 1.6) * 0.8, w = h * 1.6; if (h < 60 || (G.S && G.S.b.length < 1)) return ''; const c = document.createElement('canvas'); c.width = 160; c.height = 100; const x = c.getContext('2d'); x.drawImage(v, (v.width - w) / 2, (v.height - h) / 2, w, h, 0, 0, 160, 100); const s = c.toDataURL('image/jpeg', 0.72); return s.length < 16000 && s.length > 1500 ? s : ''; }, ''); }
async function weltStart(s) {   // dieselbe Welt noch einmal offen: gleicher Code; sonst neue Sitzung, sobald man aus dem Menü kommt
  const alt_ = !LOB /* 64-LOBBY */ && s && CODE.test(s.code) && s.welt === WELT ? s : null; if (alt_ || EINLADEN) { await start(alt_); if (EINLADEN && !(LOB && LOB.link) /* 64-LOBBY: der Freund weiß schon Bescheid */) open(); } mal();
  setTimeout(() => weltMerk(), 6000); setInterval(() => { if (!document.hidden) weltMerk(); }, 60000);
}
// ==================== 10. Tempo (67-TEMPO) ====================
// Schneller als jetzt: der andere muss zustimmen. Langsamer, Pause und „weiter auf 1×“: sofort. Es gibt höchstens eine offene Frage; sie steht beim Gastgeber (tFrage),
// der Gast bekommt sie mit der Uhr (u.q). Nachrichten: tw = Wunsch des Gasts, ta = seine Antwort, tm = kurzer Hinweis. w: 'h' Gastgeber, 'g' Gast, 'b' beide.
const FRAGE_MS = 30000, ICH_W = GAST ? 'g' : 'h'; let tFrage = null, tNr = 0, tZwei = false, pauseVon = '', tRoh = null, tAuf = 0, tNotiz = null, tEl = null, tSig = '', tOrtT = 0;
const zuzweit = () => GAST ? gLauf && !Z.weg && !!Z.lt : !!(Z.lt && Z.partner && Z.partner.da && !Z.partner.weg);
const andere = () => (GAST ? Z.hostName : Z.partner && Z.partner.name) || L('Der andere', 'The other player');
const tIst = () => GAST ? (U && ganz(U.s, 0, 3) ? U.s : 1) : G.paused ? 0 : Math.min(3, Math.round(SIM.S.speed || 1));
const tSetz = v => { if (!v) { tRoh.call(G, 0); return; } if (KREATIV.faktor > 3) tRoh.call(G, 1); tRoh.call(G, v); };
const tSag = (w, k, v) => { if (w !== 'g') tZeig(k, v); if (w !== 'h' && !GAST && Z.lt && Z.partner) Z.lt.senden('tm', { k, v }, Z.gastSid); };
function tDurch() { if (!GAST && zuzweit() && Z.lt.da) schicke({}); tMal(); }   // neue Uhr sofort hinaus
function tempoWunsch(w, v) {   // nur beim Gastgeber
  const f = tFrage, ist = tIst(), o = w === 'h' ? 'g' : 'h'; if (f && f.w !== w && v === f.v) return tempoAntwort(f.id, true, w);
  if (v <= 1 || (ist && v <= ist)) { if (v === ist && !f) return; tFrage = null; if (f && f.w !== w && v === ist) tSag(o, 'nein', f.v); if (v !== ist) { tSetz(v); pauseVon = v ? '' : w; tSag(o, !v ? 'pause' : !ist ? 'weiter' : 'langsam', v); } return tDurch(); }
  if (f && f.w === w && f.v === v) return; tFrage = { id: ++tNr, v, w, t: jetzt() }; tDurch();
}
function tempoAntwort(id, ja, w) { const f = tFrage; if (!f || f.id !== id || f.w === w) return; tFrage = null; if (ja) { tSetz(f.v); pauseVon = ''; } tSag(f.w, ja ? 'ja' : 'nein', f.v); tDurch(); }
function zweiPruef(name) {   // jemand kam dazu oder ging: Sprung abbrechen, zurück auf 1×
  const z = zuzweit(); if (z === tZwei) return; tZwei = z; tFrage = null; if (!tRoh || !window.G || !G.S) return; safe(() => KREATIV.stopp());
  const p = G.paused && !(pauseVon === 'g' && !z), schnell = KREATIV.faktor > 1 || (SIM.S.speed || 1) > 1; tSetz(1); if (p) tSetz(0); else pauseVon = ''; if (schnell) tZeig(z ? 'kommt' : 'geht', 1, name); tDurch();
}
function tWill(v) { v = Math.max(0, Math.min(3, v | 0)); tAuf = 0; if (!zuzweit()) { if (!GAST) tRoh.call(G, v); return tMal(); } if (GAST) Z.lt.senden('tw', { v }, Z.host); else tempoWunsch('h', v); tMal(); }
function tKnopf(n) {   // ersetzt G.setSpeed: allein wie immer; zu zweit zählt nur, was jemand selbst antippt (nicht Filme, Alben und Fenster, die das Tempo umstellen)
  if (!zuzweit()) return GAST ? undefined : tRoh.call(G, n); const e = window.event, x = e && e.target; if (e && (e.type === 'keydown' || x && x.closest && x.closest('#hpause,#htempo,#speed'))) tWill(tIst() === 0 && n ? 1 : n); }
function tFrageSoll(q) { if (!q || !ganz(q.i, 1, 1e9) || !ganz(q.v, 2, 3) || (q.w !== 'h' && q.w !== 'g')) { if (tFrage) { tFrage = null; tMal(); } return; } const neu = !tFrage || tFrage.id !== q.i; tFrage = { id: q.i, v: q.v, w: q.w, t: jetzt() - FRAGE_MS + Math.max(0, Math.min(FRAGE_MS, +q.r || 0)) }; if (neu) tMal(); }   // Gast
const TTX = { pause: ['{n} hat auf Pause gestellt', '{n} paused the game'], weiter: ['{n} lässt die Zeit weiterlaufen', '{n} resumed the game'], langsam: ['{n} hat auf {v}× gestellt', '{n} set the speed to {v}×'], ja: ['{n} ist dabei: {v}×', '{n} agreed: {v}×'], nein: ['{n} möchte gerade nicht schneller', '{n} would rather not speed up'], ab: ['{n} hat nicht geantwortet', '{n} did not answer'], kommt: ['{n} ist da: wieder 1×', '{n} is here: back to 1×'], geht: ['{n} ist weg: wieder 1×', '{n} left: back to 1×'], hilfe: ['Die Kasse war fast leer. Das Land hilft mit {v}\u00a0G.', 'The treasury was almost empty. The state helps out with {v}\u00a0G.'] };
function tZeig(k, v, name) { if (!hat(TTX, k)) return; tNotiz = { s: L(TTX[k][0], TTX[k][1]).replace('{n}', name || andere()).replace('{v}', (+v || 0).toLocaleString(L('de-AT', 'en-GB')).replace(/\s/g, '\u00a0')), bis: jetzt() + (k === 'hilfe' ? 7000 : 4500) }; if (k === 'pause' || k === 'ja') safe(() => window.SND && SND.play('klick')); tMal(); }
const SAND = ['kkkkkkkkk', '.kwwwwwk.', '.kyyyyyk.', '..kyyyk..', '...kyk...', '...kyk...', '..kwywk..', '.kwwywwk.', '.kwyyywk.', 'kkkkkkkkk']; let sand = '';
const sandB = () => { if (!sand) { const c = document.createElement('canvas'), P = { k: '#6b3a12', w: '#fffaf0', y: '#e0a02a' }; c.width = 9; c.height = 10; const x = c.getContext('2d'); SAND.forEach((r, j) => { for (let i = 0; i < 9; i++) if (P[r[i]]) { x.fillStyle = P[r[i]]; x.fillRect(i, j, 1, 1); } }); sand = c.toDataURL(); } return '<img src="' + sand + '" width="18" height="20" alt="">'; };
function tMal() {
  if (!tEl || !window.G || !G.S || !SIM.S) return; const z = zuzweit(), ist = tIst(), f = z ? tFrage : null, mein = f && f.w === ICH_W, T = jetzt(); document.body.classList.toggle('zb-zwei', z); if (tNotiz && T > tNotiz.bis) tNotiz = null; if (tAuf && T > tAuf) tAuf = 0; let h = '';
  if (tAuf && !(f && !mein)) h += '<div class="zb-t zb-tp" role="group" aria-label="' + esc(L('Tempo', 'Speed')) + '">' + [1, 2, 3].map(v => { const fr = z && v > 1 && v > ist; return '<button type="button" data-t="v' + v + '" class="' + (ist === v ? 'on' : mein && f.v === v ? 'war' : '') + '"' + (ist === v ? ' aria-pressed="true"' : '') + '>' + v + '×' + (z ? '<small>' + (fr ? esc(L('fragen', 'ask')) : esc(L('sofort', 'now'))) + '</small>' : '') + '</button>'; }).join('') + '</div>';
  if (f && !mein) h += '<div class="zb-t zb-tk" role="alert"><p>' + safe(() => SKIN.img('tacho' + f.v, 2), '') + '<span>' + esc(f.v === 3 ? L(andere() + ' möchte 3-fache Geschwindigkeit', andere() + ' would like 3× speed') : L(andere() + ' möchte 2-fache Geschwindigkeit', andere() + ' would like 2× speed')) + '</span><b><u>' + esc(andere()) + '</u>: ' + f.v + '×?</b></p><div class="zb-tz"><i></i></div><div class="zb-tr"><button type="button" class="pri" data-t="ja">' + esc(L('Ja', 'Yes')) + '</button><button type="button" class="ghost" data-t="nein">' + esc(L('Nein', 'No')) + '</button></div></div>';
  else if (mein) h += '<div class="zb-t zb-tw">' + sandB() + '<span>' + esc(L('wartet auf ' + andere(), 'waiting for ' + andere()) + ' (' + f.v + '×)') + '</span><button type="button" class="ghost" data-t="weg" aria-label="' + esc(L('Zurückziehen', 'Withdraw')) + '">×</button></div>';
  if (tNotiz && !(f && !mein)) h += '<div class="zb-t zb-tn" role="status">' + esc(tNotiz.s) + '</div>';
  if (h !== tSig) { tSig = h; tEl.innerHTML = h; tEl.hidden = !h; document.body.classList.toggle('zb-te-an', !!h); tOrtT = 0; } if (!h) return;
  if (f && !mein) { const i = tEl.querySelector('.zb-tz i'); if (i) i.style.width = Math.max(0, 100 - (T - f.t) / FRAGE_MS * 100).toFixed(1) + '%'; } if (T - tOrtT > 700) { tOrtT = T; tOrt(); }
}
function tOrt() {   // Platz: unter dem Tempo-Knopf. Ist dort gerade ein Fenster oder ein Knopf, rückt das Kärtchen auf den nächsten freien Fleck; passt es neben kein Fenster, in der flachen Fassung
  const k = $('htempo'), kr = k && k.getBoundingClientRect(), oben = Math.round((kr && kr.height ? kr.bottom : 54) + 10), W = innerWidth, H = innerHeight, re = Math.round(kr && kr.width ? W - kr.right : 8), karteDa = !!tEl.querySelector('.zb-tk'); tEl.style.pointerEvents = 'none';
  const im = [...document.querySelectorAll('button,input,select,a[href],[role=button]')].filter(e => !tEl.contains(e)).map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => { if (r.width < 5 || r.height < 5 || r.bottom < 0 || r.right < 0 || r.top > H || r.left > W) return false; const x = document.elementFromPoint(Math.max(1, Math.min(W - 2, r.left + r.width / 2)), Math.max(1, Math.min(H - 2, r.top + r.height / 2))); return x && (e === x || e.contains(x)); }).map(x => x[1]);
  tEl.style.pointerEvents = ''; const mitF = im.concat(['sheet', 'sfb-panel', 'nx-card', 'zb-karte', 'tbar', 'place', 'fs-karte' /* 70-FEIER */].map($).filter(e => e && !e.hidden).map(e => e.getBoundingClientRect()).filter(r => r.width > 5 && r.height > 5)); let P = null, w = 0, hh = 0;
  for (const [L_, eng] of karteDa ? [[mitF, 0], [mitF, 1], [im, 0], [im, 1]] : [[mitF, 0], [im, 0]]) {
    tEl.classList.toggle('eng', !!eng); w = tEl.offsetWidth; hh = tEl.offsetHeight; const passt = (x, y) => x >= 0 && y + hh <= H - 4 && !L_.some(r => r.left < x + w + 4 && r.right > x - 4 && r.top < y + hh + 4 && r.bottom > y - 4);
    for (const [bis, xs] of [[H * 0.5, [W - re - w]], [H, [8, (W - w) / 2, W - re - w]]]) for (const x of xs) for (let y = oben; y < bis && !P; y += 8) if (passt(x, y)) P = [x, y];
    if (eng) for (let y = 4; y < H && !P; y += 6) for (let x = W - w - 8; x >= 4 && !P; x -= 8) if (passt(x, y)) P = [x, y]; if (P) break; }
  if (!P) P = [W - re - w, oben]; const l = Math.max(4, Math.round(P[0])) + 'px', o = Math.round(P[1]) + 'px'; if (tEl.style.left !== l) tEl.style.left = l; if (tEl.style.top !== o) tEl.style.top = o; document.documentElement.style.setProperty('--zbte', Math.round(P[1] + hh + 8) + 'px'); document.body.classList.toggle('zb-te-hoch', P[1] < H * 0.4);
}
function tempoStart() {   // nach allen Dateien (kreativ.js hat G.setSpeed schon umhüllt)
  if (!window.G || !window.KREATIV || !KREATIV.an) return; css(); if (!GAST) { tRoh = G.setSpeed; G.setSpeed = tKnopf; }
  for (const k of ['tempo1', 'tempoZurueck']) { const o = ui[k]; if (o) ui[k] = function () { if (!zuzweit()) return o.apply(this, arguments); }; }   // Karten und Filme bremsen die gemeinsame Stadt nicht
  tEl = document.createElement('div'); tEl.id = 'zb-te'; tEl.hidden = true; document.body.appendChild(tEl); for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'wheel', 'dblclick']) tEl.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  tEl.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t, f = tFrage; safe(() => window.SND && SND.play('klick')); if (a[0] === 'v') return tWill(+a[1]); if (!f) return; if (a === 'weg') { if (GAST) Z.lt.senden('tw', { v: tIst() }, Z.host); else tempoWunsch('h', tIst()); return; } if (GAST) { Z.lt.senden('ta', { i: f.id, ja: a === 'ja' }, Z.host); tFrage = null; tMal(); } else tempoAntwort(f.id, a === 'ja', 'h'); });
  addEventListener('click', e => { const k = e.target && e.target.closest && e.target.closest('#htempo'); if (!k) { if (tAuf && !tEl.contains(e.target)) { tAuf = 0; tMal(); } return; } if (!GAST && !WELT && !zuzweit()) return; e.stopImmediatePropagation(); e.preventDefault(); safe(() => window.SND && SND.play('klick')); tAuf = tAuf ? 0 : jetzt() + 8000; tMal(); }, true);   // Tempo-Knopf öffnet die Auswahl 1× 2× 3×
  setInterval(() => safe(tMal), 250);
}
Object.defineProperties(Z, Object.getOwnPropertyDescriptors({ open, start, beenden, sichern, sicherungen, zurueck, pruefsumme, rein, _befehl: befehl, _mess: () => { const m = f => { const t = jetzt(); for (let i = 0; i < 20; i++) f(); return +((jetzt() - t) / 20).toFixed(2); }; return { aenderungen: m(aenderungen), pruefsumme: m(pruefsumme), flaechen: m(flText), gelaende: m(gelaende), haeuser: m(() => SIM.S.b.map(bauBild)) }; }, _schick: c => schickB(c), get zuzweit() { return zuzweit(); }, tempo: v => tWill(v), hilfe: g => tSag('b', 'hilfe', g), get tempoFrage() { return tFrage; }, /* 66 · 67 */ get offen() { return offen.size; }, get lauf() { return gLauf; }, get verlauf() { return { nr, gN, gL }; } }));
addEventListener('load', () => { tempoStart(); if (GAST) { gastFertig(); return; }
  let n = 0; const w = setInterval(() => { if (++n > 100) return clearInterval(w); if (!window.KREATIV || !KREATIV.an) return clearInterval(w); if (!window.G || !G.S || !window.BESUCH) return; clearInterval(w); const s = safe(() => JSON.parse(sessionStorage.getItem('fogwick_zb') || 'null'), null); if (WELT) return void weltStart(s); /* 63-ONLINETAB */ if (s && CODE.test(s.code) && !s.welt) start(s); }, 300);   // Seite neu geladen: Sitzung läuft mit demselben Code weiter
  setInterval(() => { if (Z.lt) lage(); }, 400); });
addEventListener('pagehide', () => { if (GAST && Z.lt && gLauf) safe(() => Z.lt.senden('tschuess', {}, Z.host)); });
})();
