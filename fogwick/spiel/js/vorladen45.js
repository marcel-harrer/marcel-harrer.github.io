// 45-VORLADEN (js/vorladen45.js): feine Grafik (HD) vorher laden statt beim Wischen.
//  1 Die Ladeseite mit dem Bus (index.html) bleibt höchstens MAX ms länger stehen (nur, bis der sichtbare Ausschnitt fein ist); der Rest läuft still im Spiel weiter
//  2 Fertige feine Modelle bleiben im Gerät: eigene Datenbank „fogwick_hd“ (IndexedDB) – nie im Speicher der Städte; Schlüssel = Prüfsumme der Zeichendateien
//  3 Im Spiel in Leerlauf-Zeit weiter: zuerst in Wischrichtung, dann ringsum, bis die ganze Stadt fein da ist (Feinheit 2; Feinheit 4 bleibt nur für den Ausschnitt)
// Haken (45-VORLADEN): nahdetail.js (NAH.vor), render.js (VIEW.vor45, Bildschleife, weiches Einblenden), index.html (Skriptzeile früh; die Ladeseite fragt VOR45.haelt und VOR45.anteil).
// Prüfen: ?vor=0 = alles aus (wie früher). VOR45.stand zeigt Zahlen.
(() => {
'use strict';
const q = new URLSearchParams(location.search), ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, now = () => performance.now(), safe = (f, d) => { try { return f(); } catch (e) { return d; } };
if (q.get('vor') === '0' || q.has('bench')) return;
const FINGER = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches), MB = 1048576;
const hdAus = () => window.GQ && GQ.hd === 'aus' || window.GRAFIK && GRAFIK.choice === 'low' || (!window.GRAFIK && (ls('fogwick_grafik') === 'low' || safe(() => JSON.parse(ls('fogwick_gopt') || '{}').hd, '') === 'aus'));
const FRISCH = q.get('new') === '1' || q.get('kreativ') === 'neu';
const V = window.VOR45 = { deckt: false, richtung: [0, 0], stand: {}, db: null };

// ---------- Absturz-Schutz: endete die letzte Sitzung mitten im Vorladen (iPhone wirft die Seite bei Speichermangel weg), wird halb so viel vorgehalten ----------
const MK = 'fogwick_vor45', merk = safe(() => JSON.parse(ls(MK) || '{}'), {}) || {}; let stufe = Math.min(3, (+merk.s || 0) + (merk.l ? 1 : 0));
const schreibe = l => { try { localStorage.setItem(MK, JSON.stringify({ s: stufe, l: l ? 1 : 0 })); } catch (e) { /* kein Platz: egal */ } };
if (merk.l) schreibe(0);
addEventListener('pagehide', () => schreibe(0)); document.addEventListener('visibilitychange', () => { if (document.hidden) schreibe(0); });
const DM = +navigator.deviceMemory || 0, GRENZE = (FINGER ? (DM && DM <= 2 ? 20 : DM && DM <= 3 ? 32 : 48) : 160) * MB / Math.pow(2, stufe);   // Arbeitsspeicher für feine Kacheln

// ---------- 2 Gerätespeicher ----------
const DB = (() => {
  const DECKEL = (FINGER ? 40 : 120) * MB; let db = null, ver = '', idx = null, neu = new Map(), t = 0, aus = false;
  const auf = () => new Promise(ok => { if (!window.indexedDB) return ok(null); const z = setTimeout(() => ok(null), 2500); try { const r = indexedDB.open('fogwick_hd', 1); r.onupgradeneeded = () => { r.result.createObjectStore('m'); r.result.createObjectStore('i'); }; r.onsuccess = () => { clearTimeout(z); r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = r.onblocked = () => { clearTimeout(z); ok(null); }; } catch (e) { clearTimeout(z); ok(null); } });
  const lies = (st, keys) => new Promise(ok => { const out = new Map(); if (!db || !keys.length) return ok(out); try { const x = db.transaction(st), s = x.objectStore(st); for (const k of keys) { const r = s.get(k); r.onsuccess = () => { if (r.result) out.set(k, r.result); }; } x.oncomplete = () => ok(out); x.onerror = x.onabort = () => ok(out); } catch (e) { ok(out); } });
  // viele Modelle auf einmal: Schlüssel-Bereiche zu je 40 Stück (ein Ereignis je Bereich statt eines je Modell)
  const liesViele = keys => new Promise(ok => { const out = new Map(), soll = new Set(keys), alle = [...idx.keys()].sort(); if (!db || !keys.length) return ok(out); try { const x = db.transaction('m'), s = x.objectStore('m');
    for (let i = 0; i < alle.length; i += 40) { const T = alle.slice(i, i + 40); if (!T.some(k => soll.has(k))) continue; const r = s.getAll(IDBKeyRange.bound(T[0], T[T.length - 1])); r.onsuccess = () => { for (const o of r.result) if (o && soll.has(o.k)) out.set(o.k, o); }; } x.oncomplete = () => ok(out); x.onerror = x.onabort = () => ok(out); } catch (e) { ok(out); } });
  // Prüfsumme über alles, was der Bau-Thread lädt (hdworker.js nennt seine Dateien selbst). Je ?v= einmal rechnen und merken; auf dem eigenen Rechner immer neu.
  async function pruefsumme() { const s = [...document.scripts].find(e => /\/render\.js/.test(e.src)); if (!s || !(window.crypto && crypto.subtle)) return ''; const zusatz = window.G36 ? Object.keys(G36.teile).filter(k => G36.teile[k]).join(',') : '', vq = (/\?.*$/.exec(s.src) || [''])[0], mk = 'v' + vq;
    const lokal = /^(localhost|127\.)/.test(location.hostname); let h = lokal || !vq ? '' : (await lies('i', [mk])).get(mk) || '';
    if (!h) { const url = n => s.src.replace(/render\.js/, n), w = await (await fetch(url('hdworker.js'))).text(), n = [...new Set([...w.matchAll(/'([\w-]+\.js)'/g)].map(m => m[1]))].filter(f => !/people|leben-art\.js|aktivitaet/.test(f)); let ges = w;
      for (const x of await Promise.all(n.map(f => fetch(url(f)).then(r => r.ok ? r.text() : '').catch(() => '')))) ges += '\n' + x.length + x;
      h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ges)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
      if (!lokal && vq) try { db.transaction('i', 'readwrite').objectStore('i').put(h, mk); } catch (e) { /* egal */ } }
    return h + '|' + zusatz; }
  const bytes = o => o.rgb.byteLength + o.dep.byteLength + o.sh.byteLength + (o.emi ? o.emi.byteLength : 0);
  return { get an() { return !!db && !!ver && !aus; }, get n() { return idx ? idx.size : 0; },
    async start() { db = await auf(); if (!db) return false; try { ver = await pruefsumme(); } catch (e) { ver = ''; } if (!ver) return false;
      const m = (await lies('i', ['stand'])).get('stand'); if (!m || m.ver !== ver) { idx = new Map(); try { const x = db.transaction(['m', 'i'], 'readwrite'); x.objectStore('m').clear(); x.objectStore('i').put({ ver, l: [] }, 'stand'); } catch (e) { aus = true; } } else idx = new Map(m.l); return !aus; },   // andere Zeichnung → alles Alte weg
    async hol(keys) { if (!this.an) return new Map(); const da = keys.filter(k => idx.has(k)), tag = Math.floor(Date.now() / 864e5); for (const k of da) idx.get(k)[1] = tag; const r = await (da.length > 12 ? liesViele(da) : lies('m', da)); for (const k of da) if (!r.has(k)) idx.delete(k); for (const [k, o] of r) if (!(o && o.rgb instanceof Uint32Array && o.rgb.length === o.w * o.h && o.dep.length === o.rgb.length)) { r.delete(k); idx.delete(k); } return r; },
    leg(k, o) { if (!this.an || k.indexOf('~') >= 0) return; neu.set(k, { k, w: o.w, h: o.h, ax: o.ax, ay: o.ay, rgb: o.rgb, emi: o.emi || null, dep: o.dep, sh: o.sh }); if (!t) t = setTimeout(() => { t = 0; this.schreib(); }, 1500); },
    schreib() { if (!this.an || !neu.size) return; const L = [...neu]; neu = new Map(); const tag = Math.floor(Date.now() / 864e5);
      try { const x = db.transaction(['m', 'i'], 'readwrite'), s = x.objectStore('m'); for (const [k, o] of L) { s.put(o, k); idx.set(k, [bytes(o), tag]); }
        let sum = 0; for (const v of idx.values()) sum += v[0]; if (sum > DECKEL) for (const [k, v] of [...idx].sort((a, b) => a[1][1] - b[1][1])) { if (sum <= DECKEL * 0.85) break; sum -= v[0]; idx.delete(k); s.delete(k); }
        x.objectStore('i').put({ ver, l: [...idx] }, 'stand'); x.onabort = x.onerror = e => { aus = true; if (e && e.preventDefault) e.preventDefault(); }; } catch (e) { aus = true; } } };   // kein Platz → still ohne Gerätespeicher
})(); V.db = DB;

// ---------- 1 Ladeseite (Bus, index.html) kurz halten ----------
let halt = !hdAus(), wert = 0, t0 = now(), laufT = 0;
const MAX = q.has('vormax') ? +q.get('vormax') : FINGER ? 2500 : 2200;   // so lange darf der Start höchstens dauern (ab dem ersten Spielbild), auch auf schwachen Geräten
const wacht = setInterval(() => { if (laufT ? now() - laufT > MAX + 500 : now() - t0 > 60000) zu('Zeit'); }, 250);   // falls kein Bild mehr kommt
function balken(p) { wert = Math.max(wert, Math.min(1, p)); }
function zu(wie) { if (!halt) return; halt = false; clearInterval(wacht); V.deckt = false; V.stand.zu = wie; V.stand.ladeMs = laufT ? Math.round(now() - laufT) : 0; }
Object.defineProperty(V, 'haelt', { get: () => halt }); Object.defineProperty(V, 'anteil', { get: () => wert });

// ---------- 3 Reihenfolge und Arbeit ----------
let N = null, W = null, api = null, LISTE = [], listeK = '', listeT = 0, GEBIET = null, gebK = '', modK = -1, geholt = new Set(), dbDa = false, dbFertig = false, wartet = 0, fertig = false, lcx = 0, lcy = 0, lT = 0, nachT = 0, ausAlles = false, ERST = true, mZahl = 0;
const will = () => !ausAlles && !!(N && api) && !hdAus();
// alle Kacheln, in denen freies Land (oder ein Haus darauf) liegt
function gebiet() { const k = SIM.S.ring + '|' + (SIM.S.gebiete || []).join(); if (k === gebK && GEBIET) return GEBIET; gebK = k; listeK = ''; const M = new Set(), S = api; for (let y = 0; y < S.MH; y++) for (let x = 0; x < S.MW; x++) { if (!SIM.unlocked(x, y)) continue; const X = S.OX + (x - y) * 16, Y = S.OY + (x + y) * 8; for (const a of [X - 16, X + 15]) for (const b of [Y - 40, Y, Y + 15]) if (a >= 0 && b >= 0 && a < S.W && b < S.H) M.add((b >> 6) * 4096 + (a >> 6)); } return GEBIET = [...M]; }
const start = () => { const z = Math.max(1, Math.min(safe(() => N.regler.zLo, 3), api.SCALE)), w = innerWidth / z / 2 + 48, h = innerHeight / z / 2 + 48, mx = api.cam.x + innerWidth / api.SCALE / 2, my = api.cam.y + innerHeight / api.SCALE / 2; return [mx - w, my - h, mx + w, my + h]; };
function liste(erzwinge) { const t = now(), mx = api.cam.x + innerWidth / api.SCALE / 2, my = api.cam.y + innerHeight / api.SCALE / 2, r = V.richtung, fx = mx + r[0] * innerWidth / api.SCALE * 0.8, fy = my + r[1] * innerHeight / api.SCALE * 0.8, k = (fx >> 6) + ',' + (fy >> 6) + ',' + gebiet().length; if (!erzwinge && k === listeK && t - listeT < 4000) return LISTE; listeK = k; listeT = t;
  const je = 118000, max = Math.max(60, Math.floor(GRENZE / je)); N.deckel(Math.min(max, GEBIET.length + 40)); LISTE = GEBIET.map(c => { const a = c % 4096, b = (c - a) / 4096, dx = a * 64 + 32 - fx, dy = b * 64 + 32 - fy; return [dx * dx + dy * dy, a, b]; }).sort((p, q2) => p[0] - q2[0]); if (LISTE.length > max - 30) LISTE.length = max - 30; return LISTE; }
// Modelle dieser Stadt: erst aus dem Gerät, der Rest aus dem Bau-Thread
function modelle() { const L = N.modelle(); if (L.length !== modK) { modK = L.length; mZahl = L.length; N.deckelM(L.length + 30); }
  if (!dbFertig) return L.length; const fehl = L.filter(k => !geholt.has(k)); if (fehl.length) { for (const k of fehl) geholt.add(k); wartet++; DB.hol(fehl).then(m => { wartet--; V.stand.ausGeraet = (V.stand.ausGeraet || 0) + m.size; if (m.size < fehl.length * 0.9) V.stand.neu = 1; for (const [k, o] of m) N.setze(k, o); }).catch(() => { wartet--; }); }
  return L.length; }
function schritt(ms, seiteAn) {   // ein Häppchen: Modelle anstoßen, dann nächste Kachel. true = es gibt noch etwas zu tun
  const tE = now() + ms; N.sorge(api); modelle(); let offen = wartet || !dbFertig ? 1 : 0; const mOffen = wartet || !dbFertig ? mZahl : N.fordere(seiteAn ? 10 : 2, tE); if (mOffen) offen = 1;
  for (const c of liste()) { const r = N.kachel(c[1], c[2], tE, !(wartet || !dbFertig)); if (r === 1) continue; offen = 1; if (now() > tE) break; } return !!offen; }
V.bild = () => {   // statt des Spielbilds, solange die Ladeseite davor steht
  const tA = now(); if (!laufT) laufT = tA; if (!will()) return zu('ohne HD'); if (ERST) { ERST = false; schreibe(1); }
  try { const R = start(), nB = W.offen(R); if (V.stand.bodenAnfang === undefined) { V.stand.bodenAnfang = Math.max(1, nB); V.stand.alleAnfang = Math.max(1, W.offen(null)); }
    if (nB) W.backe(seiteZeit() * 0.6); schritt(nB ? 12 : seiteZeit(), true); const L = liste(), nah = L.filter(c => c[1] * 64 + 64 > R[0] && c[1] * 64 < R[2] && c[2] * 64 + 64 > R[1] && c[2] * 64 < R[3]), nF = N.zahl(nah), mF = dbFertig && !wartet ? N.modFertig() : 0, alleF = N.zahl(L), b2 = W.offen(R);
    if (!b2 && nF === nah.length && W.offen(null)) W.backe(20); const lang = !FRISCH && V.stand.neu, bodA = V.stand.alleAnfang, bodR = W.offen(null);
    const muss = 0.4 * (1 - b2 / V.stand.bodenAnfang) + 0.35 * (mZahl ? mF / mZahl : 1) + 0.25 * (nah.length ? nF / nah.length : 1), kann = 0.5 * (1 - bodR / bodA) + 0.5 * (L.length ? alleF / L.length : 1); balken(lang ? 0.75 * muss + 0.25 * kann : muss);
    const da = !b2 && dbFertig && !wartet && mF >= mZahl && nF >= nah.length, ganz = da && alleF >= L.length && !bodR; if (da && !V.stand.mussMs) { V.stand.mussMs = Math.round(now() - laufT); N.leute(FINGER ? 40 : 90); }
    if (ganz || da) { balken(1); zu(ganz ? 'ganz' : 'bereit'); } else if (now() - laufT > MAX) zu('Zeit'); }
  catch (e) { console.warn('45-VORLADEN', e); ausAlles = true; safe(() => { N.deckel(0); N.deckelM(0); }); zu('Fehler'); } };
const seiteZeit = () => 42;
let bilder = 0; V.darf = () => { if (!halt) return false; if (++bilder < 3 || !api) return false; return V.deckt = true; };   // erst zwei echte Bilder (Licht und Ausschnitt stehen dann), dann hält die Ladeseite das Spiel an
// ----- im Spiel: Leerlauf -----
let pause45 = 0, frei45 = 0, lahm45 = false;
function leer(ms) { if (now() < frei45) return 2; const a = now(), r = leer0(ms); frei45 = now() + (now() - a) * (FINGER ? (lahm45 ? 19 : 7) : lahm45 ? 9 : 4); return r === true ? 2 : r; }   /* 58-TEMPO: 2 = nächstes Bild wieder; schafft das Gerät keine 60 Bilder, nur ein Zwanzigstel der Zeit */   /* höchstens ein Achtel (PC: ein Fünftel) der Zeit fürs Vorladen – manche Häppchen lassen sich nicht teilen */
function leer0(ms) { if (V.deckt || !will() || (window.FOTO && (FOTO.on || FOTO.rechnet)) || (window.KREATIV && KREATIV.laeuft)) return false; const t = now(), fz = safe(() => G.view.prof().frame, 0) || 0; lahm45 = fz > 14; if (fz > 14 && ++pause45 % (fz > 24 ? 12 : 4)) return true;   /* langsames Gerät: nur in jedem 4. bzw. 12. Bild ein Häppchen – die Bildrate geht vor */ if (V.bewegt > t - 160 && !(V.richtung[0] || V.richtung[1])) return true;
  const steht = t - (V.bewegt || 0) > 300; try { let m = Math.min(ms, FINGER ? (steht ? 4 : 2) : (steht ? 6 : 3)); if (steht && W.offen(null)) { if (lahm45) return true; /* der normale Boden wird ohnehin in jedem Bild nachgebacken (flushQueue) */ W.backe(m); return true; } const o = schritt(m, false); if (!o) { if (!fertig) { fertig = true; V.stand.stadtMs = Math.round(t - t0); schreibe(0); N.schlank(); } return false; } return true; } catch (e) { ausAlles = true; safe(() => { N.deckel(0); N.deckelM(0); }); console.warn('45-VORLADEN', e); return false; } }
function takt() { if (!api || !W) return; const t = now(), x = api.cam.x, y = api.cam.y, dt = t - lT; if (dt > 60) { const dx = x - lcx, dy = y - lcy, d = Math.hypot(dx, dy); if (d > 1.5 && d < 900) { V.richtung = [dx / d, dy / d]; V.bewegt = t; } else if (t - (V.bewegt || 0) > 900) V.richtung = [0, 0]; if (d >= 900) V.bewegt = t; lcx = x; lcy = y; lT = t; }
  if (!V.deckt && t - nachT > 700) { nachT = t; if (will()) { const n = N.modelle().length; if (n !== modK || fertigWeg()) fertig = false; if (!fertig) VIEW.idle(leer, 'vor45'); else N.schlank(); } } }
const fertigWeg = () => N.zahl(liste()) < LISTE.length || W.offen(null) > 0;
Object.defineProperty(V, 'jetzt', { get: () => N && api ? { kacheln: N.zahl(liste()), soll: LISTE.length, gebiet: gebiet().length, grenzeMB: Math.round(GRENZE / MB), stufe, modelle: N.modFertig(), modelleSoll: mZahl, mb: N.mb(), geraet: DB.n, boden: W.offen(null), fertig, an: will() } : null });
function los() { N = window.NAH && NAH.vor; W = window.VIEW && VIEW.vor45; if (!N || !W || !(window.G && G.S)) { if (now() - t0 > 60000) return; return void setTimeout(los, 60); } api = W.api; N.sorge(api); N.neu((k, o) => DB.leg(k, o)); setInterval(takt, 80); if (!will()) { dbFertig = true; zu('ohne HD'); return; }
  const z = setTimeout(() => { dbFertig = true; }, 4000); DB.start().then(ok => { V.stand.db = ok; }).catch(() => { V.stand.db = false; }).then(() => { clearTimeout(z); dbFertig = true; }); }
los();
})();
