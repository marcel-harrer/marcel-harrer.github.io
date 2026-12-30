// freunde-spiel.js – 40-FREUNDE: Kern für Freunde (Schau-Stadt packen, prüfen, hochladen, besuchen)
// Läuft wie online-sync.js an drei Stellen mit derselben Datei:
//   · im Hauptmenü (index.html, nach online-sync.js): Bausteine für freunde.js (window.FWFR)
//   · im Spiel (spiel/index.html, nach besuch.js): lädt die gewählte Schau-Stadt höchstens alle 30 Minuten hoch, Knopf „Freunde“ bei den Nachbarn, Besuch
//   · als Worker: Entpacken, Auszug und Packen laufen neben dem Spielbild
// Ohne Profil tut diese Datei nichts: kein Aufruf, kein Zeitgeber, kein Eintrag. Server: online/freunde.sql.
// Hochgeladen wird nie der Spielstand, sondern ein kleiner Auszug: Karte, Häuser, Bewohner (Name, Aussehen). Nicht dabei: Spielername, selbst eingetippte
// Namen von Häusern, Vierteln und Firmen, Tagebuch, Post, Geschichte, Erinnerungen und Beziehungen der Bewohner.
(function () {
'use strict';
const WORKER = typeof document === 'undefined', MAX = 300 * 1024, MAXTXT = 3e6;

// ==================== Auszug und Prüfung (gleich auf beiden Seiten) ====================
// Kurze Schimpfwortliste, gleich wie fogwick.wort_ok in online/freunde.sql
const W_TEIL = /(fick|fotze|hurens|nutte|wichser|schlampe|arschloch|scheiss|missgeburt|schwuchtel|spasti|nigger|nigga|kanake|hitler|siegheil|fuck|bitch|whore|faggot|asshole|penis|vagina|kinderporn|paedoph|padoph|pedoph)/;
const W_GANZ = /(^|[^a-z])(arsch|hure|huren|nazi|nazis|neger|mongo|spast|porno|porn|cunt|slut|rape|rapist|pussy|retard|kkk|vergasen)([^a-z]|$)/, W_VON = '013457@$!äöü', W_NACH = 'oieastasiaou';
const wortOk = s => { const x = String(s).replace(/ß/g, 'ss').toLowerCase().replace(/[013457@$!äöü]/g, c => W_NACH[W_VON.indexOf(c)]); return !W_TEIL.test(x.replace(/[^a-z]/g, '')) && !W_GANZ.test(x); };

const wahl = s => new Set(s.split(' '));
const P_JA = wahl('id first last age sex single arch group group2 role inc look traits interests stats seed home job main st loc act x y bed wake schicht auto wealth hh unit edu moving kochlust mood needs base form geld anim talkT talkW late glow cool lastEmo ziel urge hobby at');
const S_NEIN = wahl('cam player post queue letters wishes rumors goals mainsLeft story tagebuch pins pinB partner partnerTrip nb bst eink sl el ent rep mom mn30 netz lw3n wohl wohn brett arch momente brief');
const B_NEIN = wahl('eigName earned uses leistung custY cust lageAlt');
const F_JA = wahl('foerderKiste legende rat licht baker mieteOk lageTip herz0 besonder viertel dev_city firma26 bankMig earnFix wohl2 wegeFrei wegStrikt wegAb k3orte endlos flMig land31 leb32 wm30 famMig fam28 ort ortPop ortPopDay ortSt ortAuf migTagebuch');   /* erledigte Umbauten alter Stände: sonst liefen sie beim Besuch noch einmal */
const ROH = wahl('ter terAlt flR'), r1 = v => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 10) / 10 : v;
const flach = o => { if (!o || typeof o !== 'object' || Array.isArray(o)) return o; const n = {}; for (const k in o) n[k] = r1(o[k]); return n; };

function auszug(o, leute) {   // aus einem gelesenen Spielstand der Teil, den Freunde sehen dürfen
  const s = {}; for (const k in o) if (!S_NEIN.has(k)) s[k] = o[k];
  for (const k of ['post', 'queue', 'letters', 'wishes', 'rumors', 'goals', 'mainsLeft']) s[k] = [];   /* im Besuch leer, aber da */
  if (s.ledger && typeof s.ledger === 'object') s.ledger = Object.assign({}, s.ledger, { hist: [] });
  const da = new Set();
  s.people = o.people.slice(0, leute).map(p => { const q = {}; for (const k in p) if (P_JA.has(k) && p[k] != null) q[k] = r1(p[k]); for (const k of ['needs', 'stats']) if (q[k]) q[k] = flach(q[k]); da.add(p.id); return q; });
  s.b = o.b.map(b => { const n = {}; for (const k in b) if (!B_NEIN.has(k)) n[k] = b[k]; n.inside = (Array.isArray(b.inside) ? b.inside : []).filter(i => da.has(i)); if (n.paechter && !da.has(n.paechter)) { delete n.paechter; n.betrieb = 'stadt'; } if (n.firma && typeof n.firma === 'object') n.firma = Object.assign({}, n.firma, { name: '' }); return n; });
  if (s.fi29 && typeof s.fi29 === 'object') s.fi29 = Object.assign({}, s.fi29, { l: (Array.isArray(s.fi29.l) ? s.fi29.l : []).filter(f => f && typeof f === 'object').map(f => Object.assign({}, f, { name: '' })), ask: [] });   /* 57-PROFIL: Firmennamen kann man selbst eintippen: nie mitschicken, der Besucher sieht den Namen des Betriebs (firmenNamen) */
  const F = o.flags || {}; s.flags = {}; for (const k in F) if (F_JA.has(k)) s.flags[k] = F[k];
  if (F.viertel && typeof F.viertel === 'object') { s.flags.viertel = {}; for (const k in F.viertel) if (F.viertel[k] && !F.viertel[k].own) s.flags.viertel[k] = F.viertel[k]; }   // selbst getippte Viertel-Namen bleiben daheim
  return s;
}

// Fremde Daten: alles durchgehen. Zahlen begrenzen, Texte entschärfen, gefährliche Schlüssel weg, Menge und Tiefe begrenzen
function reinigen(x) {
  let n = 0;
  const geh = (v, k, t) => {
    if (++n > 700000) throw new Error('Menge');
    if (typeof v === 'number') return Number.isFinite(v) ? Math.max(-1e13, Math.min(1e13, v)) : 0;
    if (typeof v === 'string') { if (ROH.has(k) && t === 1) return v.length <= 40000 ? v : ''; const s = v.slice(0, 160).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff<>`\\]/g, '').replace(/"/g, '”').replace(/'/g, '’'); return wortOk(s) ? s : ''; }
    if (typeof v === 'boolean' || v == null) return v == null ? null : v;
    if (typeof v !== 'object' || t > 9) return null;
    if (Array.isArray(v)) { if (v.length > 30000) throw new Error('Menge'); return v.map(y => geh(y, '', t + 1)); }
    const o = {}; for (const y of Object.keys(v)) if (/^[\w.,:|+ äöüÄÖÜß-]{1,60}$/.test(y) && !/^(__proto__|constructor|prototype|toString|valueOf|hasOwnProperty)$/.test(y)) o[y] = geh(v[y], y, t + 1); return o;
  };
  return geh(x, '', 0);
}
const zw = (v, a, b, d) => typeof v === 'number' && v >= a && v <= b ? v : d;
function pruefen(roh) {   // → sauberer Stand oder wirft. Danach geht er noch durch cleanTown in besuch.js
  if (!roh || typeof roh !== 'object' || !Array.isArray(roh.people) || !Array.isArray(roh.b) || typeof roh.ter !== 'string' || roh.ter.length > 40000 || roh.people.length > 400 || roh.b.length > 2500) throw new Error('Inhalt');
  const s = auszug(reinigen(roh), 400); if (s.people.length && !s.people.every(p => p && Number.isInteger(p.id))) throw new Error('Inhalt');
  s.day = Math.floor(zw(s.day, 0, 1e6, 1)); s.time = zw(s.time, 0, 0.9999, 0.5); s.gold = zw(s.gold, -1e9, 1e9, 0); s.ansehen = zw(s.ansehen, 0, 1e7, 0); s.stage = zw(s.stage, 0, 20, 0); s.nextId = zw(s.nextId, 0, 1e9, 1e6);
  s.b = s.b.filter(b => b && Number.isInteger(b.id) && b.id > 0 && Number.isInteger(b.x) && Number.isInteger(b.y) && b.x >= 0 && b.y >= 0 && b.x < 200 && b.y < 200); const ids = new Set(); s.b = s.b.filter(b => !ids.has(b.id) && ids.add(b.id));
  for (const b of s.b) { b.lv = Math.round(zw(b.lv, 1, 10, 1)); b.v = Math.round(zw(b.v, 0, 99, 0)); b.r = Math.round(zw(b.r, 0, 3, 0)); for (const k of ['uses', 'earned', 'cust', 'custY']) b[k] = 0; }
  for (const p of s.people) { p.age = zw(p.age, 0, 120, 30); p.x = zw(p.x, 0, 4000, 0); p.y = zw(p.y, 0, 4000, 0); p.first = String(p.first || 'Robin').slice(0, 24); p.last = String(p.last || 'Vale').slice(0, 24);
    Object.assign(p, { mem: [], why: [], knows: {}, visits: {}, rel: {}, soldOut: {}, path: null, stress: 0, fav: 0, favMax: 0, vorrat: 2, skip: -1, wegM: 0, markeAn: false, _works: false });   /* was der Auszug weglässt, die Simulation aber erwartet */
    for (const k of ['mood', 'base', 'form', 'geld', 'glow', 'cool', 'late', 'anim', 'seed', 'home', 'job', 'loc', 'inc', 'kochlust']) p[k] = zw(p[k], -1e10, 1e10, 0); p.wake = zw(p.wake, 0, 24, 7); p.bed = zw(p.bed, 0, 30, 22);
    const N = p.needs && typeof p.needs === 'object' ? p.needs : {}; for (const k of Object.keys(N)) N[k] = zw(N[k], 0, 100, 70); p.needs = N;
    const Q = p.stats && typeof p.stats === 'object' ? p.stats : {}; for (const k of ['gesellig', 'mut', 'ordnung', 'neugier', 'herz', 'fleiss', 'aberglaube']) Q[k] = zw(Q[k], 0, 10, 5); p.stats = Q; }
  return s;
}

// ==================== Worker ====================
if (WORKER) {
  try { importScripts('speicher.js' + self.location.search); } catch (e) { /* meldet sich beim ersten Auftrag */ }
  const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''), sha = async b => hex(await crypto.subtle.digest('SHA-256', b));
  const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 24576) s += btoa(String.fromCharCode.apply(null, a.subarray(i, i + 24576))); return s; };
  const OPS = {
    async packen(m) {
      const o = FWSPEICHER.lesen(m.raw); if (!o || !Array.isArray(o.people) || !Array.isArray(o.b) || typeof o.ter !== 'string') return { ok: false, err: 'kaputt' };
      for (const n of [250, 160, 90]) {   // sehr große Städte: weniger Bewohner zeigen, die Karte bleibt ganz
        const t = new TextEncoder().encode(JSON.stringify(auszug(o, n))), a = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
        if (a.length <= MAX) return { ok: true, daten: b64(a), dsha: await sha(a), kb: Math.round(a.length / 1024), kopf: { day: o.day | 0, pop: o.people.length, v: o.v | 0 } };
      }
      return { ok: false, err: 'gross' };
    },
    async auspacken(m) {
      const t = atob(m.daten), a = new Uint8Array(t.length); for (let i = 0; i < a.length; i++) a[i] = t.charCodeAt(i); if (a.length > MAX || await sha(a) !== m.dsha) throw new Error('Prüfsumme');
      const r = new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(), T = []; let n = 0; for (;;) { const x = await r.read(); if (x.done) break; n += x.value.length; if (n > MAXTXT) { r.cancel(); throw new Error('Menge'); } T.push(x.value); }   // kleines Paket, riesiger Inhalt: abbrechen
      return { ok: true, s: pruefen(JSON.parse(await new Blob(T).text())) };
    },
  };
  self.onmessage = async e => { const m = e.data; let r; try { r = await OPS[m.op](m); } catch (err) { r = { ok: false, err: 'kaputt', was: String(err && err.message || err).slice(0, 120) }; } self.postMessage({ nr: m.nr, r }); };
  return;
}

// ==================== Seite ====================
const F = window.FWO; if (!F) return;
const SRC = (document.currentScript && document.currentScript.src) || '', K = 'fogwick_fr', K_CODE = 'fogwick_fr_code', H30 = 30 * 60000;
if (!window.SLOTS && !window.FOGWICK_DEMO) { const c = /[#&]f=([2-9A-HJ-NP-Z]{6})\b/i.exec(location.hash); if (c) { F.schreib('fogwick_online_an', '1'); try { sessionStorage.setItem(K_CODE, c[1].toUpperCase()); history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* egal */ } } }   // Freundes-Link geöffnet (nur im Menü)
if (!F.an()) return;

let W = null, nr = 0; const offen = new Map();
const arbeit = (op, m) => new Promise(ok => {
  if (!F.kann) return ok({ ok: false, err: 'alt' });
  try {
    if (!W) { W = new Worker(SRC); W.onmessage = e => { const f = offen.get(e.data.nr); offen.delete(e.data.nr); f && f(e.data.r); if (!offen.size) { W.terminate(); W = null; } }; W.onerror = () => { for (const f of offen.values()) f({ ok: false, err: 'netz' }); offen.clear(); try { W.terminate(); } catch (e) { /* egal */ } W = null; }; }
    const n = ++nr; offen.set(n, ok); W.postMessage(Object.assign({ nr: n, op }, m));
  } catch (e) { ok({ ok: false, err: 'netz' }); }
});
const rpc = (fn, a) => { const p = F.P(); return p ? F.rpc(fn, Object.assign({ p_key: p.k }, a)) : Promise.resolve({ ok: false, err: 'schluessel' }); };

// Merkzettel: { wahl = Kennung der Schau-Stadt, q = Kurzvergleich, t = zuletzt hochgeladen, bis = vorher nicht versuchen }
const zettel = () => F.jl(K, {}), merke = o => F.schreib(K, JSON.stringify(Object.assign(zettel(), o)));
const setzWahl = id => { const z = zettel(); if ((z.wahl || null) !== (id || null)) merke({ wahl: id || null, q: '', t: 0, bis: 0 }); };
const schauKey = () => { const w = zettel().wahl, a = F.stAlle(); return (w && Object.keys(a).find(k => a[k].id === w && a[k].v && F.lies(k))) || ''; };
let laeuft = false;
async function schauHoch(sofort) {   // { ok } | { err } | null = nichts zu tun
  if (laeuft || !F.P() || !F.kann) return null; const z = zettel(), key = schauKey(), j = Date.now(); if (!key) return null;
  const raw = F.lies(key), q = F.kurz(raw); if (q === z.q || j < (z.bis || 0) || (!sofort && j - (z.t || 0) < H30)) return null;
  laeuft = true;
  try {
    const pk = await arbeit('packen', { raw }); if (!pk.ok) { merke({ q, bis: j + H30 }); return pk; }
    const r = await rpc('fw_schau_hoch', { p_stadt: z.wahl, p_dsha: pk.dsha, p_kopf: Object.assign({ bau: F.BAU }, pk.kopf), p_daten: pk.daten });
    if (zettel().wahl !== z.wahl) return null;   // inzwischen anders gewählt
    if (r.ok) merke({ q, t: Date.now(), bis: 0, kb: pk.kb }); else if (r.err === 'aus') setzWahl(null); else if (r.err === 'andere') setzWahl(r.stadt); else merke({ bis: Date.now() + (r.warte ? r.warte * 1000 : r.err === 'netz' ? 120000 : H30) });
    return r;
  } finally { laeuft = false; }
}
async function liste() { const r = await rpc('fw_freunde', {}); if (r.ok) setzWahl(r.schau && r.schau.stadt); return r; }
async function hole(id) {   // Schau-Stadt eines Freundes, schon geprüft
  const r = await rpc('fw_besuch', { p_id: id }); if (!r.ok) return r; if (F.neuer(r.kopf)) return { ok: false, err: 'neuer' };
  const x = await arbeit('auspacken', { daten: r.daten, dsha: r.dsha }); return x.ok ? { ok: true, name: r.name, pop: r.kopf && r.kopf.pop | 0, s: x.s } : { ok: false, err: x.err === 'alt' ? 'alt' : 'kaputt' };
}

// Porträts: gleiche Reihenfolge wie BILDER in online.js (gespeichert ist nur die Nummer)
const BILDER = ['baeuerin', 'popper', 'kellnerin', 'jogger', 'punk', 'gothic', 'bauer', 'aerobic', 'rocker', 'oma', 'polizistin', 'gothic2'], porU = {};
const portrait = n => { n = BILDER[n] ? n : 0; if (!porU[n]) try { porU[n] = PEOPLEART.portrait(PEOPLEART.preset(BILDER[n]), 'happy', 48).toDataURL(); } catch (e) { return ''; } return porU[n]; };

const FR = window.FWFR = { rpc, liste, hole, schauHoch, setzWahl, zettel, merke, wortOk, portrait, arbeit, K_CODE, paket: null };

// ==================== Im Spiel ====================
if (!window.SLOTS || !window.BESUCH) return;
const TX = {
  de: { btn: 'Freunde', t: 'Deine Freunde', nix: 'Noch keine Freunde. Im Hauptmenü unter Profil → Freunde kannst du welche hinzufügen.', mehr: 'Hinzufügen und verwalten kannst du deine Freunde im Hauptmenü unter Profil → Freunde.', z0: 'Heute da', z1: 'Diese Woche da', z2: 'Diesen Monat da', z3: 'Länger nicht da', tag: 'Tag {d}', keine: 'zeigt keine Stadt', go: 'Besuchen', zu: 'Zurück', laedt: 'Einen Moment …',
    netz: 'Gerade keine Verbindung. Versuch es bitte später noch einmal.', e_keine: 'Diese Stadt wird gerade nicht gezeigt.', neuer: 'Diese Stadt braucht eine neuere Fassung. Lade Fogwick bitte neu.', kaputt: 'Diese Stadt ließ sich nicht öffnen.', bald: 'Das ging etwas zu schnell. Warte bitte ein paar Minuten.', fehlt: 'Ihr seid nicht mehr befreundet.' },
  en: { btn: 'Friends', t: 'Your friends', nix: 'No friends yet. You can add some in the main menu under Profile → Friends.', mehr: 'You can add and manage friends in the main menu under Profile → Friends.', z0: 'Here today', z1: 'Here this week', z2: 'Here this month', z3: 'Not here for a while', tag: 'Day {d}', keine: 'shows no town', go: 'Visit', zu: 'Back', laedt: 'One moment …',
    netz: 'No connection right now. Please try again later.', e_keine: 'This town isn’t on show right now.', neuer: 'This town needs a newer version. Please reload Fogwick.', kaputt: 'This town couldn’t be opened.', bald: 'That was a little too fast. Please wait a few minutes.', fehlt: 'You are no longer friends.' },
};
const T = (k, o) => { let s = (window.LANG === 'en' ? TX.en : TX.de)[k] || k; for (const q in o || {}) s = s.split('{' + q + '}').join(o[q]); return s; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), fehler = r => T(r.err === 'keine' ? 'e_keine' : TX.de[r.err] && /^(neuer|kaputt|bald|fehlt)$/.test(r.err) ? r.err : 'netz');

{ const st = document.createElement('style'); st.textContent = 'body.fr-visit #khud,body.fr-visit #nw-bell,body.fr-visit #toasts,body.fr-visit .rpf{display:none!important}'; document.head.appendChild(st); }   // Post, Glocke und Pfeile gehören dem Gastgeber

// Firmen heißen beim Besuch wie ihr erster Betrieb (selbst eingetippte Namen kommen nie mit)
function firmenNamen() { try { const S = G.S, bn = id => { const b = S.b.find(x => x.id === id); return b ? String(SIM.bn(b)).slice(0, 28) : ''; }; for (const f of (S.fi29 && S.fi29.l) || []) if (!f.name) f.name = bn((f.mem || [])[0]) || 'Fogwick'; for (const b of S.b) if (b.firma && !b.firma.name) { const f = ((S.fi29 && S.fi29.l) || []).find(x => x.id === b.firma.fid); b.firma.name = f ? f.name : bn(b.id); } } catch (e) { /* egal */ } }
function ankunft() { firmenNamen(); try { const b = G.S.b.find(q => q.t === 'rathaus') || G.S.b[0], d = b && G.BDEF[b.t]; if (b) G.focus((b.x + (d.w || 1) / 2) * 16, (b.y + (d.h || 1) / 2) * 16); } catch (e) { /* egal */ } }   // vor dem Rathaus
// Besuch aus dem laufenden Spiel. x = { name, s } schon geprüft
async function los(x) {
  const U = window.ui, toast0 = U && U.toast; document.body.classList.add('fr-visit'); if (U) U.toast = () => {};   // Meldungen der fremden Stadt gehen den Gast nichts an
  const r = await BESUCH.visit({ frei40: 1, obj: { v: 1, n: x.name, t: 'Fogwick', sid: '', d: Date.now(), s: x.s }, flags: x.s.flags });
  if (BESUCH.visiting) ankunft();
  if (!BESUCH.visiting) { document.body.classList.remove('fr-visit'); if (U) U.toast = toast0; }
  return r && r.msg ? r.msg : '';
}
async function dlg() {
  if (BESUCH.visiting) return; const kopf = '<h3>' + esc(T('t')) + '</h3>', fuss = '<div class="nx-msg" id="fr-msg"></div><div class="nx-r"><button class="ghost" id="fr-zu">' + esc(T('zu')) + '</button></div>';
  const bau = h => { const c = BESUCH.karte(kopf + '<div class="nx-l">' + h + '</div>' + fuss); c.querySelector('#fr-zu').onclick = BESUCH.open; return c; };
  let c = bau('<p>' + esc(T('laedt')) + '</p>'); const r = await liste(); if (!c.isConnected) return; if (!r.ok) { c.querySelector('.nx-l').innerHTML = ''; c.querySelector('#fr-msg').textContent = fehler(r); return; }
  c = bau((r.freunde.length ? r.freunde.map((f, i) => '<div class="nx-fr"><img alt="" src="' + portrait(f.bild) + '" style="width:44px;height:44px;flex:none;image-rendering:pixelated;background:#ead6a4;border:2px solid var(--wood,#8a5228);border-radius:6px"><div><b>' + esc(f.name) + '</b><small>' + esc(T('z' + (f.zuletzt & 3)) + ' · ' + (f.stadt ? T('tag', { d: (f.stadt.day | 0) + 1 }) : T('keine'))) + '</small></div>' + (f.stadt ? '<button class="pri" data-i="' + i + '">' + esc(T('go')) + '</button>' : '') + '</div>').join('') : '') + '<p class="nx-s">' + esc(T(r.freunde.length ? 'mehr' : 'nix')) + '</p>');
  c.querySelectorAll('[data-i]').forEach(b => { b.onclick = async () => { if (dlg.an) return; dlg.an = 1; const m = c.querySelector('#fr-msg'); m.textContent = T('laedt'); try { const f = r.freunde[+b.dataset.i], x = await hole(f.id); if (!c.isConnected) return; if (!x.ok) { m.textContent = fehler(x); return; } const e = await los(x); if (e && m.isConnected) m.textContent = e; } finally { dlg.an = 0; } }; });
}
Object.assign(FR, { knopf: () => F.P() ? '<button id="nx-fre" style="grid-column:1/-1">' + esc(T('btn')) + '</button>' : '', dlg });

if (window.GAST40) {   // direkter Besuch aus dem Hauptmenü (gast40.js hat schon die fremde Stadt gestartet)
  document.body.classList.add('fr-visit'); try { ui.toast = () => {}; } catch (e) { /* egal */ } BESUCH.gast();
  addEventListener('load', () => BESUCH.gast());   // später geladene Dateien auch absichern
  if (!GAST40.da) return; ankunft(); const da = () => { try { window.parent.postMessage({ fogwick: 'besuchda' }, '*'); } catch (e) { /* egal */ } }; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(da, 60))); return;   /* nicht auf das Lade-Ereignis warten: das kommt erst viel später */
}
if (!F.P()) return;
addEventListener('load', () => {
  setTimeout(() => { if (F.P()) liste(); }, 75000);   // auf einem anderen Gerät gewählt? Einmal nachsehen
  setInterval(() => { if (!document.hidden && !(window.DEV && (DEV.test || DEV.busy)) && !BESUCH.visiting) schauHoch(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !BESUCH.visiting) setTimeout(() => schauHoch(), 0); });
});
})();
