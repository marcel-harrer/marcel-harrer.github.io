// Fogwick 1985 – Album „Fogwick wächst“ (js/album.js)
// Schnappschüsse der eigenen Stadt als Polaroid, Seite für Seite zum Umblättern. Fenster im Holz-und-Papier-Stil des Spiels.
//  · Foto = Ausschnitt 240×160 aus dem fertigen Spielbild (ein drawImage, sofort), wird im Leerlauf als JPEG in IndexedDB „fogwick_album“ abgelegt.
//  · Seiten-Liste (Text, Spiel-Datum) liegt klein im localStorage – fehlt IndexedDB oder ein Foto, zeigt die Seite Text im Papier-Rahmen, nie ein leeres Kästchen.
//  · Passt auf 390×844, 844×390, 360×640 und PC: Größen werden ausgerechnet, nichts überlappt, nur die Leiste der kleinen Bilder scrollt.
// Schnittstelle: ALBUM.snap(id, x, y, text, opt) · ALBUM.stadt(id, text, opt) · ALBUM.text(id, text, opt) · ALBUM.count() · ALBUM.open(opt) · ALBUM.close()
//                ALBUM.klick(opt) (Blitz + Foto fliegt zum Aufgaben-Knopf) · ALBUM.mount(el) (in ein vorhandenes Fenster setzen) · ALBUM.leeren()
(() => {
'use strict';
const FW = 240, FH = 160, DBN = 'fogwick_album';
const en = () => /^en/.test((window.I18N && I18N.lang) || window.LANG || document.documentElement.lang || 'de');
const TX = { de: { titel: 'Fogwick wächst', leer: 'Noch ist das Album leer. Das erste Foto kommt, sobald das Rathaus frische Farbe hat.', vor: 'Zurück', weiter: 'Weiter', zu: 'Schließen', seite: 'Seite', vorher: 'Vorher', heute: 'Heute', tag: 'Tag' },
  en: { titel: 'Fogwick grows', leer: 'The album is still empty. The first photo arrives once the town hall has fresh paint.', vor: 'Back', weiter: 'Next', zu: 'Close', seite: 'Page', vorher: 'Before', heute: 'Today', tag: 'Day' } };
const T = k => (en() ? TX.en : TX.de)[k];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TON = n => { try { if (window.TONMOMENT) TONMOMENT.spiel(n); } catch (e) { /* egal */ } };
const slot = () => { try { return (window.DEV && (DEV.test || DEV.busy) ? 'test' : (window.SLOTS && SLOTS.key) || 'fogwick_v1'); } catch (e) { return 'fogwick_v1'; } };
const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 60));

// ---------- Speicher ----------
let SEITEN = null;               // [{ id, text, datum, tag, fotos: [key, …], marken: [..] }]
const MEM = new Map();           // key → Leinwand (frisch geschossen) | Blob (aus IndexedDB)
const metaKey = () => 'fogwick_album_meta:' + slot();
let SKEY = '';
function laden() { if (SEITEN && SKEY === metaKey()) return SEITEN; SKEY = metaKey(); MEM.clear(); try { SEITEN = JSON.parse(localStorage.getItem(metaKey()) || '[]'); if (!Array.isArray(SEITEN)) SEITEN = []; } catch (e) { SEITEN = []; } return SEITEN; }
function sichern() { try { localStorage.setItem(metaKey(), JSON.stringify(SEITEN)); } catch (e) { /* kein Platz: Album lebt dann nur bis zum Neuladen */ } }
let dbP = null;
function db() { if (dbP) return dbP; dbP = new Promise(ok => { try { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => { r.result.createObjectStore('fotos'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null); } catch (e) { ok(null); } }); return dbP; }
function dbPut(key, blob) { return db().then(d => d && new Promise(ok => { try { const tx = d.transaction('fotos', 'readwrite'); tx.objectStore('fotos').put(blob, slot() + '|' + key); tx.oncomplete = () => ok(true); tx.onerror = tx.onabort = () => ok(false); } catch (e) { ok(false); } })); }
function dbGet(key) { return db().then(d => d ? new Promise(ok => { try { const r = d.transaction('fotos').objectStore('fotos').get(slot() + '|' + key); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); } catch (e) { ok(null); } }) : null); }
function dbClear() { return db().then(d => d && new Promise(ok => { try { const st = d.transaction('fotos', 'readwrite').objectStore('fotos'), pre = slot() + '|', r = st.openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(true); if (String(c.key).indexOf(pre) === 0) c.delete(); c.continue(); }; r.onerror = () => ok(false); } catch (e) { ok(false); } })); }
// Foto als Bild-Quelle fürs Zeichnen: Leinwand oder <img>; null = nicht (mehr) da
const URLS = new Map();
function quelle(key) { const m = MEM.get(key); if (m && m.getContext) return Promise.resolve(m);
  const mk = b => new Promise(ok => { if (!b) return ok(null); let u = URLS.get(key); if (!u) { u = URL.createObjectURL(b); URLS.set(key, u); } const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
  if (m) return mk(m); return dbGet(key).then(b => { if (b) MEM.set(key, b); return mk(b); }); }

// ---------- Aufnehmen ----------
function datum(opt) { if (opt && opt.datum) return String(opt.datum); try { const c = G.calendar(); return en() ? c.monthName + ' ' + c.dom + ', ' + c.year : c.dom + '. ' + c.monthName + ' ' + c.year; } catch (e) { try { return T('tag') + ' ' + (G.S.day + 1); } catch (e2) { return ''; } } }
function ablegen(key, cv) { MEM.set(key, cv); idle(() => { try { cv.toBlob(b => { if (b) dbPut(key, b); }, 'image/jpeg', 0.9); } catch (e) { /* bleibt bis zum Neuladen im Speicher */ } }); }
function seiteSetzen(id, text, opt, fotoKey, marke) { laden(); let s = SEITEN.find(q => q.id === id); if (!s) { s = { id, text: '', datum: datum(opt), tag: (() => { try { return G.S.day; } catch (e) { return 0; } })(), fotos: [], marken: [] }; SEITEN.push(s); }
  if (text != null) s.text = String(text); if (opt && opt.bild) s.bild = String(opt.bild); if (opt && opt.gs) s.gs = opt.gs;   /* GESCH */ if (fotoKey) { const i = opt && opt.platz != null ? opt.platz : s.fotos.indexOf(fotoKey) >= 0 ? s.fotos.indexOf(fotoKey) : s.fotos.length; s.fotos[i] = fotoKey; s.marken[i] = marke || ''; } sichern(); if (WIN) { reiter(); cur = Math.min(cur, Math.max(0, LS().length - 1)); zeig(cur, 0); } return s; }
// Ausschnitt aus einer Leinwand: Mitte (mx, my) in deren Bildpunkten; zu kleine Quelle → größter 3:2-Ausschnitt, hochgezogen ohne Weichzeichnen
function ausschnitt(src, mx, my) { const c = document.createElement('canvas'); c.width = FW; c.height = FH; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const k = Math.min(1, src.width / FW, src.height / FH), sw = Math.round(FW * k), sh = Math.round(FH * k), sx = Math.max(0, Math.min(src.width - sw, Math.round(mx - sw / 2))), sy = Math.max(0, Math.min(src.height - sh, Math.round(my - sh / 2)));
  g.fillStyle = '#20301c'; g.fillRect(0, 0, FW, FH); g.drawImage(src, sx, sy, sw, sh, 0, 0, FW, FH); return c; }
// ALBUM-FOTO: leeres/zu dunkles/nebliges Bild erkennen (Helligkeit und Kontrast auf 24×16 Punkten)
function gutesBild(c) { try { const t = document.createElement('canvas'); t.width = 24; t.height = 16; const g = t.getContext('2d'); g.drawImage(c, 0, 0, 24, 16); const d = g.getImageData(0, 0, 24, 16).data; let s = 0, q = 0; const n = d.length / 4; let dk = 0; for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; s += l; q += l * l; if (l < 22) dk++; } const m = s / n, sd = Math.sqrt(Math.max(0, q / n - m * m)); return m > 34 && sd > 14 && (dk / n < 0.06 || m < 70); }   /* 31-BUG: viele fast schwarze Flecken bei hellem Bild = noch nicht fertig gezeichnete Kacheln */ catch (e) { return true; } }
// ALBUM-FOTO: Foto, sobald der Ort gut im Bild ist (kein Platzhalter mehr, wenn es irgendwann geht). Bis dahin zeigt die Seite Text + Zeichnung und merkt sich den Wunsch.
function imBild(x, y) { const V = window.G && G.view, cv = document.getElementById('game'); if (!V || !cv || x == null) return false; const s = V.toScreen(x, y, 0), sx = s[0] - V.cam.x, sy = s[1] - V.cam.y - 14; const mx = Math.min(FW / 2, cv.width * 0.2), my = Math.min(FH / 2, cv.height * 0.15); return sx > mx && sy > my && sx < cv.width - mx && sy < cv.height - my; }   // Handy: Leinwand oft nur ~160 Punkte breit → Rand anteilig
function ruhigFoto() { try { const G = window.G; if (!G || !G.S || WIN || G.ghost || G.tool || (G.cine && G.cine.on && !document.body.classList.contains('kregie'))) return false; const h = G.S.time * 24; return h >= 6.5 && h <= 20.5 || (G.S.day - (G._albW0 || G.S.day)) >= 2; } catch (e) { return false; } }
// ALBUM: Aufnahme ohne Welt-Symbole – render.js lässt bei window.ALBUM_SAUBER die Overlays (Info-/Wunsch-Symbole, Blasen, Schilder, Raster, Auswahl) weg; nach 2 Bildern wird fotografiert
let sauberLauf = 0;
function sauber(fn) { if (sauberLauf) return; sauberLauf = 1; window.ALBUM_SAUBER = 1; const fertig = () => { try { fn(); } catch (e) { /* egal */ } window.ALBUM_SAUBER = 0; sauberLauf = 0; }; requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(fertig))); setTimeout(() => { if (sauberLauf) fertig(); }, 900); }
function versuch(s) { sauber(() => { if (!imBild(s.wunsch[0], s.wunsch[1])) return; const r = snap(s.id, s.wunsch[0], s.wunsch[1], null, { mussGut: 1, datum: s.datum }); if (r && (r.fotos || []).filter(Boolean).length) { delete r.wunsch; r.echt = 1; sichern(); } }); }   /* 31-BUG: echt = Foto vom Ort selbst */
function wunsch(id, x, y, text, opt) { opt = opt || {}; laden(); const s0 = SEITEN.find(q => q.id === id); if (s0 && (s0.fotos || []).filter(Boolean).length) return s0;
  const s = seiteSetzen(id, text, opt); if (x != null) { s.wunsch = [Math.round(x), Math.round(y)]; sichern(); if (imBild(x, y) && ruhigFoto()) versuch(s); } return s; }   // Seite sofort, Foto im nächsten sauberen Bild
function wunschTick() { if (!SEITEN || !window.G || !G.S || sauberLauf) return; for (const s of SEITEN) { if (!s.wunsch || (s.fotos || []).filter(Boolean).length) continue; if (!ruhigFoto() || !imBild(s.wunsch[0], s.wunsch[1])) continue; versuch(s); break; } }
setInterval(() => { try { laden(); wunschTick(); } catch (e) { /* egal */ } }, 1500);
// Schnappschuss: x, y = Ort in Welt-Punkten (Mitte des Fotos). opt: { datum, quelle: Leinwand, mx, my, platz, marke }
function snap(id, x, y, text, opt) { opt = opt || {};
  try { let src = opt.quelle, mx = opt.mx, my = opt.my;
    if (!src) { src = document.getElementById('game'); const V = window.G && G.view; if (V && x != null) { const s = V.toScreen(x, y, 0); mx = s[0] - V.cam.x; my = s[1] - V.cam.y - 14; } else { mx = src.width / 2; my = src.height / 2; } }
    if (!src || !src.width) throw new Error('kein Bild'); const key = id + (opt.platz ? '#' + opt.platz : ''), bild = ausschnitt(src, mx, my); if (opt.mussGut && !gutesBild(bild)) return null; ablegen(key, bild); return seiteSetzen(id, text, opt, key, opt.marke);
  } catch (e) { return opt.mussGut ? null : seiteSetzen(id, text, opt); }   // kein Foto möglich → Text-Seite (bei mussGut: später erneut)
}
// ganze Stadt: braucht eine Quelle (ALBUM.stadtQuelle = () => Leinwand der Übersicht, von render.js gesetzt). Verkleinert in Streifen, höchstens 3 ms je Bild.
// opt.zu = Seite, an die das Foto gehängt wird (Vorher/Heute), opt.marke = 'vorher' | 'heute'
function stadt(id, text, opt) { opt = opt || {}; const src = opt.quelle || (ALBUM.stadtQuelle && ALBUM.stadtQuelle()); const seite = opt.zu || id;
  if (!src || !src.width) return snap(seite, null, null, text, Object.assign({}, opt, { platz: opt.platz, marke: opt.marke }));
  const W2 = 480, H2 = Math.max(1, Math.round(src.height * W2 / src.width)), big = document.createElement('canvas'); big.width = W2; big.height = H2; const g = big.getContext('2d'); let yy = 0;
  return new Promise(ok => { const step = () => { const t0 = performance.now(); while (yy < H2 && performance.now() - t0 < 3) { const h = Math.min(24, H2 - yy); g.drawImage(src, 0, yy * src.height / H2, src.width, h * src.height / H2, 0, yy, W2, h); yy += h; }
    if (yy < H2) return requestAnimationFrame(step);
    // aufs Album-Format bringen: mittiger 3:2-Ausschnitt in doppelter Auflösung (480×320)
    const c = document.createElement('canvas'); c.width = FW * 2; c.height = FH * 2; const k = Math.max(c.width / W2, c.height / H2), dw = W2 * k, dh = H2 * k, x = c.getContext('2d'); x.fillStyle = '#0d1418'; x.fillRect(0, 0, c.width, c.height); x.drawImage(big, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    const key = 'stadt:' + id; ablegen(key, c); ok(seiteSetzen(seite, text, opt, key, opt.marke)); }; step(); });
}
const text = (id, txt, opt) => seiteSetzen(id, txt, opt || {});

// ---------- kleine Pixel-Zeichen (keine System-Zeichen) ----------
const ICO = { zu: ['kk....kk', 'kwk..kwk', '.kwkkwk.', '..kwwk..', '..kwwk..', '.kwkkwk.', 'kwk..kwk', 'kk....kk'], li: ['....kk', '...kwk', '..kwwk', '.kwwwk', 'kwwwwk', '.kwwwk', '..kwwk', '...kwk', '....kk'], re: ['kk....', 'kwk...', 'kwwk..', 'kwwwk.', 'kwwwwk', 'kwwwk.', 'kwwk..', 'kwk...', 'kk....'], blatt: ['kkkkkkk.', 'kpppppkk', 'kplllppk', 'kpppppak', 'kpllllpk', 'kpppppak', 'kplllppk', 'kpppppak', 'kkkkkkkk'] };
const icoC = {};
function ico(n, sc, col) { const k = n + sc + (col || ''); if (!icoC[k]) { const r = ICO[n], c = document.createElement('canvas'); c.width = Math.max(...r.map(q => q.length)); c.height = r.length; const x = c.getContext('2d'), pal = { k: '#3b2414', w: col || '#d9573a', p: '#f7e8c4', l: '#b48a5a', a: '#e6cd96' }; r.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); })); icoC[k] = [c.toDataURL(), c.width * sc, c.height * sc]; }
  const o = icoC[k]; return '<img class="alb-ico" alt="" src="' + o[0] + '" style="width:' + o[1] + 'px;height:' + o[2] + 'px">'; }

// ---------- kleine Zeichnungen für Seiten ohne Foto (eingeklebt wie ein Andenken): Laterne mit Licht, gepresste Blume, Briefmarke mit Stempel ----------
const ZEICH = {
  laterne: { pal: { k: '#2e2a26', g: '#5a564e', y: '#ffe48a', w: '#fff7d0', o: '#f6b23c', l: '#fde9a8', s: '#8a8478', m: '#c9b98a' }, rows: [
    '......lllll......', '....lllllllll....', '...lllllllllll...', '..lllllkkklllll..', '..llllkgggkllll..', '.llllkkkkkkkllll.', '.lllllkywyklllll.', '.lllllkwwwklllll.', '.lllllkywyklllll.', '..llllkyoykllll..', '..lllkkkkkkklll..', '...lllllklllll...', '....llllkllll....', '......llkll......', '........k........', '........k........', '........k........', '........k........', '.......kkk.......', '..mmmmkkkkkmmmm..', '.mmmmmmmmmmmmmmm.'] },
  blume: { pal: { r: '#d9573a', p: '#f2a0b8', y: '#f6c843', g: '#5f8a3c', d: '#3f6a2c', w: '#fff7ef', t: '#e8d9b0' }, rows: [
    '.....pp...pp.....', '....pppp.pppp....', '....ppppppppp....', '..pp.pppypppp.pp.', '.pppppyyyyyppppp.', '.ppppyyyoyyypppp.', '..pp.pyyyyyp.pp..', '....ppppypppp....', '....pppp.pppp....', '.....pp.g.pp.....', '........g........', '..dd....g........', '.dggd...g...dd...', '..dggd..g..dggd..', '...dggd.g.dggd...', '....ddggggdd.....', '........g........', '........g........', '.......tgt.......', '......ttttt......'].map(r => r.replace(/o/g, 'r')) },
  marke: { pal: { w: '#fffdf2', e: '#d8c9a0', b: '#8fc0dc', y: '#f6c843', g: '#3f6a4c', h: '#5f8a5c', n: '#f3e8c8', r: '#b03a2e', k: '#6b3b1f' }, rows: [
    'w.w.w.w.w.w.w.w.w.w', 'wwwwwwwwwwwwwwwwwww', '.wbbbbbbbbbbbbbbbw.', 'wwbbbbbbyyybbbbbbww', '.wbbbbbyyyyybbbbbw.', 'wwbbbbbyyyyybbbbbww', '.wbbbhhbyyybbgggbw.', 'wwbbhhhhnnnnggggbww', '.wnnhhhhhnngggggnw.', 'wwgggggggggggggggww', '.wgggggggggggggggw.', 'wwwwwwwwwwwwwwwwwww', '.wkk.kkk.kkk.kkk.w.', 'wwwwwwwwwwwwwwwwwww', 'w.w.w.w.w.w.w.w.w.w'] },
};
function zeichnung(name, sc) { const z = ZEICH[name] || ZEICH.blume, h = z.rows.length, w = Math.max(...z.rows.map(r => r.length)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  z.rows.forEach((row, j) => [...row].forEach((ch, i) => { const col = z.pal[ch]; if (!col) return; x.globalAlpha = name === 'laterne' && ch === 'l' ? 0.55 : 1; x.fillStyle = col; x.fillRect(i, j, 1, 1); })); c.className = 'alb-zeich'; c.style.width = w * sc + 'px'; c.style.height = h * sc + 'px'; return c; }
const zeichFuer = s => s.bild || (/licht|light|latern|lantern|lamp/i.test(s.text) ? 'laterne' : /brief|letter|post|mail/i.test(s.text) ? 'marke' : 'blume');

// ---------- Fenster ----------
const CSS = `
#album{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;background:rgba(20,12,4,.5);padding:calc(env(safe-area-inset-top) + 6px) calc(env(safe-area-inset-right) + 6px) calc(env(safe-area-inset-bottom) + 6px) calc(env(safe-area-inset-left) + 6px);touch-action:none;font:15px/1.3 Px,ui-monospace,monospace;color:#4a2a12;-webkit-user-select:none;user-select:none}
.alb{position:relative;display:flex;flex-direction:column;box-sizing:border-box;background:linear-gradient(#7a4a22,#5e3616);border:3px solid #3b2414;border-radius:14px;box-shadow:inset 0 2px 0 #a8703a,0 6px 0 2px rgba(45,22,6,.4),0 12px 26px rgba(30,15,5,.4);padding:6px;overflow:hidden}
.alb *{box-sizing:border-box}
.alb-kopf{flex:none;height:38px;display:flex;align-items:center;gap:8px;padding:0 4px 0 10px;color:#ffeec0;text-shadow:0 2px 0 #3b2414;font-size:17px;font-weight:600;white-space:nowrap}
.alb-kopf b{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;min-width:0}.alb-kopf small{flex:none;font-size:12px;opacity:.85;font-weight:400}
.alb-x{flex:none;width:36px;height:36px;min-height:0;padding:0;border-radius:50%;border:3px solid #8a5228;background:#f7e8c4;box-shadow:0 0 0 2px #4a2a12;display:flex;align-items:center;justify-content:center;cursor:pointer}
.alb-reiter{flex:none;height:34px;display:flex;gap:6px;padding:0 2px 6px}.alb-reiter button{flex:1 1 0;min-width:0;min-height:0;height:28px;padding:0 8px;border-radius:7px;border:2px solid #3b2414;background:#a8743e;color:#f7e8c4;font:inherit;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;box-shadow:0 2px 0 rgba(45,22,6,.45)}.alb-reiter button.an{color:#4a2a12;background:linear-gradient(#fbf1d6,#f1dcab);box-shadow:0 2px 0 rgba(45,22,6,.45),inset 0 2px 0 #fffbe9;font-weight:600}
.alb-buch{flex:1 1 auto;min-height:0;position:relative;border-radius:8px;background:#e9d6a4;box-shadow:inset 0 0 0 2px #c9a46a,inset 0 0 18px rgba(120,80,30,.25);overflow:hidden;perspective:1400px}
.alb-seite{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:12px;padding:10px;background:linear-gradient(90deg,#d9c38c 0,#f3e4b8 14px,#f7e8c4 100%);transform-origin:0 50%;backface-visibility:hidden}
.alb-seite.hoch{flex-direction:column}.alb-seite.quer{flex-direction:row}
.alb-seite::before{content:"";position:absolute;left:5px;top:10px;bottom:10px;width:3px;background:repeating-linear-gradient(#8a5228 0 5px,transparent 5px 16px);opacity:.55}
.alb-fotos{flex:none;display:flex;gap:10px;align-items:center;justify-content:center}.alb-fotos.stapel{flex-direction:column}
.alb-pol{position:relative;flex:none;background:#fffdf2;padding:8px 8px 0;border-radius:2px;box-shadow:0 0 0 1px #d8c9a0,0 3px 0 rgba(60,35,10,.28),0 8px 14px rgba(60,35,10,.22)}
.alb-pol::before{content:"";position:absolute;left:50%;top:-7px;width:46px;height:14px;margin-left:-23px;background:rgba(246,214,120,.78);box-shadow:0 1px 0 rgba(120,90,30,.25);transform:rotate(-3deg)}
.alb-pol canvas{display:block;background:#20301c}
.alb-pol i{display:block;height:24px;line-height:24px;font-style:normal;font-size:12px;color:#6b4a2a;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.alb-text{flex:0 1 auto;min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:4px;text-align:center;color:#4a2a12;background:repeating-linear-gradient(transparent 0 21px,rgba(138,82,40,.16) 21px 22px);line-height:22px;padding:0 6px}
.alb-text p{margin:0}.alb-text small{font-size:12px;color:#8a5a10}
.alb-nur{flex:0 1 auto;max-width:440px;border:2px dashed #c9a46a;border-radius:6px;padding:18px 16px;background:#fffbe9;box-shadow:0 3px 0 rgba(60,35,10,.18);text-align:center;position:relative}
.alb-nur::before,.alb-nur::after{content:"";position:absolute;width:16px;height:16px;border:3px solid #8a5228;opacity:.7}.alb-nur::before{left:-3px;top:-3px;border-right:0;border-bottom:0}.alb-nur::after{right:-3px;bottom:-3px;border-left:0;border-top:0}
.alb-nur{display:flex;flex-direction:column;align-items:center;gap:12px}.alb-nur.quer{flex-direction:row;gap:18px;text-align:left}
.alb-kleb{flex:none;position:relative;display:block;padding:7px 9px;background:#fffdf2;box-shadow:0 0 0 1px #d8c9a0,0 3px 0 rgba(60,35,10,.2);transform:rotate(-2deg)}
.alb-kleb::before{content:"";position:absolute;left:50%;top:-6px;width:34px;height:11px;margin-left:-17px;background:rgba(246,214,120,.78);transform:rotate(3deg)}
.alb-zeich{display:block;image-rendering:pixelated}
.alb-fuss{flex:none;height:56px;display:flex;align-items:center;gap:6px;padding-top:6px}
.alb-nav{flex:none;width:46px;height:46px;min-height:0;padding:0;border-radius:9px;border:2px solid #3b2414;background:linear-gradient(#fbf1d6,#f1dcab);box-shadow:0 3px 0 rgba(45,22,6,.5),inset 0 2px 0 #fffbe9;display:flex;align-items:center;justify-content:center;cursor:pointer}
.alb-nav:disabled{opacity:.4}.alb-nav:active,.alb-x:active{transform:translateY(2px)}
.alb-leiste{flex:1 1 auto;min-width:0;height:50px;display:flex;gap:6px;align-items:center;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;scrollbar-width:none;padding:0 2px;-webkit-overflow-scrolling:touch}
.alb-leiste::-webkit-scrollbar{display:none}
.alb-mini{flex:none;width:60px;height:44px;min-height:0;padding:3px;border-radius:5px;border:2px solid #3b2414;background:#fffdf2;box-shadow:0 2px 0 rgba(45,22,6,.45);cursor:pointer;display:flex;align-items:center;justify-content:center}
.alb-mini.an{border-color:#f6c843;box-shadow:0 0 0 2px #f6c843,0 2px 0 rgba(45,22,6,.45)}.alb-mini canvas{width:100%;height:100%;display:block}
.alb-ico{image-rendering:pixelated;display:block}
.alb-blitz{position:fixed;inset:0;z-index:95;background:#fff;pointer-events:none;opacity:0}
.alb-flug{position:fixed;z-index:95;pointer-events:none;background:#fffdf2;padding:3px 3px 9px;box-shadow:0 0 0 1px #d8c9a0,0 4px 8px rgba(40,20,5,.4);transition:transform .7s cubic-bezier(.5,-0.2,.6,1),opacity .7s ease-in}
.alb-flug canvas{display:block;width:60px;height:40px;image-rendering:pixelated}
@media (prefers-reduced-motion:reduce){.alb-flug{transition:none}}
`;
let WIN = null, cur = 0, busy = false, ownHold = false, HOST = null, styleEl = null;
// GESCH: zwei Abschnitte – „Fogwick wächst“ (alle Seiten außer gs:…) und „Geschichten der Stadt“ (gs:…, am Ende immer ein leeres Polaroid mit „?“). Reiter erst ab der ersten Geschichte.
let TEIL = 'stadt'; const isG = s => /^gs:/.test(s.id), gsN = () => laden().filter(isG).length, GT = k => window.GESCH ? GESCH.tx(k) : k;
function LS() { const A = laden(); if (TEIL !== 'gesch' || !gsN()) return A.filter(s => !isG(s)); return A.filter(isG).concat([{ id: 'gs:?', frage: 1, text: '', fotos: [] }]); }
function stil() { if (styleEl) return; styleEl = document.createElement('style'); styleEl.textContent = CSS + 'body.alb-offen #toasts,body.alb-offen #banner,body.alb-offen #klern{visibility:hidden!important}';   /* K1 NEU: keine Meldungen über dem offenen Album */ document.head.appendChild(styleEl); }
// Größen ausrechnen: n Fotos (1 oder 2) in die Seite bw × bh, daneben oder darunter der Text. Liefert die Anordnung mit dem größten Foto.
function plan(bw, bh, n) {
  let best = null; const PAD = 20, RAHM = 16, FUSS = 24, GAP = 12;
  for (const quer of [false, true]) for (const stapel of n > 1 ? [false, true] : [false]) for (let s = 3; s >= 0.5; s -= 0.25) {
    const pw = FW * s + RAHM, ph = FH * s + 8 + FUSS, fw = stapel ? pw : pw * n + 10 * (n - 1), fh = stapel ? ph * n + 10 * (n - 1) : ph;
    const tw = quer ? bw - PAD - fw - GAP : bw - PAD, th = quer ? bh - PAD : bh - PAD - fh - GAP;
    if (fw > bw - PAD || fh > bh - PAD - 6 || tw < (quer ? 150 : 120) || th < (quer ? 88 : 66)) continue;
    const wert = s * 100 + (quer ? 0 : 4) - (stapel ? 2 : 0) + Math.min(10, th / 22); if (!best || wert > best.wert) best = { quer, stapel, s, tw, th, wert }; break; }
  return best || { quer: bw > bh, stapel: false, s: 0.5, tw: 120, th: 66, wert: 0 };
}
function malFoto(cv, key) { quelle(key).then(src => { if (!src || !cv.isConnected) { if (!src && cv.isConnected) { const p = cv.closest('.alb-pol'); if (p) p.dataset.fehlt = 1; kaputt(); } return; } const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, cv.width, cv.height); }); }
let kaputtT = 0; function kaputt() { clearTimeout(kaputtT); kaputtT = setTimeout(() => { if (WIN && WIN.querySelector('.alb-pol[data-fehlt]')) zeig(cur, 0, true); }, 30); }   // Foto fehlt doch (Speicher geleert) → Seite als Text-Seite neu setzen
function seiteHtml(s, bw, bh, ohneFoto) {
  if (s.gs && window.GESCH) s = Object.assign({}, s, { text: GESCH.albumText(s) });   // GESCH: Titel · Name. „Satz“ – immer in der eingestellten Sprache
  if (s.frage) return frageSeite(bw, bh);   // GESCH
  const el = document.createElement('div'), fotos = ohneFoto ? [] : (s.fotos || []).filter(Boolean).slice(0, 2);
  if (!fotos.length) { const quer = bh < 300 && bw > 440, sc = bh - (quer ? 80 : 190) >= 105 ? 5 : bh - (quer ? 80 : 190) >= 84 ? 4 : 3; el.className = 'alb-seite hoch'; el.innerHTML = '<div class="alb-nur' + (quer ? ' quer' : '') + '" style="max-width:' + Math.max(160, Math.min(bw - 40, quer ? 600 : 440)) + 'px"><span class="alb-kleb"></span><div><p style="margin:0 0 6px;font-size:calc(16px * var(--fzg, 1))">' + esc(s.text) + '</p><small style="color:#8a5a10">' + esc(s.datum || '') + '</small></div></div>'; el.querySelector('.alb-kleb').appendChild(zeichnung(zeichFuer(s), sc)); return el; }   /* 32-SCHRIFT2 */
  const p = plan(bw, bh, fotos.length), px = Math.round(FW * p.s), py = Math.round(FH * p.s), ganz = Math.abs(p.s - Math.round(p.s)) < 0.01;
  el.className = 'alb-seite ' + (p.quer ? 'quer' : 'hoch');
  el.innerHTML = '<div class="alb-fotos' + (p.stapel ? ' stapel' : '') + '">' + fotos.map((k, i) => { const big = /^stadt:/.test(k), rot = fotos.length > 1 ? (i ? 1.2 : -1.4) : -1.2, mk = (s.marken && s.marken[i]) || ''; return '<div class="alb-pol" style="transform:rotate(' + rot + 'deg)"><canvas data-k="' + esc(k) + '" width="' + (big ? FW * 2 : FW) + '" height="' + (big ? FH * 2 : FH) + '" style="width:' + px + 'px;height:' + py + 'px;image-rendering:' + (ganz && !big ? 'pixelated' : 'auto') + '"></canvas><i style="max-width:' + px + 'px">' + esc(mk === 'vorher' ? T('vorher') : mk === 'heute' ? T('heute') : mk || s.datum || '') + '</i></div>'; }).join('') + '</div>' +
    '<div class="alb-text" style="' + (p.quer ? 'width:' + Math.floor(p.tw) + 'px;max-height:' + Math.floor(p.th) + 'px' : 'max-width:' + Math.floor(Math.min(p.tw, 460)) + 'px;max-height:' + Math.floor(p.th) + 'px') + '"><p>' + esc(s.text) + '</p>' + (fotos.length > 1 || (s.marken && s.marken[0]) ? '<small>' + esc(s.datum || '') + '</small>' : '') + '</div>';
  el.querySelectorAll('canvas[data-k]').forEach(c => malFoto(c, c.dataset.k)); return el;
}
function frageSeite(bw, bh) {   // GESCH: genau ein leeres Polaroid mit „?“ am Ende des Abschnitts
  const el = document.createElement('div'), p = plan(bw, bh, 1), px = Math.round(FW * p.s), py = Math.round(FH * p.s); el.className = 'alb-seite ' + (p.quer ? 'quer' : 'hoch');
  el.innerHTML = '<div class="alb-fotos"><div class="alb-pol" style="transform:rotate(1.4deg)"><span class="alb-fq"></span><i style="max-width:' + px + 'px">?</i></div></div><div class="alb-text" style="' + (p.quer ? 'width:' + Math.floor(p.tw) + 'px;max-height:' + Math.floor(p.th) + 'px' : 'max-width:' + Math.floor(Math.min(p.tw, 460)) + 'px;max-height:' + Math.floor(p.th) + 'px') + '"><p>' + esc(GT('g_album')) + '</p><small>' + esc(window.GESCH ? GESCH.albumZaehl() : '') + '</small></div>';
  const c = window.GESCHART ? GESCHART.polaroidFrage(FW, FH) : document.createElement('canvas'); c.style.width = px + 'px'; c.style.height = py + 'px'; c.style.display = 'block'; el.querySelector('.alb-fq').replaceWith(c); return el;
}
function reiter() {   // GESCH: Reiter nur, wenn es schon eine Geschichte im Album gibt
  const r = WIN && WIN.querySelector('.alb-reiter'); if (!r) return; const an = gsN() > 0; r.style.display = an ? '' : 'none'; if (!an) { TEIL = 'stadt'; const kb = WIN.querySelector('.alb-kopf b'); if (kb) kb.textContent = T('titel'); return; }
  const [a, b] = r.querySelectorAll('button'); a.textContent = T('titel'); b.textContent = GT('g_album'); a.classList.toggle('an', TEIL !== 'gesch'); b.classList.toggle('an', TEIL === 'gesch');
  const kb = WIN.querySelector('.alb-kopf b'); if (kb) kb.textContent = TEIL === 'gesch' ? GT('g_album') : T('titel');
}
function teil(t) { if (busy || !WIN || TEIL === t) return; TEIL = t; const n = LS().length; cur = t === 'gesch' ? Math.max(0, n - 2) : n - 1; bau(); }
function passeText(el) { const t = el.querySelector('.alb-text'); if (!t) return; let fs = 15; const ph = () => { let h = 0; for (const c of t.children) h += c.offsetHeight; return h + 4 * (t.children.length - 1); }; while (fs > 11 && ph() > t.clientHeight + 1) { fs--; t.style.fontSize = 'calc(' + fs + 'px * var(--fzg, 1))'; t.style.lineHeight = 'calc(' + Math.round(fs * 1.4) + 'px * var(--fzg, 1))'; t.style.backgroundSize = '100% ' + Math.round(fs * 1.4) + 'px'; t.style.backgroundImage = 'none'; } }   /* 32-SCHRIFT2 */
function masse() { const host = HOST || document.documentElement, vw = HOST ? HOST.clientWidth : innerWidth, vh = HOST ? HOST.clientHeight : innerHeight, cs = getComputedStyle(WIN), px = HOST ? 0 : parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), py = HOST ? 0 : parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
  void host; return [Math.max(260, Math.min(vw - px, 760)), Math.max(230, Math.min(vh - py, 620))]; }
function bau() {
  const [w, h] = masse(), box = WIN.querySelector('.alb'); box.style.width = w + 'px'; box.style.height = h + 'px';
  laden(); reiter(); cur = Math.max(0, Math.min(LS().length - 1, cur)); zeig(cur, 0); leiste();
}
function leiste() { const L = WIN.querySelector('.alb-leiste'); L.innerHTML = '';
  LS().forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'alb-mini' + (i === cur ? ' an' : ''); b.setAttribute('aria-label', T('seite') + ' ' + (i + 1)); const k = (s.fotos || []).filter(Boolean)[0];
    if (s.frage && window.GESCHART) { const c = GESCHART.polaroidFrage(54, 36); b.appendChild(c); } else   /* GESCH */
    if (k) { const c = document.createElement('canvas'); c.width = 54; c.height = 36; b.appendChild(c); quelle(k).then(src => { if (src) { const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, 54, 36); } else b.innerHTML = ico('blatt', 3); }); } else b.innerHTML = ico('blatt', 3);
    b.onclick = () => geh(i); L.appendChild(b); });
  const a = L.querySelector('.an'); if (a && a.scrollIntoView) { const l = a.offsetLeft - (L.clientWidth - a.offsetWidth) / 2; L.scrollLeft = Math.max(0, l); } }
function kopf() { const n = LS().length; WIN.querySelector('.alb-kopf small').textContent = TEIL === 'gesch' && gsN() ? (window.GESCH ? GESCH.albumZaehl() : '') : n ? T('seite') + ' ' + (cur + 1) + ' / ' + n : '';   /* GESCH: „7 von ?“ */ const [p, q] = WIN.querySelectorAll('.alb-nav'); p.disabled = cur <= 0; q.disabled = cur >= n - 1; WIN.querySelectorAll('.alb-mini').forEach((b, i) => b.classList.toggle('an', i === cur)); }
// Seite i zeigen; dir ±1 = umblättern (alte Seite klappt um den Falz weg), 0 = sofort
function zeig(i, dir, ohneFoto) {
  const buch = WIN.querySelector('.alb-buch'), bw = buch.clientWidth, bh = buch.clientHeight, alt = buch.querySelector('.alb-seite:last-child');
  const LL = LS(); let neu; if (!LL.length) { neu = document.createElement('div'); neu.className = 'alb-seite hoch'; neu.innerHTML = '<div class="alb-nur" style="max-width:' + Math.max(160, bw - 40) + 'px"><p style="margin:0">' + esc(T('leer')) + '</p></div>'; } else neu = seiteHtml(LL[i], bw, bh, ohneFoto);
  cur = i; const ruhig = !dir || !alt || (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) || !alt.animate;
  if (ruhig) { buch.innerHTML = ''; buch.appendChild(neu); passeText(neu); kopf(); return; }
  busy = true; TON('blatt');
  if (dir > 0) { buch.insertBefore(neu, alt); passeText(neu); const a = alt.animate([{ transform: 'rotateY(0deg)', filter: 'brightness(1)' }, { transform: 'rotateY(-96deg)', filter: 'brightness(.72)' }], { duration: 360, easing: 'cubic-bezier(.3,.1,.7,.9)' }); a.onfinish = a.oncancel = () => { alt.remove(); busy = false; }; }
  else { buch.appendChild(neu); passeText(neu); const a = neu.animate([{ transform: 'rotateY(-96deg)', filter: 'brightness(.72)' }, { transform: 'rotateY(0deg)', filter: 'brightness(1)' }], { duration: 360, easing: 'cubic-bezier(.2,.4,.6,1)' }); a.onfinish = a.oncancel = () => { alt.remove(); busy = false; }; }
  setTimeout(() => { if (busy) { busy = false; [...buch.querySelectorAll('.alb-seite')].slice(0, -1).forEach(e => e !== neu && e.remove()); } }, 600); kopf();
}
function geh(i) { if (busy || !WIN || i === cur || i < 0 || i >= LS().length) return; const d = i > cur ? 1 : -1; zeig(i, d); const L = WIN.querySelector('.alb-leiste'), a = L.querySelector('.an'); if (a) L.scrollTo ? L.scrollTo({ left: Math.max(0, a.offsetLeft - (L.clientWidth - a.offsetWidth) / 2), behavior: 'smooth' }) : 0; }
function geruest(host) {
  stil(); const el = document.createElement('div'); el.id = 'album'; if (host) { el.style.position = 'absolute'; el.style.background = 'none'; el.style.padding = '0'; }
  el.innerHTML = '<div class="alb" role="dialog" aria-label="' + esc(T('titel')) + '"><div class="alb-kopf"><b>' + esc(T('titel')) + '</b><small></small>' + (host ? '' : '<button type="button" class="alb-x" aria-label="' + esc(T('zu')) + '">' + ico('zu', 2) + '</button>') + '</div><div class="alb-reiter" style="display:none"><button type="button"></button><button type="button"></button></div><div class="alb-buch"></div><div class="alb-fuss"><button type="button" class="alb-nav" aria-label="' + esc(T('vor')) + '">' + ico('li', 3, '#f39a2e') + '</button><div class="alb-leiste"></div><button type="button" class="alb-nav" aria-label="' + esc(T('weiter')) + '">' + ico('re', 3, '#f39a2e') + '</button></div></div>';
  const [p, q] = el.querySelectorAll('.alb-nav'); p.onclick = () => geh(cur - 1); q.onclick = () => geh(cur + 1);
  { const [ra, rb] = el.querySelectorAll('.alb-reiter button'); ra.onclick = () => teil('stadt'); rb.onclick = () => teil('gesch'); }   /* GESCH */ { const x = el.querySelector('.alb-x'); if (x) x.onclick = close; }   // 31-FIX: X schließt wieder
  if (!host) el.addEventListener('pointerdown', e => { if (e.target === el) close(); });
  // wischen zum Blättern
  let sx = null, sy = 0; const buch = el.querySelector('.alb-buch'); buch.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; }); buch.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3) geh(cur + (dx < 0 ? 1 : -1)); }); buch.addEventListener('pointercancel', () => { sx = null; });
  return el;
}
function taste(e) { if (!WIN || HOST) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') geh(cur + 1); else if (e.key === 'ArrowLeft') geh(cur - 1); else return; e.stopPropagation(); }
let rsT = 0; const neuMass = () => { clearTimeout(rsT); rsT = setTimeout(() => { if (WIN) bau(); }, 80); };
// opt: { seite: id | Nummer, halt: false = Spielzeit läuft weiter }
function open(opt) { opt = opt || {}; if (WIN) close(); laden(); HOST = null; WIN = geruest(null); document.body.appendChild(WIN); stil(); abfangen(); document.body.classList.add('alb-offen');
  TEIL = (typeof opt.seite === 'string' && /^gs:/.test(opt.seite)) || opt.teil === 'gesch' ? 'gesch' : 'stadt';   // GESCH
  if (opt.seite != null) { const i = typeof opt.seite === 'number' ? opt.seite : LS().findIndex(s => s.id === opt.seite); cur = i >= 0 ? i : LS().length - 1; } else cur = LS().length - 1;
  try { if (opt.halt !== false && window.G && G.hold && !G.held) { G.hold(true); ownHold = true; } } catch (e) { /* egal */ }
  bau(); addEventListener('resize', neuMass); addEventListener('keydown', taste, true); return true; }
function mount(host, opt) { if (WIN) close(); laden(); HOST = host; WIN = geruest(host); stil(); document.body.classList.add('alb-offen'); if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; host.appendChild(WIN); TEIL = opt && typeof opt.seite === 'string' && /^gs:/.test(opt.seite) ? 'gesch' : 'stadt'; cur = LS().length - 1; if (opt && opt.seite != null) { const i = LS().findIndex(s => s.id === opt.seite); if (i >= 0) cur = i; }   /* GESCH */ bau(); addEventListener('resize', neuMass); return WIN; }
// K1 NEU: Meldungen während das Album offen ist – Banner und wichtige Meldungen (Kapitel-Titel, Story) warten und kommen nach dem Schließen; Kleinkram („minor“) läuft still ab
const WART = [];
function abfangen() { const u = window.ui; if (!u || u._albWart) return; u._albWart = 1; const ob = u.banner, ot = u.toast;
  if (ob) u.banner = function (s, col) { if (WIN && !HOST) { merk(['b', s, col]); return; } return ob.apply(this, arguments); };
  if (ot) u.toast = function (s, minor, raw) { if (WIN && !HOST && !minor) { merk(['t', s, minor, raw]); return; } return ot.apply(this, arguments); };
  function merk(e) { if (WART.some(x => x[0] === e[0] && x[1] === e[1])) return; WART.push(e); if (WART.length > 4) { const i = WART.findIndex(x => x[0] === 't'); WART.splice(i < 0 ? 0 : i, 1); } } }
function nachholen() { if (WIN || !WART.length) return; const e = WART.shift(), u = window.ui; try { if (e[0] === 'b') u.banner(e[1], e[2]); else u.toast(e[1], e[2], e[3]); } catch (x) { /* egal */ } if (WART.length) setTimeout(nachholen, e[0] === 'b' ? 2200 : 1100); }
function close() { if (!WIN) return; document.body.classList.remove('alb-offen'); setTimeout(nachholen, 350); WIN.remove(); WIN = null; HOST = null; busy = false; removeEventListener('resize', neuMass); removeEventListener('keydown', taste, true); for (const u of URLS.values()) URL.revokeObjectURL(u); URLS.clear();
  if (ownHold) { ownHold = false; try { G.hold(false); } catch (e) { /* egal */ } } if (ALBUM.onClose) { try { ALBUM.onClose(); } catch (e) { /* egal */ } } }
// Album-Klick: Verschluss-Ton, weißer Blitz (120 ms), kleines Foto fliegt zum Ziel (Vorgabe: Aufgaben-Knopf). Fängt keine Eingaben ab.
function klick(opt) { opt = opt || {}; stil(); TON('verschluss'); const ruhig = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (!ruhig) { const b = document.createElement('div'); b.className = 'alb-blitz'; document.body.appendChild(b); if (b.animate) { const a = b.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 120, easing: 'ease-out' }); a.onfinish = a.oncancel = () => b.remove(); } setTimeout(() => b.remove(), 300); }
  const ziel = opt.ziel || document.getElementById('bGoals'), s = laden().find(q => q.id === opt.seite) || SEITEN[SEITEN.length - 1], k = s && (s.fotos || []).filter(Boolean)[0]; if (!ziel || !k || ruhig) return;
  const f = document.createElement('div'); f.className = 'alb-flug'; const c = document.createElement('canvas'); c.width = 60; c.height = 40; f.appendChild(c); const x0 = innerWidth / 2 - 33, y0 = innerHeight * 0.42 - 26; f.style.left = x0 + 'px'; f.style.top = y0 + 'px'; f.style.transform = 'scale(1.6) rotate(-4deg)'; document.body.appendChild(f);
  quelle(k).then(src => { if (src) c.getContext('2d').drawImage(src, 0, 0, 60, 40); }); const r = ziel.getBoundingClientRect();
  setTimeout(() => { f.style.transform = 'translate(' + (r.left + r.width / 2 - x0 - 33) + 'px,' + (r.top + r.height / 2 - y0 - 26) + 'px) scale(.25) rotate(14deg)'; f.style.opacity = '.2'; }, 260); setTimeout(() => f.remove(), 1050);
}
const ALBUM = window.ALBUM = {
  snap, stadt, text, open, close, mount, klick, wunsch, wunschSetzen(id, x, y) { laden(); const s = SEITEN.find(q => q.id === id); if (s && !(s.fotos || []).filter(Boolean).length && x != null && !s.wunsch) { s.wunsch = [Math.round(x), Math.round(y)]; sichern(); } }, stadtQuelle: null, onClose: null,
  neuFoto(id, x, y) { laden(); const s = SEITEN.find(q => q.id === id); if (!s || x == null) return false; s.fotos = []; s.marken = []; delete s.echt; s.wunsch = [Math.round(x), Math.round(y)]; sichern(); for (const k of [...MEM.keys()]) if (k === id || k.indexOf(id + '#') === 0) MEM.delete(k); if (WIN) { reiter(); zeig(cur, 0); leiste(); } return true; },   /* 31-BUG: Ersatz-Bild verwerfen, echtes Foto vom Ort neu wünschen */
  count: () => laden().length, has: id => laden().some(s => s.id === id), get offen() { return !!WIN; }, get seiten() { return laden().map(s => Object.assign({}, s)); },
  // neues Spiel im selben Platz: Album dieses Platzes leeren
  leeren() { if (window.DEV && (DEV.busy || DEV.test) && slot() !== 'test') return Promise.resolve(false);   // Sicherheit: nie das Album des echten Spielstands
    SEITEN = []; sichern(); MEM.clear(); cur = 0; if (WIN) bau(); return dbClear(); },
  _plan: plan, _neuLaden() { SEITEN = null; MEM.clear(); return laden(); },
};
})();
