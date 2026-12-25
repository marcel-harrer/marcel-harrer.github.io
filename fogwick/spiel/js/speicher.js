// speicher.js – 32-SPEICHER: kleiner Spielstand im localStorage (Marker 32-SPEICHER)
// Problem: 900 Einwohner = 6,4 Mio. Zeichen JSON, Safari/iPhone erlaubt ~5 MB → Speichern scheiterte still.
// Lösung (verlustfrei, eigener Code, keine Fremd-Bibliothek):
//  1. Beziehungen p.rel ({id: Zahl}, ~50 % des Stands) werden als kurzer Text gepackt ("Abstand:Wert", aufsteigende IDs).
//  2. Der ganze JSON-Text wird mit eigener LZW-Kompression (Verfahren wie lz-string) in 15-Bit-UTF-16-Zeichen geschrieben
//     (Zeichen 32 … 32799, keine Surrogate → sicher für Safari/Chrome/Firefox).
// Kennung am Anfang: "FWZ1". Alles ohne Kennung ist ein alter, unkomprimierter JSON-Stand und wird normal gelesen.
// Aufbau: "FWZ1" + kleiner Kopf als JSON (Tag, Einwohner, Name, Kapitel – fürs Städte-Menü ohne Entpacken) + "\n" + Daten.
// Nutzung: FWSPEICHER.pack(obj) → Text, FWSPEICHER.lesen(text) → Objekt (alt oder neu) bzw. wirft bei Unsinn,
//          FWSPEICHER.kopf(text) → kleiner Kopf (nur neue Stände, sonst null), FWSPEICHER.istNeu(text).
// Schreiben ohne Ruckeln: FWSPEICHER.schreiben(key, machObj, sofort) – Momentaufnahme sofort (JSON), das Packen läuft
//   in kleinen Häppchen (~5 ms, eins je Bild); sofort=true (Tab weg, Stadt wechseln) packt und schreibt sofort.
//   Beim Verlassen der Seite (pagehide) wird ein angefangenes Packen sofort fertig gemacht.
// Scheitert das Schreiben (Speicher voll), kommt einmal ein freundlicher Hinweis (Toast) – kein stilles Verlieren mehr.
// Wird im Spiel (spiel/index.html, vor sim.js) und im Hauptmenü (index.html, vor menu.js) geladen.
(function (root) {
  'use strict';
  const TAG = 'FWZ1', RTAG = '\u0001';   // RTAG: gepackte Beziehungen beginnen mit diesem Steuerzeichen (kommt in echten Daten nie vor)

  // ---------- 1. Beziehungen packen (nur wenn ALLE Schlüssel ganze Zahlen ≥ 0 und alle Werte ganze Zahlen sind) ----------
  function relPack(r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return r;
    const a = []; let prev = 0, first = true;
    for (const k in r) {   // ganzzahlige Schlüssel kommen in JS immer aufsteigend → Reihenfolge bleibt beim Entpacken gleich
      const v = r[k], id = +k;
      if (!(id >= 0) || String(id) !== k || !Number.isInteger(v) || (!first && id <= prev)) return r;   // etwas Ungewöhnliches: unverändert lassen
      a.push((id - prev) + ':' + v); prev = id; first = false;
    }
    return first ? r : RTAG + a.join(',');
  }
  function relUnpack(s) {
    if (typeof s !== 'string' || s[0] !== RTAG) return s;
    const o = {}; let id = 0; const parts = s.slice(1).split(',');
    for (const x of parts) { const i = x.indexOf(':'); id += +x.slice(0, i); o[id] = +x.slice(i + 1); }
    return o;
  }
  const mapPeople = (o, fn) => {
    const one = p => { if (p && p.rel != null) { const r = fn(p.rel); if (r !== p.rel) { p = Object.assign({}, p); p.rel = r; } } return p; };
    const n = Object.assign({}, o);
    if (Array.isArray(o.people)) n.people = o.people.map(one);
    if (Array.isArray(o.queue)) n.queue = o.queue.map(q => q && Array.isArray(q.members) ? Object.assign({}, q, { members: q.members.map(one) }) : q);
    return n;
  };
  const relInPlace = o => {   // beim Laden: frisch geparstes Objekt direkt umbauen (keine Kopie nötig)
    const fix = p => { if (p && typeof p.rel === 'string') p.rel = relUnpack(p.rel); };
    if (o && Array.isArray(o.people)) o.people.forEach(fix);
    if (o && Array.isArray(o.queue)) o.queue.forEach(q => q && Array.isArray(q.members) && q.members.forEach(fix));
    return o;
  };

  // ---------- 2. LZW → 15 Bit je Zeichen ----------
  // Codes: 0 = neues 8-Bit-Zeichen, 1 = neues 16-Bit-Zeichen (nur Bekanntmachen, keine Ausgabe), 2 = Ende, ab 3 Wörterbuch.
  // Wörterbuch beim Packen als Zahlen-Map (Präfix-Code * 65536 + Zeichen) → schnell auch bei Millionen Zeichen.
  // Ist das Wörterbuch voll (MAXD Einträge), wird es weiter benutzt, aber nicht mehr erweitert (begrenzt den Speicher am Handy).
  let MAXD = 1 << 18;
  // eigene Hash-Tabelle (offene Adressierung, Int32Array) statt Map: deutlich schneller bei großen Ständen
  const HB = 19, HN = 1 << HB, HM = HN - 1;
  let hK1 = null, hK2 = null, hV = null, hJob = 0;   // hJob: welcher Pack-Lauf die Tabelle gerade benutzt
  const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
  function zipJob(str, prefix) {   // → { run(bis) → true wenn fertig, out }
    const id = ++hJob, out = [prefix]; let acc = 0, pos = 0, buf = [];   // acc: angefangenes 15-Bit-Zeichen mit pos Bits (höchstes Bit zuerst)
    const flush = () => { out.push(String.fromCharCode.apply(null, buf)); buf = []; };
    const put = (v, n) => { while (n > 0) { const k = Math.min(n, 15 - pos); n -= k; acc = (acc << k) | ((v >>> n) & ((1 << k) - 1)); pos += k; if (pos === 15) { buf.push(acc + 32); acc = 0; pos = 0; if (buf.length === 8192) flush(); } } };
    if (!hK1) { hK1 = new Int32Array(HN); hK2 = new Int32Array(HN); hV = new Int32Array(HN); }
    hV.fill(0);   // 0 = frei (Codes beginnen bei 3)
    const K1 = hK1, K2 = hK2, VV = hV, chars = new Map(), MX = Math.min(MAXD, HN >> 1), L = str.length;
    let next = 3, bits = 2, cur = -1, i = 0;
    const code = v => { while (next > (1 << bits)) bits++; put(v, bits); };
    const J = { out: null, done: false, run(bis) {
      if (J.done) return true; if (hJob !== id) throw new Error('FWZ1 Lauf überholt');
      while (i < L) {
        const end = Math.min(L, i + 4096);
        for (; i < end; i++) {
          const c = str.charCodeAt(i);
          if (cur !== -1) {
            let h = (Math.imul(cur, 0x9E3779B1) ^ Math.imul(c, 0x85EBCA6B)) >>> (32 - HB), hit = 0;
            for (;;) { const v = VV[h]; if (v === 0) break; if (K1[h] === cur && K2[h] === c) { hit = v; break; } h = (h + 1) & HM; }
            if (hit) { cur = hit; continue; }
            code(cur); if (next < MX) { K1[h] = cur; K2[h] = c; VV[h] = next++; }
          }
          let cc = chars.get(c);
          if (cc === undefined) { if (c < 256) { code(0); put(c, 8); } else { code(1); put(c, 16); } chars.set(c, cc = next++); }
          cur = cc;
        }
        if (i < L && bis != null && now() >= bis) return false;
      }
      if (cur !== -1) code(cur);
      code(2);
      if (pos) put(0, 15 - pos);
      flush(); J.out = out.join(''); J.done = true; str = null; return true;
    } };
    return J;
  }
  function zip(str, prefix) { const j = zipJob(str, prefix == null ? TAG + '\n' : prefix); j.run(null); return j.out; }
  function unzip(s) {
    if (s.slice(0, 4) !== TAG) throw new Error('kein FWZ1');
    const L = s.length, MX = Math.min(MAXD, HN >> 1); let idx = s.indexOf('\n') + 1, acc = 0, pos = 0;   // pos = noch unbenutzte Bits in acc
    if (idx <= 0) throw new Error('FWZ1 ohne Kopf');
    const get = n => { let r = 0; while (n > 0) { if (pos === 0) { if (idx >= L) throw new Error('FWZ1 zu kurz'); acc = s.charCodeAt(idx++) - 32; pos = 15; } const k = Math.min(n, pos); pos -= k; n -= k; r = (r << k) | ((acc >>> pos) & ((1 << k) - 1)); } return r; };
    const dict = [null, null, null], parts = [];
    let bits = 2, prev = null, pend = false;   // pend: Eintrag prev+? ist beim Packen schon angelegt, das Zeichen kennt man erst jetzt
    for (;;) {
      const E = dict.length + (pend ? 1 : 0); while (E > (1 << bits)) bits++;
      const c = get(bits);
      if (c === 2) break;
      if (c === 0 || c === 1) { const ch = String.fromCharCode(get(c === 0 ? 8 : 16)); if (pend) { dict.push(prev + ch); pend = false; } dict.push(ch); continue; }
      let w;
      if (c < dict.length) w = dict[c];
      else if (pend && c === dict.length) w = prev + prev[0];
      else throw new Error('FWZ1 kaputt');
      if (pend) dict.push(prev + w[0]);
      parts.push(w); prev = w; pend = dict.length < MX;
    }
    return parts.join('');
  }

  // ---------- Kopf (Städte-Menü) + Momentaufnahme ----------
  function kopfVon(o) { const F = (o && o.flags) || {}; return { v: o && o.v, day: o && o.day, pop: o && Array.isArray(o.people) ? o.people.length : 0, player: o && o.player && o.player.name ? { name: String(o.player.name).slice(0, 40) } : null, flags: { kapitel: F.kapitel || 0, free: F.free ? 1 : 0 } }; }
  const prefixOf = o => TAG + JSON.stringify(kopfVon(o)) + '\n';   // JSON.stringify schreibt nie ein echtes \n → sicherer Trenner
  const snap = o => JSON.stringify(mapPeople(o, relPack));

  // ---------- Schreiben (gestaffelt) + Hinweis bei vollem Speicher ----------
  const W = { job: null, key: '', warte: null, warn: false, fehl: 0, ok: 0, last: null };
  const tx = (de, en) => ((root.LANG || (root.document && document.documentElement.lang)) === 'en' ? en : de);
  function hinweis() {
    if (W.warn) return; W.warn = true;
    const m = tx('Achtung: Dein Spielstand passt gerade nicht mehr in den Browser-Speicher. Schließe andere Fogwick-Tabs oder gib im Browser Speicher frei – Fogwick versucht es beim nächsten Speichern wieder.',
      'Heads-up: your save no longer fits into the browser storage right now. Close other Fogwick tabs or free up browser storage – Fogwick will try again on the next save.');
    try { if (root.ui && ui.toast) ui.toast(m, false, true); else console.warn(m); } catch (e) { /* egal */ }
  }
  function ablegen(key, txt) {
    const t0 = now();
    try { localStorage.setItem(key, txt); W.ok++; W.warn = false; W.last = { ok: 1, len: txt.length, ms: Math.round(now() - t0) }; return true; }
    catch (e) { W.fehl++; W.last = { ok: 0, len: txt.length, err: String(e && e.name || e) }; hinweis(); return false; }
  }
  // Takt: je Bild genau ein Häppchen von ~5 ms direkt nach dem Zeichnen (rAF → setTimeout 0). Kein requestIdleCallback:
  // auf einem ausgelasteten Handy gibt es nie Leerlauf, dann würde das Packen Minuten dauern. Ohne rAF (Tab im Hintergrund) Zeitgeber.
  // Häppchen-Größe passt sich an: 5 ms, auf langsamen Geräten (lange Bilder) bis 10 % der Bilddauer, höchstens 16 ms.
  let lastGo = 0;
  const idle = fn => { let done = false; const go = () => { if (done) return; done = true; const t = now(), fd = lastGo ? t - lastGo : 16; lastGo = t; fn(t + Math.max(5, Math.min(16, fd * 0.1))); };
    if (root.requestAnimationFrame) { requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 250); } else setTimeout(go, 16); };
  function weiter(J) {
    idle(bis => {
      if (W.job !== J) return;   // abgebrochen oder überholt
      let fertig = false; try { fertig = J.z.run(bis); } catch (e) { W.job = null; return; }
      if (!fertig) { weiter(J); return; }
      W.job = null; ablegen(J.key, J.z.out); J.ms = Math.round(now() - J.t0);
      const w = W.warte; W.warte = null; if (w) starten(w.key, w.mach);   // inzwischen wurde wieder gespeichert → neue Momentaufnahme
    });
  }
  function starten(key, mach) {
    lastGo = 0;
    let o; try { o = mach(); } catch (e) { console.warn(e); return; }
    if (!o) return;
    const J = { key, t0: now(), z: zipJob(snap(o), prefixOf(o)) }; W.job = J; weiter(J);
  }
  function schreiben(key, mach, sofort) {
    if (sofort) { W.job = null; W.warte = null; const o = mach(); if (!o) return false; return ablegen(key, zip(snap(o), prefixOf(o))); }
    if (W.job) { W.warte = { key, mach }; return true; }   // läuft schon: danach einmal frisch
    starten(key, mach); return true;
  }
  function fertigMachen() { const J = W.job; if (!J) return false; W.job = null; try { J.z.run(null); ablegen(J.key, J.z.out); } catch (e) { return false; } const w = W.warte; W.warte = null; if (w) schreiben(w.key, w.mach, true); return true; }
  function abbrechen() { W.job = null; W.warte = null; }
  if (root.addEventListener) root.addEventListener('pagehide', () => { try { fertigMachen(); } catch (e) { /* egal */ } });

  // ---------- öffentlich ----------
  const istNeu = raw => typeof raw === 'string' && raw.slice(0, 4) === TAG;
  function pack(obj) { return zip(snap(obj), prefixOf(obj)); }
  function lesen(raw) { if (raw == null) return null; return istNeu(raw) ? relInPlace(JSON.parse(unzip(raw))) : JSON.parse(raw); }
  function kopf(raw) { if (!istNeu(raw)) return null; const i = raw.indexOf('\n'); try { return JSON.parse(raw.slice(4, i)); } catch (e) { return null; } }
  root.FWSPEICHER = { TAG, pack, lesen, kopf, istNeu, zip, unzip, relPack, relUnpack, schreiben, fertigMachen, abbrechen,
    get busy() { return !!W.job; }, get stat() { return { ok: W.ok, fehl: W.fehl, last: W.last }; }, set maxd(v) { MAXD = v; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.FWSPEICHER;
})(typeof window !== 'undefined' ? window : globalThis);
