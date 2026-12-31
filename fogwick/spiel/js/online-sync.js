// online-sync.js – 38-ONLINE: Kern des Online-Profils (gleiche Städte auf allen Geräten)
// Läuft an drei Stellen mit derselben Datei:
//   · im Spiel (spiel/index.html, nach speicher.js): sichert die offene Stadt höchstens alle 5 Minuten und beim Weggehen. Zeigt nie etwas an, holt nie etwas.
//   · im Hauptmenü (index.html, vor menu.js): stellt online.js die Bausteine bereit (window.FWO).
//   · als Worker (startet sich selbst): Packen, Prüfsummen und Hochladen laufen neben dem Spielbild, nicht darin.
// Ohne Profil tut diese Datei nichts. Server-Seite: online/schema.sql.
// Regel: Vor dem Absenden wird die Prüfsumme als „Versuch“ gemerkt. Reißt die Verbindung ab, erkennt der Server beim nächsten Mal unseren eigenen
// Stand wieder und meldet keinen falschen Streit zwischen zwei Geräten.
// Geschrieben wird über die Eigenschaften des Speichers (LS[k] = v): das geht an den Umleitungen von slots.js, kreativ.js und dev.js vorbei.
(function () {
'use strict';
const WORKER = typeof document === 'undefined';
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');

// ==================== Worker ====================
if (WORKER) {
  try { importScripts('speicher.js' + self.location.search); } catch (e) { /* meldet sich beim ersten Auftrag */ }
  const strom = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('gzip'))).arrayBuffer());
  const u16 = s => { const a = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a[2 * i] = c & 255; a[2 * i + 1] = c >> 8; } return a; };
  const aus16 = a => { const o = []; for (let i = 0; i < a.length; i += 16384) { const t = a.subarray(i, i + 16384), c = new Array(t.length >> 1); for (let j = 0; j < c.length; j++) c[j] = t[2 * j] | (t[2 * j + 1] << 8); o.push(String.fromCharCode.apply(null, c)); } return o.join(''); };
  const sha = async b => hex(await crypto.subtle.digest('SHA-256', b));
  const shaTxt = s => sha(u16(s));
  const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 24576) s += btoa(String.fromCharCode.apply(null, a.subarray(i, i + 24576))); return s; };
  const von64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < a.length; i++) a[i] = t.charCodeAt(i); return a; };
  const kopfVon = o => { const F = o.flags || {}; return { v: o.v | 0, day: o.day | 0, pop: Array.isArray(o.people) ? o.people.length : o.pop | 0, kap: F.kapitel | 0, frei: F.free ? 1 : 0 }; };
  // Paket: 'F', Art (Bit 0 = ausgepackter FWZ1-Stand, Bit 1 = Text als UTF-16), dann gzip. FWZ1 wird innen ausgepackt, das spart rund 20 %.
  async function packen(raw) {
    const neu = FWSPEICHER.istNeu(raw), i = neu ? raw.indexOf('\n') + 1 : 0, prefix = raw.slice(0, i), txt = neu ? prefix + FWSPEICHER.unzip(raw) : raw;   // kaputter Stand → wirft, wird nie hochgeladen
    const kopf = kopfVon((neu && FWSPEICHER.kopf(raw)) || JSON.parse(raw));
    let b = new TextEncoder().encode(txt), art = neu ? 1 : 0; if (new TextDecoder('utf-8', { ignoreBOM: true }).decode(b) !== txt) { b = u16(txt); art |= 2; }
    const g = await strom(b, CompressionStream), a = new Uint8Array(g.length + 2); a[0] = 70; a[1] = art; a.set(g, 2);
    return { sha: await shaTxt(raw), dsha: await sha(a), kopf, a };
  }
  async function auspacken(r) {   // jede Unstimmigkeit wirft: der Stand auf dem Gerät bleibt dann, wie er ist
    const a = von64(r.daten); if (await sha(a) !== r.dsha) throw new Error('Prüfsumme'); if (a[0] !== 70 || a[1] > 3) throw new Error('Format');
    const b = await strom(a.subarray(2), DecompressionStream), txt = a[1] & 2 ? aus16(b) : new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b);
    let raw = txt; if (a[1] & 1) { const i = txt.indexOf('\n') + 1; if (i < 1) throw new Error('Format'); raw = FWSPEICHER.zip(txt.slice(i), txt.slice(0, i)); }
    const o = FWSPEICHER.lesen(raw); if (!o || !Array.isArray(o.people) || !Array.isArray(o.b) || !(o.v >= 1)) throw new Error('Inhalt');   // Probe-Entpacken
    return { raw, sha: await shaTxt(raw), kopf: Object.assign({ bau: (r.kopf && r.kopf.bau) | 0 }, kopfVon(o)) };
  }
  let letztes = null;
  const OPS = {
    async packen(m) { const p = await packen(m.raw); letztes = p; return { sha: p.sha, kopf: p.kopf, kb: Math.round(p.a.length / 1024) }; },
    async senden(m) { const p = letztes && letztes.sha === m.sha ? letztes : await packen(m.raw); letztes = null; const a = m.args; a.p_sha = p.sha; a.p_dsha = p.dsha; a.p_kopf = Object.assign({ bau: m.bau }, p.kopf); a.p_daten = b64(p.a); return ruf(m.url, m.apikey, 'fw_hoch', a, 60000); },
    async holen(m) { const r = await ruf(m.url, m.apikey, 'fw_runter', m.args, 60000); if (!r.ok) return r; const x = await auspacken(r); return { ok: true, version: r.version, name: r.name, farbe: r.farbe, sorte: r.sorte, raw: x.raw, sha: x.sha, kopf: x.kopf }; },
    async sha(m) { return { sha: await shaTxt(m.raw) }; },
  };
  self.onmessage = async e => { const m = e.data; let r; try { r = await OPS[m.op](m); } catch (err) { r = { ok: false, err: 'kaputt', was: String(err && err.message || err).slice(0, 120) }; } self.postMessage({ nr: m.nr, r }); };
}

// Ein Aufruf beim Server. Kein Netz, Zeit abgelaufen, unlesbare Antwort: {ok:false, err:'netz'}
async function ruf(url, apikey, fn, args, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 12000);
  try {
    const los = () => fetch(url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: Object.assign({ apikey, 'Content-Type': 'application/json' }, ruf.auth ? { Authorization: 'Bearer ' + apikey } : null), body: JSON.stringify(args), signal: c.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
    let r = await los(); if (r.status === 401 && !ruf.auth) { ruf.auth = 1; r = await los(); if (r.status === 401) ruf.auth = 0; }   // neuer Schlüssel (sb_publishable): apikey genügt; will der Server auch Authorization, wird es einmal nachgereicht und gemerkt
    const j = await r.json(); return r.ok && j && typeof j === 'object' && 'ok' in j ? j : { ok: false, err: 'netz', was: String(j && j.message || r.status).slice(0, 200) };
  } catch (e) { return { ok: false, err: 'netz' }; } finally { clearTimeout(t); }
}
if (WORKER) return;

// ==================== Seite (Spiel und Hauptmenü) ====================
let LS = null; try { LS = window.localStorage; LS.length; } catch (e) { LS = null; }
const FREI = false;   // SCHALTER: true = für alle sichtbar. Vorher Name und Anschrift in datenschutz.html eintragen und online/schema.sql einspielen.
const LOKAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);   // Tests am eigenen Rechner reden nie mit der echten Datenbank
const URL_ = LOKAL ? 'http://127.0.0.1:8195' : 'https://kgwlswqagrxzflypexru.supabase.co', KEY = 'sb_publishable_wn14nncvKE1IY0VLTLI7aw_E0PpxJ5Y';   // öffentlicher Schlüssel
const SRC = (document.currentScript && document.currentScript.src) || '', BAU = +((/[?&]v=(\d{8})/.exec(SRC) || [])[1] || 0);   // Spielversion MMTTSSMM
const SAVE_V = 3;   // wie SAVE_V in sim.js (im Spiel wird der echte Wert gemerkt)
const K_P = 'fogwick_online', K_ST = 'fogwick_online_st', K_WEG = 'fogwick_online_weg', K_AN = 'fogwick_online_an', KREA = 'fogwick_kreativ_v1', ALLE5 = 5 * 60000;
const lies = k => { const v = LS && Object.prototype.hasOwnProperty.call(LS, k) ? LS[k] : null; return v; };
const schreib = (k, v) => { try { LS[k] = v; return LS[k] === v; } catch (e) { return false; } };
const weg = k => { try { delete LS[k]; } catch (e) { /* egal */ } };
const jl = (k, d) => { try { const o = JSON.parse(lies(k) || 'null'); return o && typeof o === 'object' ? o : d; } catch (e) { return d; } };
try { if (/[?&]online=1\b/.test(location.search)) schreib(K_AN, '1'); } catch (e) { /* egal */ }

const P = () => { const p = jl(K_P, null); return p && p.k && !p.offen ? p : null; };
const kann = !!(LS && window.Worker && window.CompressionStream && window.DecompressionStream && window.crypto && crypto.subtle && window.AbortController && navigator.locks && navigator.locks.request && navigator.locks.query);   // ohne navigator.locks kein Abgleich: nur damit weiß ein Tab sicher, dass kein zweiter dieselbe Stadt offen hat
const BEREIT = true;   // Datenbank steht seit 28.12.2026 (online/schema.sql eingespielt)
const an = () => (BEREIT || LOKAL) && !window.FOGWICK_DEMO && !!LS && (FREI || lies(K_AN) === '1' || lies('fogwick_dev') === '1' || !!P());
const zufall = n => { const a = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (const x of a) s += '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[x & 31]; return s; };   // 32 Zeichen = 160 Bit
const kennung = () => crypto.randomUUID ? crypto.randomUUID() : (() => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = hex(b); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); })();
// Schneller Vergleich „hat sich der Stand geändert?“ (LZW: jede Änderung wirkt bis ans Ende); entschieden wird immer mit SHA-256
const kurz = raw => { let h = 0; const s = raw.slice(0, 160) + raw.slice(-160); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return raw.length + ':' + (h >>> 0).toString(36); };

// Merkzettel je Speicherplatz: { id, v = Fassung online, sha, vs = Versuche ohne Antwort, tag, q = kurz(), nm + fb = zuletzt abgeglichener Name, konf, aus, grund }
const stAlle = () => jl(K_ST, {});
const st = key => stAlle()[key] || null;
const stSetz = (key, e) => { const a = stAlle(); if (e) a[key] = e; else delete a[key]; return schreib(K_ST, JSON.stringify(a)); };
const wegListe = () => { const a = jl(K_WEG, []); return Array.isArray(a) ? a : []; };
const wegSetz = (id, drin) => { const a = wegListe().filter(x => x !== id); if (drin) a.push(id); schreib(K_WEG, JSON.stringify(a.slice(-200))); };
const platzNr = key => key === KREA ? 0 : +((/_s(\d)$/.exec(key) || [0, 1])[1]);
const COLS = 6, meta = key => { const n = platzNr(key); if (!n) return { name: 'Kreativ', c: 4 }; const m = jl('fogwick_slots', {})[n] || {}; return { name: typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 20) : 'Fogwick' + ['', '', ' II', ' III', ' IV'][n], c: m.c >= 0 && m.c < COLS ? m.c | 0 : (n - 1) % COLS }; };

// ---------- Worker ansprechen ----------
let W = null, nr = 0; const offen = new Map();
function arbeit(op, m) {
  return new Promise(ok => {
    if (!kann) return ok({ ok: false, err: 'alt' });
    try {
      if (!W) { W = new Worker(SRC); W.onmessage = e => { const f = offen.get(e.data.nr); offen.delete(e.data.nr); f && f(e.data.r); }; W.onerror = () => { for (const f of offen.values()) f({ ok: false, err: 'netz' }); offen.clear(); try { W.terminate(); } catch (e) { /* egal */ } W = null; }; }
      const n = ++nr; offen.set(n, ok); W.postMessage(Object.assign({ nr: n, op, url: URL_, apikey: KEY, bau: BAU }, m));
    } catch (e) { ok({ ok: false, err: 'netz' }); }
  });
}
const rpc = (fn, args) => ruf(URL_, KEY, fn, args);
// Nur ein Tab gleichzeitig gleicht ab
const allein = fn => navigator.locks.request('fogwick-online', fn);

function abgemeldet() { const p = P(); if (p) { schreib('fogwick_online_ab', '1'); weg(K_P); } }   // Schlüssel gilt nicht mehr: Städte bleiben, das Menü sagt Bescheid

// ---------- Eine Stadt sichern ----------
// Antwort: { ok } | { gleich } | { err }. o: { trotz, kopie } wenn der Spieler im Menü diesen Stand gewählt hat
async function hoch(key, o) {
  o = o || {}; const p = P(), raw = lies(key), vorher = (st(key) || {}).id; if (!p || !raw || !an()) return { err: 'aus' };
  let e = st(key) || {}; if (e.aus && !o.neu) return { err: 'weg' }; if (e.konf && !o.trotz) return { err: 'andere' };
  const pk = await arbeit('packen', { raw }); if (!pk.sha) return { err: pk.err || 'kaputt' };
  e = st(key) || {}; if ((e.id || '') !== (vorher || '') || (!vorher && lies(key) !== raw)) return { err: 'anders' };   // während des Packens wurde der Platz neu vergeben
  if (!e.id || (!o.trotz && e.v && pk.kopf.day < (e.tag | 0))) e = { id: kennung(), v: 0 };   // neu, oder die Uhr der Stadt läuft rückwärts: eine andere Stadt – die alte bleibt online, wie sie ist
  if (e.v && e.sha === pk.sha) { if (e.q !== kurz(raw)) { e.q = kurz(raw); stSetz(key, e); } return { gleich: 1 }; }
  e.vs = (e.vs || []).filter(x => x !== pk.sha).slice(-9).concat(pk.sha); if (!stSetz(key, e)) return { err: 'speicher' };   // ohne Merkzettel nicht senden
  const M = meta(key), basis = o.trotz ? 0 : e.v | 0;   // bei einer Wahl: Basis 0, damit der Server den anderen Stand immer erst als Kopie aufhebt
  const r = await arbeit('senden', { raw, sha: pk.sha, args: { p_key: p.k, p_id: e.id, p_name: M.name, p_farbe: M.c, p_sorte: key === KREA ? 'kreativ' : 'stadt', p_archiv: false, p_basis: basis, p_bekannt: e.vs, p_trotz: o.trotz || null, p_kopie: o.kopie || null } });
  const f = st(key); if (!f || f.id !== e.id) return { err: 'anders' };   // Platz wurde inzwischen neu vergeben
  if (r.ok) { Object.assign(f, { v: r.version, sha: pk.sha, tag: pk.kopf.day, q: kurz(raw), kb: pk.kb, t: Date.now() }); delete f.fremd; delete f.kid; if (basis === 0 || o.trotz) { f.nm = M.name; f.fb = M.c; } f.vs = []; delete f.konf; delete f.grund; stSetz(key, f); return { ok: 1, kopie: r.kopie }; }
  if (r.err === 'andere') { if ((f.v | 0) === basis) { f.konf = r.version; stSetz(key, f); } }
  else if (r.err === 'weg') { f.aus = 1; stSetz(key, f); }
  else if (r.err === 'id') { stSetz(key, { id: kennung(), v: 0 }); }
  else if (r.err === 'schluessel') { const j = P(); if (j && j.k === p.k) abgemeldet(); }
  else if (r.err !== 'netz' && f.grund !== r.err) { f.grund = r.err; stSetz(key, f); }
  return { err: r.err, warte: r.warte };
}

// Ist eine Spielversion neuer? MMTTSSMM hat kein Jahr: bis ein halbes Jahr voraus gilt als neuer (auch über Silvester)
const tagNr = b => { const m = Math.floor(b / 1e6), d = Math.floor(b / 1e4) % 100; return (m - 1) * 31 + d; };
const neuer = kopf => { if (!kopf) return false; if ((kopf.v | 0) > Math.max(SAVE_V, +lies('fogwick_online_v') || 0)) return true; const b = kopf.bau | 0; if (!b || !BAU || b === BAU) return false; const x = tagNr(b) - tagNr(BAU); return x === 0 ? b > BAU : ((x + 372) % 372) <= 186; };

const FWO = window.FWO = { FREI, kann, an, P, rpc, arbeit, allein, hoch, st, stAlle, stSetz, wegListe, wegSetz, meta, lies, schreib, weg, jl, zufall, kennung, kurz, neuer, abgemeldet, KREA, K_P, BAU,
  art: (() => { const c = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); return !c ? 'pc' : Math.min(screen.width, screen.height) < 600 ? 'handy' : 'tablet'; })(),
  // Welche Plätze sind gerade in einem anderen Fenster offen?
  async offen() { try { const q = await navigator.locks.query(); return q.held.map(l => l.name).filter(n => n.indexOf('fogwick-auf:') === 0).map(n => n.slice(12)); } catch (e) { return ['fogwick_v1', 'fogwick_v1_s2', 'fogwick_v1_s3', 'fogwick_v1_s4', KREA]; } } };   // unbekannt = alles als offen behandeln

// ==================== Im Spiel ====================
if (!window.SLOTS || window.ZGAST /* 58-ZUSAMMEN: der Gast sichert nichts */) return;
const key = SLOTS.key || 'fogwick_v1';   // Platz 1–4 oder Kreativstadt
if (/[?&]new=1\b/.test(location.search) && st(key)) stSetz(key, null);   // neue Stadt auf diesem Platz: neue Kennung, die alte bleibt online
try { !window.FOGWICK_DEMO && navigator.locks && navigator.locks.request('fogwick-auf:' + key, () => new Promise(() => {})); } catch (e) { /* egal */ }   // immer, auch ohne Profil: das Menü könnte in einem anderen Tab gerade eines anlegen
if (/^fogwick_zwelt_/.test(key)) return;   // 63-ONLINETAB: gemeinsame Welten bleiben auf diesem Gerät (sonst landeten sie online auf dem Platz einer normalen Stadt)
if (!an() || !kann) return;
let laeuft = false, zuletzt = 0, letzteQ = '';
const stoert = () => !!(window.DEV && (DEV.test || DEV.busy)) || !!(window.BENCH && BENCH.running);
// Zweite Sicherung neben der Sperre: hat ein anderer Tab diesem Platz unter dem laufenden Spiel einen geholten Stand gegeben, fragt das Menü, statt ihn zu überschreiben
let geholt = (st(key) || {}).h;
addEventListener('storage', ev => { if (ev.key !== key && ev.key !== K_ST) return; const e = st(key); if (e && e.h && e.h !== geholt) { geholt = e.h; e.fremd = 1; e.konf = e.v; stSetz(key, e); } });
// „Neues Spiel“ im Spielmenü ersetzt die Stadt auf diesem Platz: Merkzettel lösen, die alte Stadt bleibt online, wie sie ist. (Teststadt und Belastungstest ändern den Platz nicht.)
const resetHuelle = () => { const o = window.G && G.reset; if (!o || o._on) return; G.reset = function () { const v = lies(key), r = o.apply(this, arguments); if (v && lies(key) !== v) { stSetz(key, null); geholt = undefined; letzteQ = ''; } return r; }; G.reset._on = 1; };
async function sichern(sofort) {
  if (laeuft || !P() || stoert()) return; const t = Date.now(), e = st(key); if (t - zuletzt < (sofort ? 45000 : e && e.kb > 500 ? 2 * ALLE5 : ALLE5)) return;   // große Städte (über 500 KB) alle 10 Minuten: schont mobile Daten
  const raw = lies(key); if (!raw || (e && (e.konf || e.aus))) return; const q = kurz(raw); if (q === letzteQ || (e && e.q === q)) return;
  laeuft = true; zuletzt = t;
  try { const r = await allein(() => hoch(key)); if (r && (r.ok || r.gleich)) letzteQ = q; else if (r && r.err === 'netz') zuletzt = t - ALLE5 + 60000; } catch (err) { /* still weiterspielen */ } finally { laeuft = false; }
}
addEventListener('load', () => {
  resetHuelle();
  zuletzt = Date.now() - ALLE5 + 90000;   // erstes Mal frühestens 90 s nach dem Start
  setInterval(() => sichern(false), 20000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(() => sichern(true), 0); });   // sim.js hat da gerade gespeichert
  addEventListener('online', () => { zuletzt = Math.min(zuletzt, Date.now() - ALLE5 + 5000); });
  setTimeout(() => { try { const v = G.S.v | 0; if (v > SAVE_V) schreib('fogwick_online_v', String(v)); } catch (e) { /* egal */ } }, 20000);
});
FWO.sichern = sichern;
})();
