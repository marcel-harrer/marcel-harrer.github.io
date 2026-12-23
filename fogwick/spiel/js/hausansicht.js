// hausansicht.js – Haus-Ansicht: Puppenhaus-Querschnitt eines Wohnhauses oder Betriebs (alles per Canvas selbst gezeichnet)
// Öffnen: HAUS.open(b) (Knopf „Ansehen“ im Gebäude-Fenster, Haken // HAUS in ui.js). Liest nur: G.S.people, G.S.b, Uhrzeit.
// Gezeichnet wird nur, solange die Ansicht offen ist (ca. 7 Bilder/Sekunde, kleine Bühne 168×132, pixelgenau vergrößert).
(() => {
'use strict';
const W = 168, H = 132, GY = 124;
const TX = {
  de: { look: 'Ansehen', close: 'Schließen', back: 'Zurück', file: 'Akte', nobody: 'Gerade ist niemand da.', more: '+{n} weitere im Haus', tap: 'Tippe eine Figur an.', home: 'zu Hause', open: 'geöffnet', closed: 'geschlossen', empty: 'steht leer', page: 'Wohnungen {a}–{b}', flat: 'Whg. {n}', inside: '{n} drinnen', v_in: 'Innen', v_out: 'Garten', gnobody: 'Gerade ist niemand im Garten.', st_garden: 'ist im Garten', st_sun: 'sitzt im Garten', st_swing: 'schaukelt', st_grill: 'grillt', st_laundry: 'hängt Wäsche auf', st_gardening: 'gärtnert', st_snow: 'baut am Schneemann',
    st_sleep: 'schläft', st_sick: 'liegt krank im Bett', st_eat: 'isst', st_cook: 'kocht', st_tv: 'sieht fern', st_read: 'liest', st_play: 'spielt', st_music: 'hört Musik', st_desk: 'sitzt am Computer', st_home: 'ist zu Hause', st_work: 'arbeitet', st_shop: 'kauft ein', st_guest: 'ist zu Gast', st_learn: 'lernt', st_wait: 'wartet', st_treat: 'wird untersucht', st_fun: 'hat Spaß', st_film: 'sieht einen Film', st_dance: 'tanzt', st_drink: 'sitzt am Tresen', st_wash: 'wäscht Wäsche', st_visit: 'ist zu Besuch', st_bake: 'bäckt', st_teach: 'unterrichtet', st_doc: 'untersucht', st_serve: 'bedient', st_knit: 'strickt', st_guitar: 'spielt Gitarre', st_keys: 'spielt Keyboard', st_game: 'spielt Videospiele' },
  en: { look: 'Look inside', close: 'Close', back: 'Back', file: 'File', nobody: 'Nobody is here right now.', more: '+{n} more inside', tap: 'Tap a figure.', home: 'at home', open: 'open', closed: 'closed', empty: 'stands empty', page: 'Flats {a}–{b}', flat: 'Flat {n}', inside: '{n} inside', v_in: 'Inside', v_out: 'Garden', gnobody: 'Nobody is in the garden right now.', st_garden: 'is in the garden', st_sun: 'sits in the garden', st_swing: 'is on the swing', st_grill: 'is grilling', st_laundry: 'hangs up laundry', st_gardening: 'is gardening', st_snow: 'is building a snowman',
    st_sleep: 'is asleep', st_sick: 'is sick in bed', st_eat: 'is eating', st_cook: 'is cooking', st_tv: 'is watching TV', st_read: 'is reading', st_play: 'is playing', st_music: 'is listening to music', st_desk: 'is at the computer', st_home: 'is at home', st_work: 'is working', st_shop: 'is shopping', st_guest: 'is a guest', st_learn: 'is learning', st_wait: 'is waiting', st_treat: 'is being examined', st_fun: 'is having fun', st_film: 'is watching a film', st_dance: 'is dancing', st_drink: 'sits at the bar', st_wash: 'is doing laundry', st_visit: 'is visiting', st_bake: 'is baking', st_teach: 'is teaching', st_doc: 'is examining', st_serve: 'is serving', st_knit: 'is knitting', st_guitar: 'is playing guitar', st_keys: 'is playing the keyboard', st_game: 'is playing video games' },
};
const LG = () => (window.LANG === 'en' ? 'en' : 'de');
const tx = (k, o) => { let s = TX[LG()][k] || k; if (o) for (const q in o) s = s.replace('{' + q + '}', o[q]); return s; };

// ---------- Zeichen-Helfer (alles über diese Funktionen, damit der Probelauf DRY nichts malt) ----------
let g = null, DRY = 0, T = 0, NF = 0, HOUR = 12, SKY = ['#8ec8e8', '#d4ecf4'];
// INNEN: Ebenen – LAY 0 alles (Betriebe), 1 nur Stehendes (wird einmal in Offscreen-Bilder gecacht), 2 nur Bewegtes (jedes Bild); Bewegtes steht in an(() => …)
let LAY = 0, INA = 0;
const skipL = () => LAY && (LAY === 1) === (INA > 0);
let ASINK = null;   // beim Cachen gesammelte Bewegt-Teile (werden dann jedes Bild nur noch aufgerufen)
const an = fn => { if (DRY) return; if (LAY === 1) { if (ASINK) ASINK.push(fn); return; } INA++; try { fn(); } finally { INA--; } };
let R = (x, y, w, h, c) => { if (DRY || skipL()) return; g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const P = (x, y, c) => R(x, y, 1, 1, c);
const hx = c => { if (c[0] === 'r') return c.slice(c.indexOf('(') + 1).split(',').slice(0, 3).map(v => parseInt(v, 10)); c = c.replace('#', ''); if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; };
const shC = new Map(), mixC = new Map();
const sh = (c, f) => { const key = c + f; let v = shC.get(key); if (v) return v; const a = hx(c), t = f < 0 ? 0 : 255, k = Math.abs(f); v = '#' + a.map(q => Math.round(q + (t - q) * k).toString(16).padStart(2, '0')).join(''); if (shC.size > 4000) shC.clear(); shC.set(key, v); return v; };
const mix = (a, b, k) => { k = Math.round(k * 64) / 64; const key = a + b + k; let v = mixC.get(key); if (v) return v; const x = hx(a), y = hx(b); v = '#' + x.map((q, i) => Math.round(q + (y[i] - q) * k).toString(16).padStart(2, '0')).join(''); if (mixC.size > 4000) mixC.clear(); mixC.set(key, v); return v; };
const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const box = (x, y, w, h, c, o) => { R(x, y, w, h, o || sh(c, -0.45)); R(x + 1, y + 1, w - 2, h - 2, c); };           // Kasten mit Rand
const FONT = { A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: { w: 5, r: [17, 27, 21, 17, 17] }, N: { w: 4, r: [9, 13, 11, 9, 9] }, O: [7, 5, 5, 5, 7], P: [6, 5, 6, 4, 4], Q: [2, 5, 5, 6, 3], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 2, 2], W: { w: 5, r: [17, 17, 21, 27, 17] }, X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [6, 1, 2, 4, 7], 3: [6, 1, 2, 1, 6], 4: [5, 5, 7, 1, 1], 5: [7, 4, 6, 1, 6], 6: [3, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 6], '-': [0, 0, 7, 0, 0], '.': [0, 0, 0, 0, 2], '!': [2, 2, 2, 0, 2], '&': [2, 5, 2, 5, 3], "'": [2, 2, 0, 0, 0], ':': [0, 2, 0, 2, 0], '+': [0, 2, 7, 2, 0] };
const gw = ch => { const f = FONT[ch]; return f && f.w ? f.w : 3; };
const glyph = (ch, x, y, c, k) => { const f = FONT[ch]; if (!f) return; const w = f.w || 3, r = f.r || f; for (let j = 0; j < 5; j++) for (let i = 0; i < w; i++) if (r[j] & (1 << (w - 1 - i))) R(x + i * k, y + j * k, k, k, c); };
const txt = (s, x, y, c) => { if (DRY) return; s = String(s).toUpperCase(); for (const ch of s) { glyph(ch, x, y, c, 1); x += gw(ch) + 1; } };
const txtW = s => { let n = 0; for (const ch of String(s).toUpperCase()) n += gw(ch) + 1; return n - 1; };
function scaled(k, ox, oy, fn) { if (DRY) return; const R0 = R; R = (x, y, w, h, c) => { const x1 = ox + Math.round((x - ox) * k), y1 = oy + Math.round((y - oy) * k), x2 = ox + Math.round((x + w - ox) * k), y2 = oy + Math.round((y + h - oy) * k); R0(x1, y1, Math.max(1, x2 - x1), Math.max(1, y2 - y1), c); }; try { fn(); } finally { R = R0; } }
const glow = (x, y, r, col, a) => { if (DRY || a <= 0 || skipL()) return; const gr = g.createRadialGradient(x, y, 0, x, y, r), c = hx(col); gr.addColorStop(0, 'rgba(' + c + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const blink = (n, ph) => Math.floor(T * (n || 2) + (ph || 0));   // Bildzähler für kleine Bewegungen

// ---------- Figuren (eigene Seitenansicht, Farben aus dem echten Aussehen der Person) ----------
const HCLASS = { glatze: 'bald', halbglatze: 'half', kurz: 'short', seitenscheitel: 'short', popper: 'short', igel: 'short', vokuhila: 'tail', iro: 'iro', dauerwelle: 'big', toupiert: 'big', locken: 'big', afro: 'big', lang: 'long', bob: 'long', seitenzopf: 'long', zoepfe: 'long', pferdeschwanz: 'tail', dutt: 'bun', hochsteck: 'bun' };
const figC = new WeakMap();   // nichts an die Person hängen (Spielstand bleibt sauber)
function figOf(p) {
  const old = figC.get(p); if (old && old.age === p.age && old.lk === p._lkK) return old;
  const A = window.PEOPLEART || {}, C = A.colors || {}, HC = A.hairColors || {}, SK = A.skins || {};
  let L = null; try { L = window.PEOPLE && PEOPLE.lookNow ? PEOPLE.lookNow(p) : p.look; } catch (e) { L = p.look; } L = L || {};
  const part = (s, i) => (typeof s === 'string' ? s.split(':')[i] : null), col = (s, def) => C[part(s, 1)] || C[part(s, 0)] || def;
  const hair = typeof L.hair === 'string' ? { style: L.hair, color: L.hairColor } : (L.hair || {}), body = typeof L.body === 'string' ? L.body : (L.body && L.body.build) || 'normal';
  const bt = part(L.bottom, 0) || 'jeans', det = (L.face && L.face.detail) || '', hd = part(L.head, 0);
  const F = { age: p.age, lk: p._lkK, skin: SK[L.skin] || L.skin || '#eab890', hair: HC[hair.color] || C[hair.color] || '#6a4424', hs: HCLASS[hair.style] || 'short', top: col(L.top, C[L.color] || '#32a8a0'), bot: col(L.bottom, bt === 'rock' ? '#ea7460' : '#3e68a4'),
    skirt: bt === 'rock' || bt === 'minirock' || part(L.top, 0) === 'kleid' || part(L.top, 0) === 'samtkleid', shoes: col(L.shoes, '#4a3020'), kid: p.age < 11 ? 2 : p.age < 16 ? 1 : 0, wide: body === 'stout' || body === 'round',
    glasses: !!(L.glasses || L.sunglasses), beard: det === 'vollbart' ? 2 : det === 'schnauzer' ? 1 : 0, hat: hd ? { c: col(L.head, '#2c58b0'), t: hd } : null, jacket: L.jacket && part(L.jacket, 0) !== 'regenjacke' ? col(L.jacket, null) : null,
    apron: Array.isArray(L.accessory) && L.accessory.includes('schuerze') };
  if (part(L.top, 0) === 'kleid' || part(L.top, 0) === 'samtkleid') F.bot = F.top;
  F.key = [F.skin, F.hair, F.hs, F.top, F.bot, +F.skirt, F.shoes, F.kid, +F.wide, +F.glasses, F.beard, F.hat ? F.hat.c + F.hat.t : '', F.jacket || '', +F.apron].join('|');
  figC.set(p, F); return F;
}
const sprC = {};
// pose: stand | back | sitS (seitlich auf Stuhl) | sitF (von vorn, Sofa) | floor | lie (nur Kopf, Decke malt das Bett)
function sprite(F, pose, dir, fr, outfit) {
  const key = F.key + '~' + pose + dir + fr + (outfit || ''); if (sprC[key]) return sprC[key];
  const cw = 22, chh = 30, t = document.createElement('canvas'); t.width = cw; t.height = chh; const c = t.getContext('2d'), r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const cx = 11, by = 28, hh = F.kid === 2 ? 6 : 7, th = F.kid === 2 ? 5 : F.kid ? 6 : 7, lh = F.kid === 2 ? 3 : F.kid ? 4 : 5, tw = F.kid === 2 ? 5 : F.wide ? 9 : 7, hw = tw >> 1;
  let top = F.top, bot = F.bot; const skin = F.skin, skD = sh(skin, -0.18), hc = F.hair, coat = outfit === 'doc' ? '#f2f2ee' : outfit === 'police' ? '#2c3e6a' : outfit === 'fire' ? '#b8402c' : F.jacket;
  if (outfit === 'police') bot = '#22305a'; if (outfit === 'fire') bot = '#3a3430'; if (outfit === 'pj') { top = mix(F.top, '#cfe0f0', 0.6); bot = top; }
  let tTop, hTop;
  const torso = y => { tTop = y; r(cx - hw, y, tw, th, coat || top); if (coat) r(cx - 1, y, outfit === 'doc' ? 1 : 3, th, outfit === 'doc' ? '#c8ccd0' : top); r(cx + hw, y + 1, 1, th - 1, sh(coat || top, -0.2));
    if (F.apron || outfit === 'baker' || outfit === 'apron') { r(cx - 2, y + 2, 5, th - 1, outfit === 'apron' ? '#c8e0d0' : '#f6f2e8'); r(cx - 1, y, 1, 2, '#f6f2e8'); r(cx + 1, y, 1, 2, '#f6f2e8'); }
    if (outfit === 'police') { c.fillStyle = '#f0c82c'; c.fillRect(cx - 2, y + 1, 1, 1); }
    if (outfit === 'fire') r(cx - hw, y + th - 2, tw, 1, '#f0c82c'); };
  const arms = (y, up) => { const ac = coat || top; r(cx - hw - 1, y + 1, 1, th - 3, ac); r(cx + hw + 1, y + 1, 1, th - 3, ac); r(cx - hw - 1, y + th - 2 - (up ? 1 : 0), 1, 1, skin); r(cx + hw + 1, y + th - 2, 1, 1, skin); };
  const head = (y, back, shut) => { hTop = y; const d = back ? 0 : dir;
    r(cx - 3, y + 1, 7, hh - 2, skin); r(cx - 2, y, 5, 1, skin); r(cx - 2, y + hh - 1, 5, 1, skD);
    const hs = F.hs;
    if (back) { if (hs !== 'bald') { r(cx - 3, y, 7, hs === 'half' ? 3 : hh - 2, hc); r(cx - 2, y - 1, 5, 1, hc); } if (hs === 'long' || hs === 'tail') r(cx - 3, y + hh - 2, 7, hs === 'long' ? 3 : 1, hc); if (hs === 'tail') r(cx - 1, y + hh - 1, 2, 3, hc); if (hs === 'big') { r(cx - 4, y, 9, hh - 2, hc); r(cx - 3, y - 2, 7, 2, hc); } }
    else {
      if (hs === 'short' || hs === 'tail' || hs === 'long' || hs === 'bun') { r(cx - 2, y - 1, 5, 1, hc); r(cx - 3, y, 7, 2, hc); r(cx - 3, y + 2, 1, 1, hc); r(cx + 3, y + 2, 1, 1, hc); r(cx - 3 * (d || 1), y + 2, 1, 1, hc); }
      if (hs === 'long') { r(cx - 4, y + 1, 1, hh + 1, hc); r(cx + 4, y + 1, 1, hh + 1, hc); r(cx - 3, y + 2, 1, hh - 1, hc); r(cx + 3, y + 2, 1, hh - 1, hc); }
      if (hs === 'tail') r(cx - 4 * (d || 1), y + 2, 1, 4, hc);
      if (hs === 'bun') r(cx - 1, y - 3, 3, 2, hc);
      if (hs === 'big') { r(cx - 3, y - 2, 7, 1, hc); r(cx - 4, y - 1, 9, 3, hc); r(cx - 4, y + 2, 1, 3, hc); r(cx + 4, y + 2, 1, 3, hc); r(cx - 3, y + 2, 1, 1, hc); r(cx + 3, y + 2, 1, 1, hc); }
      if (hs === 'iro') { r(cx - 1, y - 3, 2, 4, hc); r(cx - 3, y, 7, 1, sh(skin, -0.25)); }
      if (hs === 'half') { r(cx - 3, y + 1, 1, 3, hc); r(cx + 3, y + 1, 1, 3, hc); }
      const ey = y + (hh === 6 ? 3 : 3);
      if (shut) { r(cx - 2, ey, 2, 1, '#3a2620'); r(cx + 1, ey, 2, 1, '#3a2620'); }
      else if (F.glasses) { r(cx - 3, ey, 7, 1, '#3a3030'); r(cx - 2 + d, ey, 1, 1, '#e8f4f8'); r(cx + 1 + d, ey, 1, 1, '#e8f4f8'); }
      else { r(cx - 2 + d, ey, 1, 1, '#2a1c18'); r(cx + 1 + d, ey, 1, 1, '#2a1c18'); }
      r(cx - 3, ey + 1, 1, 1, sh(skin, -0.08)); r(cx + 3, ey + 1, 1, 1, sh(skin, -0.08));
      if (!shut) r(cx + d, ey + 2, 1, 1, sh(skin, -0.35));
      if (F.beard === 2) { r(cx - 3, y + hh - 3, 7, 2, hc); r(cx - 2, y + hh - 1, 5, 1, hc); r(cx + d, ey + 2, 1, 1, sh(hc, -0.4)); } else if (F.beard === 1) r(cx - 1 + d, ey + 1, 3, 1, hc);
    }
    if (outfit === 'baker') { r(cx - 3, y - 1, 7, 2, '#f6f2e8'); r(cx - 4, y - 4, 9, 3, '#fffdf6'); r(cx - 3, y - 5, 7, 1, '#fffdf6'); r(cx - 4, y - 2, 9, 1, '#d8d2c2'); }
    else if (outfit === 'police') { r(cx - 3, y - 2, 7, 3, '#22305a'); r(cx - 4, y + 1, 9, 1, '#141c38'); r(cx, y - 1, 1, 1, '#f0c82c'); }
    else if (outfit === 'fire') { r(cx - 3, y - 2, 7, 3, '#c8302c'); r(cx - 4, y + 1, 9, 1, '#8a1c1c'); r(cx, y - 1, 1, 1, '#f0c82c'); }
    else if (F.hat && !shut) { r(cx - 3, y - 1, 7, 2, F.hat.c); r(cx - 2, y - 2, 5, 1, F.hat.c); if (F.hat.t !== 'haube' && F.hat.t !== 'kopftuch' && F.hat.t !== 'stirnband') r(back ? cx - 4 : cx - 4 + d, y + 1, 9, 1, sh(F.hat.c, -0.3)); }
  };
  const legs = (y, n) => { if (F.skirt && outfit !== 'police' && outfit !== 'fire') { r(cx - hw, y, tw, Math.min(3, n - 1), bot); r(cx - hw - (tw > 5 ? 1 : 0), y + 1, tw + (tw > 5 ? 2 : 0), Math.min(2, n - 2), bot); r(cx - 2, y + Math.min(3, n - 1), 1, n - Math.min(3, n - 1), skin); r(cx + 1, y + Math.min(3, n - 1), 1, n - Math.min(3, n - 1), skin); } else { r(cx - hw, y, hw, n, bot); r(cx + 1, y, hw, n, bot); r(cx - hw, y, tw, 1, bot); r(cx + hw, y, 1, n, sh(bot, -0.2)); }
    r(cx - hw, y + n, hw, 1, F.shoes); r(cx + 1, y + n, hw, 1, F.shoes); };
  if (pose === 'lie') { head(by - hh - 1, false, true); r(cx - hw, by - 1, tw, 1, top); }
  else if (pose === 'sitS') { const sy = by - 4, d = dir || 1, n = F.kid === 2 ? 2 : 3; torso(sy - th); const ac = coat || top;
    r(d > 0 ? cx - 1 : cx - 4, sy - 2, 6, 2, bot); r(d > 0 ? cx - 1 : cx - 4, sy - 2, 6, 1, sh(bot, 0.14)); const lx = d > 0 ? cx + 3 : cx - 4; r(lx, sy, 2, n, F.skirt ? skin : bot); r(d > 0 ? lx : lx - 1, sy + n, 3, 1, F.shoes);
    r(d > 0 ? cx + hw - 1 : cx - hw - 2, sy - th + 2 - (fr & 1), 3, 1, ac); r(d > 0 ? cx + hw + 2 : cx - hw - 3, sy - th + 2 - (fr & 1), 1, 1, skin); head(sy - th - hh, false, outfit === 'zz'); }
  else if (pose === 'sitF') { const sy = by - 3; torso(sy - th); arms(sy - th); r(cx - hw, sy - 1, tw, 2, sh(bot, 0.14)); r(cx, sy - 1, 1, 2, bot); r(cx - hw, sy + 1, hw, 1, F.skirt ? skin : bot); r(cx + 1, sy + 1, hw, 1, F.skirt ? skin : bot); r(cx - hw, sy + 2, hw, 1, F.shoes); r(cx + 1, sy + 2, hw, 1, F.shoes); head(sy - th - hh, false, outfit === 'zz'); }
  else if (pose === 'floor') { torso(by - 2 - th); arms(by - 2 - th, fr & 1); r(cx - hw - 1, by - 2, tw + 2, 2, bot); r(cx - hw - 2, by - 1, 1, 1, F.shoes); r(cx + hw + 2, by - 1, 1, 1, F.shoes); head(by - 2 - th - hh, false, outfit === 'zz'); }
  else { const bob = pose === 'dance' ? (fr & 1) : 0; legs(by - 1 - lh, lh); torso(by - 1 - lh - th + bob); if (pose === 'dance') { const ac = coat || top, y = tTop; r(cx - hw - 1, y - (fr & 1 ? 2 : -1), 1, 3, ac); r(cx + hw + 1, y - (fr & 1 ? -1 : 2), 1, 3, ac); r(cx - hw - 1, y - (fr & 1 ? 3 : -4), 1, 1, skin); r(cx + hw + 1, y - (fr & 1 ? -4 : 3), 1, 1, skin); } else arms(tTop, fr & 1); head(tTop - hh, pose === 'back', outfit === 'zz'); }
  const o = document.createElement('canvas'); o.width = cw; o.height = chh; const q = o.getContext('2d');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.drawImage(t, dx, dy);
  q.globalCompositeOperation = 'source-in'; q.fillStyle = '#2e1c14'; q.fillRect(0, 0, cw, chh); q.globalCompositeOperation = 'source-over'; q.drawImage(t, 0, 0);
  o._h = pose === 'lie' ? hh + 2 : by - (hTop || 0) + 2; return sprC[key] = o;
}
function drawFig(F, pose, x, y, dir, fr, outfit) { if (DRY) return 0; const s = sprite(F, pose, dir || 0, fr || 0, outfit); g.drawImage(s, Math.round(x) - 11, Math.round(y) - 28); return s._h; }

// ---------- Raum-Grundlage ----------
let M = null;   // aktueller Raum beim Zeichnen
const mkRoom = (kind, x, y, w, h, o) => Object.assign({ kind, x, y, w, h, fy: y + h, tier: 1, unit: -1, seed: 7, slots: [], front: [], lamps: [], occ: {}, lit: false, biz: 0, hs: 7, ob: [], surf: [], wins: [], taken: new Set() }, o || {});
const resetRoom = rm => { rm.slots = []; rm.front = []; rm.lamps = []; rm.ob = []; rm.surf = []; rm.wins = []; rm.taken = new Set(); };   // INNEN
const slot = (roles, pose, x, o) => { M.slots.push(Object.assign({ roles: roles.split('|'), pose, x, y: M.fy, dir: 0 }, o || {})); };
const N = role => M.occ[role] || 0;
const lampAt = (x, y, col, r, pend, kind) => M.lamps.push([x, y, col || '#ffd890', r || 34, pend || kind === 'cone' ? 0 : 1, kind || (pend ? 'pend' : '')]);   // INNEN: kind 'tv' flimmert (jedes Bild), 'pend'/'cone' = Raumlicht mit Lichtkegel
const floorC = c => { R(M.x, M.fy, M.w, 1, c); R(M.x, M.fy + 1, M.w, 1, sh(c, -0.25)); if (!DRY) for (let i = M.x + 5; i < M.x + M.w; i += 9) P(i, M.fy, sh(c, -0.18)); };
function wallp(base, style, c2, c3) {   // 27B-DINGE: c3 = Akzent der neuen Tapeten (Baumarkt)
  const x = M.x, y = M.y, w = M.w, h = M.h; R(x, y, w, h, base); if (DRY) return; c2 = c2 || sh(base, -0.12);
  if (style && style.charCodeAt(1) === 95) { wallNeu(x, y, w, h, base, style, c2, c3 || sh(c2, 0.3)); R(x, y, w, 1, sh(base, -0.22)); R(x, M.fy - 2, w, 2, sh(base, -0.38)); R(x, M.fy - 3, w, 1, sh(base, -0.2)); return; }
  if (style === 'stripe') for (let i = x + 2; i < x + w; i += 6) { R(i, y, 2, h, c2); }
  else if (style === 'dots') for (let j = y + 3; j < y + h - 3; j += 5) for (let i = x + 2 + ((j - y) % 10 ? 3 : 0); i < x + w - 1; i += 6) P(i, j, c2);
  else if (style === 'flower') for (let j = y + 3, k = 0; j < y + h - 4; j += 7, k++) for (let i = x + 3 + (k & 1 ? 4 : 0); i < x + w - 2; i += 8) { R(i - 1, j, 3, 1, c2); R(i, j - 1, 1, 3, c2); P(i, j, sh(base, 0.35)); }
  else if (style === 'wood') { for (let j = y + 4; j < y + h; j += 5) R(x, j, w, 1, c2); for (let j = y, k = 0; j < y + h; j += 5, k++) for (let i = x + 6 + (k & 1 ? 9 : 0); i < x + w; i += 18) R(i, j, 1, 5, c2); }
  else if (style === 'brick') { for (let j = y + 3; j < y + h; j += 4) R(x, j, w, 1, c2); for (let j = y, k = 0; j < y + h; j += 4, k++) for (let i = x + 3 + (k & 1 ? 4 : 0); i < x + w; i += 8) R(i, j, 1, 3, c2); }
  else if (style === 'boards') { for (let i = x + 5; i < x + w; i += 6) R(i, y, 1, h, c2); for (let i = x + 2; i < x + w; i += 6) { P(i, y + 4, c2); P(i, y + h - 7, c2); } }
  else if (style === 'panel') { for (let j = y + 5; j < y + h; j += 6) { R(x, j, w, 1, c2); R(x, j + 1, w, 1, sh(base, 0.12)); } }
  else if (style === 'tile') { for (let j = y + 1; j < y + h; j += 4) R(x, j, w, 1, c2); for (let i = x + 1; i < x + w; i += 4) R(i, y, 1, h, c2); }
  else if (style === 'diamond') for (let j = y + 2, k = 0; j < y + h - 3; j += 4, k++) for (let i = x + 2 + (k & 1 ? 3 : 0); i < x + w - 1; i += 6) { P(i, j, c2); P(i - 1, j + 1, c2); P(i + 1, j + 1, c2); P(i, j + 2, c2); }
  // INNEN: 80er-Tapeten
  else if (style === 'raufaser' || style === 'stain') { const r = rnd(M.seed + 11); for (let i = 0; i < (w * h) / 14; i++) P(x + r() * w, y + r() * (h - 3), r() < 0.5 ? c2 : sh(base, 0.06));
    if (style === 'stain') { const sx = x + 6 + r() * (w - 20), sy = y + 2; R(sx, sy, 7, 3, sh(base, -0.07)); R(sx + 1, sy + 3, 5, 2, sh(base, -0.07)); R(sx + 2, sy + 5, 2, 1, sh(base, -0.07)); R(sx, sy + 1, 1, 2, sh(base, -0.13)); R(x + w - 9, y + h - 12, 4, 3, sh(base, -0.1)); P(x + w - 8, y + h - 13, sh(base, 0.12)); } }
  else if (style === 'orange') for (let j = y + 4, k = 0; j < y + h - 4; j += 9, k++) for (let i = x + 3 + (k & 1 ? 5 : 0); i < x + w - 3; i += 10) { R(i - 2, j - 1, 5, 3, c2); R(i - 1, j - 2, 3, 5, c2); R(i - 1, j - 1, 3, 3, sh(base, 0.12)); P(i, j, c2); }
  else if (style === 'geo') for (let j = y + 3, k = 0; j < y + h - 4; j += 7, k++) for (let i = x + 2 + (k & 1 ? 4 : 0); i < x + w - 3; i += 9) { const q = (i * 7 + j * 3) % 3; if (q === 0) { P(i + 1, j, c2); R(i, j + 1, 3, 1, c2); } else if (q === 1) { P(i, j, c2); P(i + 1, j + 1, c2); P(i + 2, j, c2); P(i + 3, j + 1, c2); } else { R(i, j, 2, 2, sh(c2, 0.15)); } }
  else if (style === 'damask') for (let j = y + 3, k = 0; j < y + h - 5; j += 8, k++) for (let i = x + 3 + (k & 1 ? 5 : 0); i < x + w - 3; i += 10) { P(i, j, c2); R(i - 1, j + 1, 3, 1, c2); R(i - 2, j + 2, 5, 1, c2); R(i - 1, j + 3, 3, 1, c2); P(i, j + 4, c2); P(i, j + 2, sh(base, 0.12)); }
  else if (style === 'stars') for (let j = y + 4, k = 0; j < y + h - 4; j += 7, k++) for (let i = x + 3 + (k & 1 ? 4 : 0); i < x + w - 2; i += 8) { P(i, j, c2); P(i - 1, j + 1, c2); P(i + 1, j + 1, c2); P(i, j + 2, c2); P(i, j + 1, k & 1 ? '#f0c82c' : c2); }
  else if (style === 'check') { for (let j = y; j < y + h; j += 6) for (let i = x + ((j - y) / 6 & 1 ? 3 : 0); i < x + w; i += 6) R(i, j, 3, 3, c2); }
  else { const r = rnd(M.seed); for (let i = 0; i < 3; i++) R(x + 3 + r() * (w - 10), y + 4 + r() * (h - 14), 3 + r() * 3, 1, c2); }
  R(x, y, w, 1, sh(base, -0.22)); R(x, M.fy - 2, w, 2, sh(base, -0.38)); R(x, M.fy - 3, w, 1, sh(base, -0.2));
}
// 27B-DINGE: Wände nach dem Baumarkt-Einkauf – Farbe, Muster-Tapeten (Streifen, Blumen, Karo, 80er-Geometrie) und Themen (Musik, Sport, Natur, Kinder)
function wallNeu(x, y, w, h, base, style, c2, c3) {
  const yb = M.fy - 3, r = rnd((M.hs || M.seed) * 7 + style.length * 131 + 3), X1 = x + w;
  let ox = 0, oy = 0; const PL = [];   // 27B-FIX: Verschiebung des aktuellen Motivs + schon gesetzte Motive
  const clip = (i, j, ww, hh, c) => { i += ox; j += oy; if (i >= x && j >= y + 1 && i + ww <= X1 && j + hh <= yb) R(i, j, ww, hh, c); }, dot = (i, j, c) => clip(i, j, 1, 1, c);
  // 27B-FIX: Motive nur ganz zeigen – nicht halb hinter Lampe/Möbeln/Fenster/Bildern (M.wob aus dem Trockenlauf) und nicht am Rand angeschnitten
  //   kleine Ecke dahinter ist ok (wirkt wie „hinter dem Schrank“), mehr als ein Fünftel verdeckt → Motiv weglassen; an der Hängelampe nie
  const OB = M.wob || [], ok = (a0, b0, a1, b1) => { if (a0 < x + 1 || b0 < y + 2 || a1 > X1 - 1 || b1 > yb - 1) return false; const A = (a1 - a0 + 1) * (b1 - b0 + 1); let cov = 0;
    for (const o of OB) { const iw = Math.min(a1 + 1, o[1]) - Math.max(a0, o[0]), ih = Math.min(b1 + 1, o[3]) - Math.max(b0, o[2]); if (iw <= 0 || ih <= 0) continue; if (o[2] === y && o[3] === y + 10) return false; cov += iw * ih; }
    for (const o of PL) if (a0 <= o[1] + 1 && a1 >= o[0] - 1 && b0 <= o[3] + 1 && b1 >= o[2] - 1) return false;
    return cov <= A * 0.12; };
  // 27B-FIX: Motiv an der Rasterstelle oder leicht verschoben in eine freie Lücke setzen (so bleibt das Muster auch in vollen Zimmern erkennbar)
  const DX = [0, -2, 2, -4, 4, -6, 6], fit = (a0, b0, a1, b1, my) => { const DY = my === 0 ? [0] : my === 2 ? [0, -2, 2] : [0, -2, 2, -4, 4];
    for (const dy of DY) for (const dx of DX) if (ok(a0 + dx, b0 + dy, a1 + dx, b1 + dy)) { ox = dx; oy = dy; PL.push([a0 + dx, a1 + dx, b0 + dy, b1 + dy]); return true; } return false; };
  if (style === 'w_paint') {   // frisch gestrichen: ganz feine Rollspuren, sonst ruhig
    const lt = sh(base, 0.05), dk = sh(base, -0.04); for (let i = x + 6; i < X1; i += 13) R(i, y + 1, 1, yb - y - 1, lt);
    for (let i = 0; i < (w * h) / 46; i++) dot(x + ((r() * w) | 0), y + 1 + ((r() * (yb - y - 1)) | 0), r() < 0.5 ? lt : dk); R(x, y + 1, w, 1, sh(base, 0.07)); return; }
  if (style === 'w_streifen') {   // breite 80er-Blockstreifen mit Begleitlinie
    for (let i = x + 1; i < X1; i += 9) { R(i, y, Math.min(3, X1 - i), yb - y, c2); if (i + 3 < X1) R(i + 3, y, 1, yb - y, sh(c2, 0.3)); if (i + 6 < X1) R(i + 6, y, 1, yb - y, c3); } return; }
  if (style === 'w_blumen') {   // Blüten mit Blättchen, versetzt
    const lf = mix(c2, '#4e7a3e', 0.6), lf2 = sh(lf, -0.2);
    for (let j = y + 5, k = 0; j < yb - 2; j += 10, k++) for (let i = x + 4 + (k & 1 ? 6 : 0); i < X1 - 3; i += 12) { if (!fit(i - 3, j - 2, i + 3, j + 3)) continue;   // 27B-FIX
      dot(i, j - 2, c2); clip(i - 1, j - 1, 3, 1, c2); clip(i - 2, j, 5, 1, c2); clip(i - 1, j + 1, 3, 1, c2); dot(i, j + 2, c2); dot(i - 1, j - 1, sh(c2, 0.3)); dot(i, j, c3);
      dot(i + 2, j + 2, lf); dot(i + 3, j + 3, lf); dot(i + 2, j + 3, lf2); dot(i - 3, j + 2, lf2); }
    return; }
  if (style === 'w_karo') {   // Karo (Schotten-Art): breite Bahnen, dunkle Kreuzungen, feiner Faden
    const m = mix(base, c2, 0.45), fd = sh(base, -0.07);
    for (let j = y + 3; j < yb; j += 10) R(x, j, w, Math.min(3, yb - j), m); for (let i = x + 3; i < X1; i += 10) R(i, y, Math.min(3, X1 - i), yb - y, m);
    for (let j = y + 3; j < yb; j += 10) for (let i = x + 3; i < X1; i += 10) R(i, j, Math.min(3, X1 - i), Math.min(3, yb - j), c2);
    for (let j = y + 8; j < yb; j += 10) R(x, j, w, 1, fd); for (let i = x + 8; i < X1; i += 10) R(i, y, 1, yb - y, fd);
    for (let j = y + 4; j < yb; j += 10) for (let i = x; i < X1; i += 2) dot(i, j, c3); for (let i = x + 4; i < X1; i += 10) for (let j = y + 1; j < yb; j += 2) dot(i, j, c3);
    return; }
  if (style === 'w_geo') {   // Memphis-80er: Dreiecke, Zickzack, Ringe, Punkte-Raster, Striche – dicht gestreut
    const c4 = sh(base, -0.42), cs = [c2, c3, mix(c2, c3, 0.5)];
    for (let j = y + 3, k = 0; j < yb - 3; j += 7, k++) for (let i = x + 2 + (k % 3) * 3, n = 0; i < X1 - 6; i += 9, n++) {
      const q = (r() * 6) | 0, c = cs[(k + n) % 3]; if (!fit(i, j, i + 6, j + 4)) continue;   // 27B-FIX
      if (q === 0) { dot(i + 2, j, c); clip(i + 1, j + 1, 3, 1, c); clip(i, j + 2, 5, 1, sh(c, -0.2)); }
      else if (q === 1) { const z = [2, 1, 0, 1, 2, 1]; for (let s2 = 0; s2 < 6; s2++) dot(i + s2, j + z[s2], c); }
      else if (q === 2) { clip(i, j, 3, 1, c); clip(i, j + 2, 3, 1, c); dot(i, j + 1, c); dot(i + 2, j + 1, c); }
      else if (q === 3) { for (let a = 0; a < 3; a++) for (let b2 = 0; b2 < 2; b2++) dot(i + a * 2, j + b2 * 2, c4); }
      else if (q === 4) { for (let s2 = 0; s2 < 4; s2++) dot(i + s2, j + 3 - s2, c); dot(i + 4, j + 3, c4); }
      else { clip(i, j, 2, 2, c); dot(i + 3, j + 2, cs[(k + n + 1) % 3]); } }
    return; }
  if (style === 't_musik') {   // Notenlinien mit Noten, ab und zu eine Schallplatte
    const ln = sh(base, -0.08);   // 27B-FIX: vin weg
    for (let j = y + 6, k = 0; j < yb - 5; j += 12, k++) { for (let s = 0; s < 3; s++) R(x, j + s * 2, w, 1, ln);
      for (let i = x + 3 + (k & 1 ? 6 : 0), n = 0; i < X1 - 8; i += 12, n++) { const c = n & 1 ? c3 : c2, q = (n + k * 3) % 4, hy = j + ((n + k) % 3) * 2 - 1;
        if (q === 3 ? !fit(i + 1, j - 3, i + 5, j + 7, 0) : !fit(i, hy - 5, i + (q === 1 ? 8 : 5), hy + 2, 2)) continue;   // 27B-FIX
        if (q === 3) { const T = ['.X..', '.XX.', '.X.X', '.XX.', 'XX..', 'X.XX', 'X.X.', '.XX.', '..X.', 'XX..'];   // 27B-FIX: Violinschlüssel statt dunkler Schallplatte (wirkte halb verdeckt wie ein Klecks)
          for (let a = 0; a < T.length; a++) for (let b = 0; b < 4; b++) if (T[a][b] === 'X') dot(i + 1 + b, j - 3 + a, c); }
        else if (q === 1) { clip(i, hy, 2, 2, c); clip(i + 5, hy, 2, 2, c); clip(i + 2, hy - 5, 1, 6, c); clip(i + 7, hy - 5, 1, 6, c); clip(i + 2, hy - 5, 6, 1, c); clip(i + 2, hy - 4, 6, 1, sh(c, -0.15)); }
        else { clip(i, hy, 2, 2, c); clip(i + 2, hy - 5, 1, 6, c); dot(i + 3, hy - 5, c); dot(i + 4, hy - 4, c); dot(i + 4, hy - 3, c); } } }
    return; }
  if (style === 't_sport') {   // Fußbälle, Tennisbälle, Wimpel
    const W0 = '#f6f2e8', bk = '#2a2a30';
    for (let j = y + 4, k = 0; j < yb - 5; j += 10, k++) for (let i = x + 3 + (k & 1 ? 6 : 0), n = 0; i < X1 - 6; i += 11, n++) { const q = (n + k) % 3; if (!fit(i, j - 1, i + 6, j + 7)) continue;   // 27B-FIX
      if (q === 0) { clip(i + 1, j, 3, 1, W0); clip(i, j + 1, 5, 3, W0); clip(i + 1, j + 4, 3, 1, sh(W0, -0.2)); dot(i + 2, j + 2, bk); dot(i + 1, j + 1, bk); dot(i + 3, j + 1, bk); dot(i + 1, j + 3, sh(W0, -0.35)); dot(i + 3, j + 3, sh(W0, -0.35)); dot(i + 2, j, sh(W0, -0.15)); }
      else if (q === 1) { clip(i + 1, j + 1, 3, 1, '#d8e04a'); clip(i, j + 2, 5, 2, '#d8e04a'); clip(i + 1, j + 4, 3, 1, '#a8b030'); dot(i, j + 2, W0); dot(i + 1, j + 3, W0); dot(i + 3, j + 2, W0); dot(i + 4, j + 3, W0); }
      else { clip(i, j, 1, 7, '#8a5a34'); clip(i + 1, j, 5, 1, c2); clip(i + 1, j + 1, 4, 1, c3); clip(i + 1, j + 2, 3, 1, c2); dot(i + 1, j + 3, c2); dot(i, j - 1, '#e8c860'); } }
    return; }
  if (style === 't_natur') {   // Farnzweige, kleine Blüten und Vögel
    const g1 = '#5e8e4a', g2 = '#86b060', g3 = '#3e6a36', vg = sh(base, -0.45);
    for (let j = y + 4, k = 0; j < yb - 7; j += 12, k++) for (let i = x + 4 + (k & 1 ? 6 : 0), n = 0; i < X1 - 6; i += 12, n++) { const q = (n + k) % 3; if (!fit(i - 2, j - 1, i + 9, j + 7)) continue;   // 27B-FIX
      if (q !== 2) { clip(i, j, 1, 7, g3); dot(i, j - 1, g2); for (let s = 0; s < 3; s++) { const yy = j + 1 + s * 2; clip(i - 2, yy, 2, 1, s & 1 ? g1 : g2); clip(i + 1, yy + 1, 2, 1, s & 1 ? g2 : g1); } if (q === 1) { dot(i + 3, j + 5, c3); dot(i + 4, j + 4, c3); dot(i + 4, j + 5, sh(c3, 0.3)); dot(i + 5, j + 5, c3); dot(i + 4, j + 6, c3); } }
      else { const m = [1, 0, 1, 0, 1]; for (let s = 0; s < 5; s++) dot(i + s, j + 2 + m[s], vg); dot(i + 6, j + 6, vg); dot(i + 7, j + 5, vg); dot(i + 8, j + 6, vg); } }
    return; }
  if (style === 't_kinder') {   // Luftballons, Sterne, Wölkchen
    const bal = ['#e8504a', '#3e8ad8', '#f0c82c', '#5ab85a', c2], ys = '#f0c82c', cl = '#fbf8f0', str = sh(base, -0.35);
    for (let j = y + 4, k = 0; j < yb - 7; j += 11, k++) for (let i = x + 3 + (k & 1 ? 7 : 0), n = 0; i < X1 - 6; i += 13, n++) { const q = (n + k) % 3; if (!fit(i, j, i + 7, j + 8)) continue;   // 27B-FIX
      if (q === 0) { const c = bal[(n + k * 2) % bal.length]; clip(i + 1, j, 2, 1, c); clip(i, j + 1, 4, 3, c); clip(i + 1, j + 4, 2, 1, sh(c, -0.25)); dot(i + 1, j + 1, '#ffffff'); dot(i + 2, j + 5, str); dot(i + 1, j + 6, str); dot(i + 2, j + 7, str); }
      else if (q === 1) { dot(i + 2, j, ys); clip(i + 1, j + 1, 3, 1, ys); clip(i, j + 2, 5, 1, ys); clip(i + 1, j + 3, 3, 1, ys); dot(i + 1, j + 4, sh(ys, -0.2)); dot(i + 3, j + 4, sh(ys, -0.2)); dot(i + 2, j + 2, '#fff6c0'); }
      else { clip(i + 2, j + 1, 3, 1, cl); clip(i, j + 2, 7, 2, cl); clip(i + 1, j + 4, 5, 1, sh(cl, -0.12)); } }
    return; }
}
const wains = (c, hh) => { R(M.x, M.fy - hh, M.w, hh, c); R(M.x, M.fy - hh, M.w, 1, sh(c, 0.25)); if (!DRY) for (let i = M.x + 4; i < M.x + M.w; i += 7) R(i, M.fy - hh + 2, 1, hh - 3, sh(c, -0.2)); R(M.x, M.fy - 1, M.w, 1, sh(c, -0.35)); };
function win(x, y, w, h, cur, style) {
  R(x - 1, y - 1, w + 2, h + 2, '#5e4226'); R(x, y, w, h >> 1, SKY[0]); R(x, y + (h >> 1), w, h - (h >> 1), SKY[1]);
  if (!DRY) { if (NF > 0.6) { const r = rnd(x * 31 + y); for (let i = 0; i < 4; i++) P(x + 1 + r() * (w - 2), y + 1 + r() * (h - 3), '#e8ecff'); } else { R(x, y + h - 3, w, 3, mix('#7da27a', SKY[1], 0.45)); R(x + 2, y + h - 4, 3, 1, mix('#7da27a', SKY[1], 0.45)); R(x + w - 5, y + h - 5, 3, 2, mix('#5e8a6a', SKY[1], 0.4)); } }
  R(x + (w >> 1), y, 1, h, '#f2e8d2'); R(x, y + (h >> 1), w, 1, '#f2e8d2'); R(x - 2, y + h + 1, w + 4, 1, '#e8dcc0'); R(x - 2, y + h + 2, w + 4, 1, '#8a6a44');
  if (cur) { const d = sh(cur, -0.2); if (style === 'cafe') { R(x - 1, y + (h >> 1), w + 2, (h >> 1) + 1, cur); for (let i = x; i < x + w; i += 2) R(i, y + (h >> 1) + 1, 1, h >> 1, d); } else { R(x - 2, y - 2, w + 4, 2, cur); R(x - 2, y, 3, h + 1, cur); R(x + w - 1, y, 3, h + 1, cur); R(x - 1, y, 1, h + 1, d); R(x + w, y, 1, h + 1, d); R(x - 2, y - 2, w + 4, 1, sh(cur, 0.2)); } }
}
function lamp(x, k) {
  const y = M.y, on = M.lit; R(x, y, 1, 4, '#4a3a2a');
  if (k === 0) { R(x - 1, y + 4, 3, 1, '#6a5a4a'); R(x - 1, y + 5, 3, 2, on ? '#fff6c0' : '#d8d2b8'); }
  else if (k === 2) { R(x - 4, y + 4, 9, 1, '#c8a040'); R(x - 4, y + 5, 1, 2, '#c8a040'); R(x + 4, y + 5, 1, 2, '#c8a040'); R(x, y + 5, 1, 2, '#c8a040'); for (const d of [-4, 0, 4]) R(x + d - 1, y + 7, 3, 2, on ? '#fff6c0' : '#e8e0c8'); }
  else if (k === 3) { R(x - 5, y + 3, 11, 2, '#d8d8d0'); R(x - 4, y + 5, 9, 1, on ? '#f4fff4' : '#b8c0b8'); }      // Neonröhre
  else { const c = k === 4 ? '#3c8a5a' : '#e07a2c'; R(x - 2, y + 4, 5, 1, sh(c, -0.2)); R(x - 3, y + 5, 7, 2, c); R(x - 4, y + 7, 9, 1, sh(c, -0.15)); R(x - 1, y + 8, 3, 1, on ? '#fff6c0' : '#d8d2b8'); }
  lampAt(x, y + 8, k === 3 ? '#e8fff0' : '#ffd890', k === 3 ? 44 : 36, 1);
}
function clock(x, y) { R(x - 3, y - 2, 7, 5, '#4a3020'); R(x - 2, y - 3, 5, 7, '#4a3020'); R(x - 2, y - 2, 5, 5, '#f6f0dc'); if (DRY) return; an(() => clockH(x, y)); }
function clockH(x, y) { const D = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]], hd = D[Math.round((HOUR % 12) / 12 * 8) % 8], md = D[Math.round((HOUR % 1) * 8) % 8]; P(x + md[0], y + md[1], '#8a8a8a'); P(x + md[0] * 2, y + md[1] * 2, '#8a8a8a'); P(x + hd[0], y + hd[1], '#2a2020'); P(x, y, '#c8302c'); }
function poster(x, y, k) {
  k = ((k % 7) + 7) % 7; R(x - 1, y - 1, 11, 13, '#f4f0e4');
  if (k === 0) { R(x, y, 9, 11, '#2a1848'); R(x + 2, y + 2, 5, 4, '#ff8a3c'); R(x + 3, y + 1, 3, 1, '#ffc23c'); R(x + 2, y + 4, 5, 1, '#2a1848'); R(x, y + 7, 9, 4, '#48206a'); R(x, y + 7, 9, 1, '#ff4fa6'); R(x, y + 9, 9, 1, '#ff4fa6'); R(x + 2, y + 7, 1, 4, '#ff4fa6'); R(x + 6, y + 7, 1, 4, '#ff4fa6'); }
  else if (k === 1) { R(x, y, 9, 11, '#16141c'); R(x + 5, y + 1, 2, 3, '#f2ee40'); R(x + 3, y + 4, 3, 1, '#f2ee40'); R(x + 3, y + 5, 2, 3, '#f2ee40'); txt('NT', x + 1, y + 6, '#ff4fa6'); }
  else if (k === 2) { R(x, y, 9, 11, '#16204a'); P(x + 1, y + 2, '#fff'); P(x + 7, y + 4, '#fff'); P(x + 2, y + 7, '#fff'); R(x + 4, y + 2, 2, 5, '#f0f0f0'); P(x + 4, y + 1, '#c8302c'); R(x + 3, y + 5, 1, 2, '#c8302c'); R(x + 6, y + 5, 1, 2, '#c8302c'); R(x + 4, y + 7, 2, 2, '#ffb030'); P(x + 4, y + 9, '#ff6a20'); }
  else if (k === 3) { R(x, y, 9, 11, '#bfe4f4'); R(x + 1, y + 3, 7, 1, '#e0509a'); R(x + 1, y + 4, 7, 1, '#f0c82c'); R(x + 1, y + 5, 7, 1, '#5de870'); R(x + 1, y + 6, 7, 1, '#3a6ad8'); R(x + 3, y + 5, 3, 3, '#bfe4f4'); R(x, y + 8, 3, 2, '#fff'); R(x + 6, y + 8, 3, 2, '#fff'); }
  else if (k === 4) { R(x, y, 9, 11, '#f0c82c'); R(x + 1, y + 6, 7, 2, '#c8302c'); R(x + 3, y + 5, 3, 1, '#c8302c'); P(x + 4, y + 5, '#bfe4f4'); P(x + 2, y + 8, '#1e1c22'); P(x + 6, y + 8, '#1e1c22'); R(x, y + 9, 9, 2, '#8a8c92'); txt('GT', x + 1, y + 1, '#1e1c22'); }
  else if (k === 5) { R(x, y, 9, 11, '#1c3a34'); R(x + 2, y + 2, 5, 5, '#c4ccd4'); P(x + 3, y + 4, '#3fd8f0'); P(x + 5, y + 4, '#3fd8f0'); R(x + 3, y + 6, 3, 1, '#4a4c54'); P(x + 4, y + 1, '#ff4fa6'); R(x + 3, y + 8, 3, 2, '#8a8c92'); }
  else { R(x, y, 9, 11, '#e8dcc0'); R(x + 1, y + 1, 7, 6, '#7ab4dc'); R(x + 1, y + 5, 7, 2, '#2e8a44'); R(x + 3, y + 3, 3, 3, '#8a8c92'); P(x + 4, y + 2, '#fff'); R(x + 1, y + 8, 7, 1, '#7a4e2c'); R(x + 2, y + 9, 5, 1, '#7a4e2c'); }
}
function picture(x, y, w, h, k) { R(x - 1, y - 1, w + 2, h + 2, k & 4 ? '#c8a040' : '#5e4226'); const c = ['#9cc4d8', '#e8d0a0', '#c4d8b0', '#e0b8b8'][k & 3]; R(x, y, w, h, c); if (k & 1) { R(x + (w >> 1) - 1, y + 1, 3, 2, '#eab890'); R(x + (w >> 1) - 2, y + 3, 5, h - 3, '#7a4a6a'); } else { R(x, y + h - 2, w, 2, '#5e8a5a'); R(x + 1, y + h - 4, 3, 2, '#7a8a9a'); P(x + w - 2, y + 1, '#fff2b0'); } }
function plant(x, fy, k) {
  const pot = k === 2 ? '#e8e0d0' : '#b0603c'; R(x - 2, fy - 4, 5, 4, pot); R(x - 3, fy - 5, 7, 1, sh(pot, 0.15));
  if (k === 1) { R(x, fy - 13, 1, 8, '#7a5a34'); for (const [a, b, c, d] of [[-4, -17, 9, 1], [-3, -18, 7, 1], [-5, -15, 3, 1], [3, -15, 3, 1], [-2, -19, 1, 3], [2, -19, 1, 3], [-4, -14, 1, 2], [4, -14, 1, 2], [0, -20, 1, 3]]) R(x + a, fy + b, c, d, '#3c7a44'); R(x - 1, fy - 16, 3, 3, '#4c9a54'); }
  else if (k === 2) { R(x, fy - 9, 1, 4, '#3c7a44'); R(x - 2, fy - 8, 2, 1, '#3c7a44'); R(x + 1, fy - 7, 2, 1, '#3c7a44'); R(x - 1, fy - 11, 3, 2, '#e0509a'); P(x, fy - 10, '#f0c82c'); }
  else { for (const [a, b, c, d] of [[-3, -9, 2, 4], [2, -10, 2, 5], [-1, -11, 3, 6], [-4, -7, 1, 2], [4, -8, 1, 2]]) R(x + a, fy + b, c, d, '#3c8a4a'); P(x, fy - 12, '#5cb060'); P(x - 3, fy - 10, '#5cb060'); }
}
const rug = (x, fy, w, c) => { R(x, fy - 1, w, 1, c); R(x + 2, fy - 1, w - 4, 1, sh(c, 0.25)); P(x - 1, fy - 1, sh(c, -0.3)); P(x + w, fy - 1, sh(c, -0.3)); if (!DRY) for (let i = x + 4; i < x + w - 3; i += 5) P(i, fy - 1, sh(c, -0.25)); };
function cat(x, y, s) { const c = ['#e08a3c', '#8a8c92', '#2a2420', '#f0e4c6'][s & 3], d = sh(c, -0.3); R(x, y - 3, 7, 3, c); R(x + 5, y - 5, 3, 3, c); P(x + 5, y - 6, c); P(x + 7, y - 6, c); P(x + 6, y - 4, '#2a1c18'); an(() => R(x - 2 + (blink(1, s) % 4 === 0 ? 1 : 0), y - 1, 2, 1, d)); R(x + 1, y - 3, 2, 1, d); if (s & 4) R(x + 3, y - 2, 2, 2, '#fff'); }
function boombox(x, y) { R(x + 2, y - 7, 6, 1, '#4a4c54'); R(x, y - 6, 11, 6, '#3a3c44'); R(x + 1, y - 5, 3, 4, '#8a8c92'); R(x + 7, y - 5, 3, 4, '#8a8c92'); P(x + 2, y - 3, '#1e1c22'); P(x + 8, y - 3, '#1e1c22'); R(x + 4, y - 5, 3, 2, '#c8ccd0'); R(x + 4, y - 2, 3, 1, '#e0509a'); R(x + 10, y - 10, 1, 4, '#c4ccd4'); }
function screen(x, y, w, h, on, ph) {
  if (DRY) return; if (!on) { R(x, y, w, h, '#26302e'); P(x + 1, y + 1, '#4a5a56'); P(x + 2, y + 1, '#3a4a46'); return; }
  an(() => screen0(x, y, w, h, ph)); }
function screen0(x, y, w, h, ph) {
  const f = blink(0.55, ph || 0) % 4;
  if (f === 0) { R(x, y, w, h, '#7ab4dc'); R(x, y + h - (h >> 1) + 1, w, (h >> 1) - 1, '#3c8a4a'); R(x + w - 3, y + 1, 2, 2, '#fff2a0'); R(x + 1 + blink(2) % 3, y + (h >> 1), 2, 2, '#c8302c'); }
  else if (f === 1) { R(x, y, w, h, '#3a4a78'); R(x + (w >> 1) - 1, y + 1, 3, 2, '#eab890'); R(x + (w >> 1) - 2, y + 3, 5, h - 3, '#2a2a34'); P(x + (w >> 1), y + 3, '#f0f0f0'); R(x, y + h - 1, w, 1, '#c8302c'); }
  else if (f === 2) { const cs = ['#f0f0f0', '#f2ee40', '#3fd8f0', '#5de870', '#e0509a', '#c8302c', '#2c58b0']; for (let i = 0; i < w; i++) R(x + i, y, 1, h, cs[Math.floor(i * 7 / w)]); }
  else { R(x, y, w, h, '#e9a8b6'); R(x + 1, y + h - 3, w - 2, 2, '#7a4ab0'); R(x + 2 + blink(3) % 2, y + 1, 3, 3, '#f0c82c'); P(x + w - 2, y + 2, '#fff'); }
  if (blink(6) & 1) R(x, y + (blink(3) % h), w, 1, 'rgba(255,255,255,.18)');
}
function tvset(x, fy, t, on) {   // liefert die Mitte des Bildschirms (für das Flimmerlicht)
  if (t === 0) { box(x, fy - 7, 12, 7, '#a8825a'); R(x + 2, fy - 5, 8, 1, '#7a5a3a'); R(x + 2, fy - 3, 8, 1, '#7a5a3a'); box(x + 1, fy - 16, 10, 9, '#d8d2c2'); screen(x + 2, fy - 15, 6, 7, on, x); P(x + 9, fy - 14, '#4a4c54'); P(x + 9, fy - 12, '#4a4c54'); R(x + 3, fy - 20, 1, 4, '#8a8c92'); R(x + 8, fy - 21, 1, 5, '#8a8c92'); P(x + 2, fy - 21, '#8a8c92'); P(x + 9, fy - 22, '#8a8c92'); if (on) lampAt(x + 5, fy - 12, '#a8c8ff', 26); return; }
  const ww = t === 2 ? 20 : 16, wood = t === 2 ? '#6a3e22' : '#9a6a3a';
  box(x, fy - 8, ww, 8, wood); R(x + 2, fy - 6, ww - 4, 3, '#1e1c22'); R(x + 3, fy - 5, 5, 1, '#3a3c44'); if (!DRY) an(() => R(x + ww - 8, fy - 5, 5, 1, blink(1) & 1 ? '#5de870' : '#2a7a38')); R(x + 1, fy - 2, 2, 2, sh(wood, -0.4)); R(x + ww - 3, fy - 2, 2, 2, sh(wood, -0.4));
  const th = t === 2 ? 14 : 12; box(x + 1, fy - 8 - th, ww - 2, th, wood); screen(x + 2, fy - 7 - th, ww - 8, th - 2, on, x); R(x + ww - 5, fy - 7 - th, 3, th - 2, sh(wood, -0.25)); P(x + ww - 4, fy - 5 - th, '#e8dcc0'); P(x + ww - 4, fy - 3 - th, '#e8dcc0'); R(x + ww - 5, fy - 12, 3, 2, '#3a2a1a');
  if (t === 2) { R(x + 7, fy - 9 - th - 3, 6, 3, '#c8a040'); P(x + 9, fy - 9 - th - 4, '#c8a040'); }
  if (on) lampAt(x + ww / 2 - 2, fy - 8 - th / 2, '#a8c8ff', 30);
}
function sofa(x, fy, n, c, roles, o) { const w = n * 8 + 4, d = sh(c, -0.25), l = sh(c, 0.18); R(x + 1, fy - 15, w - 2, 1, d); R(x, fy - 14, w, 9, c); R(x + 1, fy - 13, w - 2, 1, l); if (!DRY) for (let i = 1; i < n; i++) R(x + 2 + i * 8, fy - 13, 1, 7, d); R(x - 1, fy - 10, 3, 9, c); R(x + w - 2, fy - 10, 3, 9, c); R(x - 1, fy - 11, 3, 1, l); R(x + w - 2, fy - 11, 3, 1, l); R(x + 2, fy - 6, w - 4, 3, l); R(x + 2, fy - 3, w - 4, 2, d); R(x, fy - 1, 2, 1, '#3a2a1a'); R(x + w - 2, fy - 1, 2, 1, '#3a2a1a'); if (o && o.patch) { R(x + 5, fy - 12, 3, 3, '#b8a070'); } if (o && o.cush) { R(x + 3, fy - 10, 4, 4, o.cush); R(x + w - 7, fy - 10, 4, 4, sh(o.cush, 0.2)); }
  for (let i = 0; i < n; i++) slot(roles, 'sitF', x + 6 + i * 8, o && o.so); }
function armchair(x, fy, c, roles, o) { const d = sh(c, -0.25), l = sh(c, 0.18); R(x + 1, fy - 16, 10, 11, c); R(x + 2, fy - 17, 8, 1, d); R(x + 2, fy - 15, 8, 1, l); R(x, fy - 10, 3, 9, c); R(x + 9, fy - 10, 3, 9, c); R(x + 2, fy - 6, 8, 3, l); R(x + 2, fy - 3, 8, 2, d); R(x + 1, fy - 1, 2, 1, '#3a2a1a'); R(x + 9, fy - 1, 2, 1, '#3a2a1a'); slot(roles, 'sitF', x + 6, o); }
function chair(x, fy, dir, c) { c = c || '#8a5a34'; const bx = dir > 0 ? x - 3 : x + 3; R(bx, fy - 13, 1, 13, c); R(bx + (dir > 0 ? 0 : -1), fy - 13, 2, 1, sh(c, 0.2)); R(x - 3, fy - 4, 7, 1, sh(c, 0.15)); R(dir > 0 ? x + 3 : x - 3, fy - 3, 1, 3, c); R(bx + dir, fy - 9, 1, 1, c); R(bx + dir, fy - 11, 1, 1, c); }
function table(x, fy, w, c, hgt) { hgt = hgt || 9; M.front.push(() => { R(x, fy - hgt, w, 2, c); R(x, fy - hgt, w, 1, sh(c, 0.22)); R(x + 1, fy - hgt + 2, w - 2, 1, sh(c, -0.25)); R(x + 2, fy - hgt + 2, 1, hgt - 2, sh(c, -0.2)); R(x + w - 3, fy - hgt + 2, 1, hgt - 2, sh(c, -0.2)); }); }
function shelf(x, fy, w, h, kind, c) {
  c = c || '#8a5a34'; box(x, fy - h, w, h, sh(c, -0.25), sh(c, -0.5)); if (DRY) return; const r = rnd(x * 13 + w + h * 7 + M.seed), rows = Math.max(1, Math.round((h - 2) / 7)), rh = (h - 2) / rows;
  const PAL = { books: ['#c8302c', '#2c58b0', '#2e8a44', '#d8a430', '#7a4ab0', '#e8dcc0', '#7a4e2c'], tapes: ['#1e1c22', '#3a3c44', '#c8302c', '#2c58b0', '#f0c82c', '#e0509a', '#3fd8f0'], jars: ['#e07a2c', '#c8302c', '#f0e4c6', '#8fd0b0', '#d8a430'], goods: ['#c8302c', '#f0c82c', '#2c58b0', '#2e8a44', '#e07a2c', '#f2efe6', '#7ab4dc'], toys: ['#c8302c', '#f0c82c', '#3a6ad8', '#5de870', '#e0509a'], bread: ['#c88a3c', '#d8a050', '#a86a2c', '#e0b870'], tools: ['#8a8c92', '#c8302c', '#4a4c54', '#d8a430'], boxes: ['#b08a54', '#c49a64', '#9a7444'], bottles: ['#2e8a44', '#7a4e2c', '#c8d8e0', '#d8a430', '#7c1c30'], files: ['#6a7438', '#8a8c92', '#22305a', '#7a4e2c', '#e8dcc0'], paint: ['#c8302c', '#2c58b0', '#f0c82c', '#f2efe6', '#2e8a44'], cans: ['#c4ccd4', '#c8302c', '#2e8a44', '#f0c82c'], ice: ['#f6d2e0', '#f0e4c6', '#8a5a3a', '#bfe4c8'] }[kind] || ['#b08a54'];
  for (let k = 0; k < rows; k++) { const by = Math.round(fy - h + 1 + (k + 1) * rh); R(x + 1, by - 1, w - 2, 1, c); let i = x + 1;
    while (i < x + w - 2) { const col = PAL[(r() * PAL.length) | 0];
      if (kind === 'books' || kind === 'files' || kind === 'tapes') { const bh = Math.min(rh - 2, kind === 'tapes' ? 4 : 3 + ((r() * 3) | 0)); if (r() < 0.12) { i += 2; continue; } R(i, by - 1 - bh, 1, bh, col); if (kind === 'tapes') P(i, by - 3, '#f2efe6'); i += 1 + (r() < 0.15 ? 1 : 0); }
      else if (kind === 'bread') { const bw = 3 + ((r() * 2) | 0); R(i, by - 3, bw, 2, col); R(i + 1, by - 4, bw - 2, 1, col); P(i + 1, by - 3, sh(col, 0.3)); i += bw + 1; }
      else if (kind === 'bottles') { R(i, by - 4, 2, 3, col); P(i, by - 5, col); P(i, by - 3, '#f2efe6'); i += 3; }
      else if (kind === 'boxes') { const bw = 4 + ((r() * 3) | 0), bh = Math.min(rh - 2, 3 + ((r() * 2) | 0)); R(i, by - 1 - bh, bw, bh, col); R(i + (bw >> 1), by - 1 - bh, 1, bh, sh(col, -0.2)); i += bw + 1; }
      else if (kind === 'toys') { const q = (r() * 3) | 0; if (q === 0) { R(i, by - 4, 3, 3, col); P(i + 1, by - 5, col); } else if (q === 1) { R(i, by - 3, 3, 2, col); P(i, by - 1, '#1e1c22'); } else { R(i, by - 3, 2, 2, col); R(i + 1, by - 5, 2, 2, PAL[(r() * 5) | 0]); } i += 5; }
      else { const bw = 2 + ((r() * 2) | 0), bh = Math.min(rh - 2, 2 + ((r() * 3) | 0)); R(i, by - 1 - bh, bw, bh, col); if (bh > 2) R(i, by - bh + 0, bw, 1, sh(col, 0.35)); i += bw + 1; } } }
}
function bed(x, fy, w, t, col, n, o) {
  const wood = t === 0 ? '#7a7e86' : t === 2 ? '#6a3e22' : '#9a6a3a', kid = o && o.kid, y0 = (o && o.y) || fy;
  R(x, y0 - (t === 2 ? 17 : 15), 2, (t === 2 ? 17 : 15), wood); if (t === 2) R(x, y0 - 18, 2, 1, '#c8a040'); if (t === 0) { R(x, y0 - 15, 1, 15, wood); P(x, y0 - 16, '#c4ccd4'); }
  R(x + w - 2, y0 - 10, 2, 10, wood); R(x + 2, y0 - 5, w - 4, 2, sh(wood, -0.15)); R(x + 2, y0 - 8, w - 4, 3, '#f2ede0'); R(x + 2, y0 - 6, w - 4, 1, '#d8d2c2');
  for (let i = 0; i < n; i++) { R(x + 3 + i * 7, y0 - 10, 7, 2, '#fffdf4'); R(x + 3 + i * 7, y0 - 9, 7, 1, '#e4dece'); slot(kid ? 'sleepK|sleep' : (o && o.roles) || 'sleep', 'lie', x + 7 + i * 7, { y: y0 - 8, bedN: M.slots.length, st: 'sleep' }); }
  const first = M.slots.length - n, room = M;
  M.front.push(() => { let last = -1; for (let i = 0; i < n; i++) if (room.used && room.used[first + i]) last = i; const c2 = sh(col, 0.22);
    if (last >= 0) { const bx = x + 12 + last * 7; R(bx, y0 - 12, w - 2 - (bx - x), 6, col); R(bx, y0 - 12, w - 2 - (bx - x), 1, c2); R(bx, y0 - 12, 2, 6, '#fffdf4'); R(bx + 2, y0 - 7, w - 4 - (bx - x), 1, sh(col, -0.2)); if (!DRY) for (let i = bx + 5; i < x + w - 3; i += 5) P(i, y0 - 10, c2); R(x + w - 5, y0 - 13, 3, 1, col); an(() => { if (blink(0.55, x + last * 3) & 1) R(bx + 3, y0 - 13, w - 7 - (bx - x), 1, col); });   // INNEN: Decke hebt sich beim Atmen
      if (!DRY && NF > 0.2) an(() => { const f = blink(1.2) % 3; const zx = bx - 4 + f * 2, zy = y0 - 19 - f * 3, zc = 'rgba(255,255,255,' + (0.9 - f * 0.25) + ')'; R(zx, zy, 3, 1, zc); P(zx + 1, zy + 1, zc); R(zx, zy + 2, 3, 1, zc); }); }
    else { R(x + 11, y0 - 9, w - 13, 3, col); R(x + 11, y0 - 9, w - 13, 1, c2); if (!DRY) for (let i = x + 14; i < x + w - 3; i += 4) P(i, y0 - 8, c2); } });
}
function wardrobe(x, fy, w, h, c) { box(x, fy - h, w, h, c); R(x + (w >> 1), fy - h + 1, 1, h - 3, sh(c, -0.35)); P(x + (w >> 1) - 1, fy - (h >> 1), '#e8d090'); P(x + (w >> 1) + 1, fy - (h >> 1), '#e8d090'); R(x + 1, fy - h + 1, w - 2, 1, sh(c, 0.2)); R(x + 1, fy - 2, w - 2, 1, sh(c, -0.3)); R(x + 2, fy - h + 3, (w >> 1) - 3, h - 8, sh(c, 0.08)); R(x + (w >> 1) + 2, fy - h + 3, (w >> 1) - 3, h - 8, sh(c, 0.08)); }
function nightstand(x, fy, t, lampOn) { const c = t === 2 ? '#6a3e22' : '#9a6a3a'; box(x, fy - 7, 7, 7, c); P(x + 3, fy - 4, '#e8d090'); R(x + 1, fy - 9, 4, 2, '#1e1c22'); if (!DRY) { P(x + 2, fy - 8, '#ff5040'); an(() => { if (blink(1) & 1) P(x + 3, fy - 8, '#ff5040'); }); P(x + 4, fy - 8, '#ff5040'); } if (t > 0) { R(x + 5, fy - 10, 1, 3, '#c8a040'); R(x + 4, fy - 13, 3, 3, lampOn ? '#fff2b0' : '#e8c890'); if (lampOn) lampAt(x + 5, fy - 11, '#ffd890', 20); } }
function computer(x, y, on) { box(x, y - 8, 9, 7, '#d8d0b8'); R(x + 1, y - 7, 6, 5, on ? '#143a24' : '#26302e'); if (on && !DRY) { R(x + 2, y - 6, 3, 1, '#5de870'); R(x + 2, y - 4, 4, 1, '#5de870'); an(() => { if (blink(2) & 1) P(x + 5, y - 6, '#5de870'); }); } P(x + 7, y - 3, '#c8302c'); R(x + 2, y - 1, 5, 1, '#b8b098'); R(x + 10, y - 2, 7, 2, '#c8c0a8'); if (!DRY) for (let i = 0; i < 3; i++) P(x + 11 + i * 2, y - 2, '#8a8474'); }
function desk(x, fy, w, c, roles, dir, o) { const cx = dir > 0 ? x - 4 : x + w + 4; chair(cx, fy, dir, '#6a4a2a'); slot(roles, 'sitS', cx, Object.assign({ dir }, o)); table(x, fy, w, c, 10); M.front.push(() => { R(dir > 0 ? x + w - 6 : x + 1, fy - 7, 5, 6, sh(c, -0.12)); P(dir > 0 ? x + w - 4 : x + 3, fy - 5, '#e8d090'); P(dir > 0 ? x + w - 4 : x + 3, fy - 3, '#e8d090'); }); }
function crate(x, fy, w, h, c) { c = c || '#b08a54'; box(x, fy - h, w, h, c); R(x + 1, fy - h + 2, w - 2, 1, sh(c, -0.2)); R(x + 1, fy - 3, w - 2, 1, sh(c, -0.2)); R(x + (w >> 1), fy - h + 1, 1, h - 2, sh(c, -0.25)); }
function toys(x, fy, s) { const r = rnd(s); R(x, fy - 3, 3, 3, '#c8302c'); R(x + 3, fy - 3, 3, 3, '#f0c82c'); R(x + 1, fy - 6, 3, 3, '#3a6ad8'); P(x + 2, fy - 5, '#fff'); const bx = x + 9 + ((r() * 4) | 0); R(bx, fy - 3, 6, 2, '#2e8a44'); R(bx + 1, fy - 4, 3, 1, '#bfe4f4'); P(bx + 1, fy - 1, '#1e1c22'); P(bx + 4, fy - 1, '#1e1c22'); }
function teddy(x, fy) { R(x, fy - 5, 5, 5, '#b07a44'); R(x + 1, fy - 8, 3, 3, '#b07a44'); P(x, fy - 9, '#b07a44'); P(x + 4, fy - 9, '#b07a44'); P(x + 1, fy - 7, '#1e1c22'); P(x + 3, fy - 7, '#1e1c22'); R(x + 1, fy - 3, 3, 2, '#e0b888'); P(x - 1, fy - 4, '#b07a44'); P(x + 5, fy - 4, '#b07a44'); }
function stereo(x, fy, t) { const c = t === 2 ? '#2a2a30' : '#8a6a44'; box(x, fy - 18, 12, 18, c); R(x + 1, fy - 17, 10, 3, '#1e1c22'); R(x + 3, fy - 16, 6, 1, '#4a4c54'); an(() => P(x + 5 + (blink(2) % 2), fy - 16, '#c4ccd4')); R(x + 1, fy - 13, 10, 3, '#3a3c44'); R(x + 2, fy - 12, 3, 1, '#c8ccd0'); if (!DRY) an(() => { for (let i = 0; i < 4; i++) P(x + 6 + i, fy - 12, (blink(4, i) + i) % 3 ? '#5de870' : '#f2ee40'); }); R(x + 1, fy - 9, 10, 2, '#4a4c54'); R(x + 1, fy - 6, 10, 5, '#3a2a1a'); if (!DRY) for (let i = 0; i < 9; i++) P(x + 2 + i, fy - 5 + (i % 2), ['#c8302c', '#f0c82c', '#2c58b0', '#f2efe6'][i % 4]); R(x - 6, fy - 12, 5, 12, c); R(x - 5, fy - 10, 3, 3, '#1e1c22'); R(x - 5, fy - 6, 3, 4, '#1e1c22'); }

// ---------- Wohnräume ---------- // INNEN
// Jede Wohnung ist eigen: Tapete und Boden fest je Haushalt (Seed), Möbel und Deko aus dem Besitz des Haushalts (js/dinge-katalog.js, DINGE),
// Wohlstand bestimmt die Grundausstattung (arm karg … reich gemütlich), freie Wand- und Bodenflächen füllen sich mit dem, was die Leute haben.
const WP = {   // Tapeten [Grund, Muster, Musterfarbe]
  arm: [['#c8c0a8', 'raufaser', '#b4ac94'], ['#bcb6a2', 'stain', '#a8a28e'], ['#c4b898', 'raufaser', '#b0a47e'], ['#b0b8a8', 'stain', '#9ca494'], ['#d0c4a4', 'stripe', '#c6ba9a']],
  mid: [['#e0b070', 'orange', '#c88a40'], ['#d8c890', 'diamond', '#bca858'], ['#b8c49c', 'stripe', '#a6b28a'], ['#e8c8b8', 'dots', '#cfa898'], ['#c8d4dc', 'stripe', '#b4c2cc'], ['#dcc08c', 'flower', '#c09a5a'], ['#e8d8b0', 'geo', '#c8a060'], ['#cfd8b8', 'flower', '#a8b888']],
  rich: [['#b9c7a6', 'stripe', '#a8b896'], ['#c8b4a0', 'damask', '#b09a84'], ['#c8b8d4', 'damask', '#b2a2c0'], ['#e8dcc0', 'damask', '#d2c2a0'], ['#a8b8c8', 'stripe', '#98a8ba'], ['#d8c4a0', 'wood', '#c0a880']],
  kid: [['#a8d4e8', 'dots', '#e8f6ff'], ['#f4d0dc', 'stars', '#fff4f8'], ['#c8e4b8', 'stars', '#f4fff0'], ['#f0e0a0', 'geo', '#e0c070'], ['#c8c0e8', 'dots', '#f0ecff']],
  kitchen: [['#efe6d2', 'tile', '#dcd0b6'], ['#f0dea0', 'tile', '#e2c878'], ['#d8e8d8', 'tile', '#c0d6c0'], ['#f2e2c8', 'check', '#e2cca6'], ['#e8d8c8', 'tile', '#d8bca6']],
  kitchen0: [['#d6cfb4', 'raufaser', '#c4bc9e'], ['#d0ccb8', 'stain', '#bcb8a2']],
  senior: [['#d0c4a8', 'flower', '#b8a888'], ['#d8c8b0', 'flower', '#c2aa92'], ['#c8d0b8', 'damask', '#b4bca2']],
  student: [['#b8b4a4', 'raufaser', '#a8a494'], ['#c8c0a0', 'plain', '#b4ac8c'], ['#a8b8c8', 'geo', '#8a9cb0'], ['#d0c8b8', 'raufaser', '#bab2a2']] };
const FL = { arm: [['#8a8474', 'lino'], ['#9a8a6a', 'dielen'], ['#7a7466', 'teppich']], mid: [['#c49a5c', 'dielen'], ['#b07a4a', 'parkett'], ['#8a5a3a', 'teppich'], ['#a86a3a', 'teppich'], ['#6a7438', 'teppich']],
  rich: [['#9a5a2c', 'parkett'], ['#b0703c', 'parkett'], ['#5a2a2a', 'teppich'], ['#7a4a2a', 'dielen']], kitchen: [['#d8c8a0', 'lino'], ['#c8c0b0', 'fliese'], ['#b8a888', 'lino']] };
const ACC = ['#c8642a', '#2e6a8a', '#b84a6a', '#6a7438', '#b8862c', '#7a4ab0', '#3c8a6a', '#8a3a2a'];
function styleOf(hs, kind, tier, v) {
  const r = rnd((hs * 31 + kind.length * 977 + kind.charCodeAt(0) * 13) | 0), r2 = rnd((hs * 17 + 5) | 0);
  const grp = kind === 'kitchen' ? (tier === 0 ? 'kitchen0' : 'kitchen') : kind === 'kidroom' ? 'kid' : v === 2 ? 'senior' : v === 1 ? 'student' : tier === 0 ? 'arm' : tier === 2 ? 'rich' : 'mid', w = WP[grp][(r() * WP[grp].length) | 0];
  const fg = kind === 'kitchen' ? 'kitchen' : tier === 0 ? 'arm' : tier === 2 ? 'rich' : 'mid', f = kind === 'kitchen' || kind === 'kidroom' ? FL[fg][(r() * FL[fg].length) | 0] : FL[fg][(r2() * FL[fg].length) | 0];
  return { w, f, acc: ACC[(r2() * ACC.length) | 0], acc2: ACC[(r2() * ACC.length) | 0] };
}
function floorS(f) {   // Boden-Band mit Muster (Dielen, Parkett, Teppichboden, Linoleum, Fliesen)
  const c = f[0], k = f[1], x = M.x, w = M.w, y = M.fy; R(x, y, w, 1, c); R(x, y + 1, w, 1, sh(c, -0.25)); if (DRY) return;
  if (k === 'dielen') for (let i = x + 4; i < x + w; i += 9) { P(i, y, sh(c, -0.22)); P(i + 4, y + 1, sh(c, -0.4)); }
  else if (k === 'parkett') for (let i = x; i < x + w; i += 3) R(i, y, 2, 1, ((i - x) / 3) & 1 ? sh(c, 0.1) : sh(c, -0.1));
  else if (k === 'teppich') { for (let i = x + 1; i < x + w; i += 4) P(i, y, sh(c, 0.12)); for (let i = x + 3; i < x + w; i += 5) P(i, y, sh(c, -0.12)); }
  else if (k === 'lino') for (let i = x; i < x + w; i += 2) P(i, y, ((i - x) >> 1) & 1 ? sh(c, 0.12) : sh(c, -0.08));
  else if (k === 'fliese') for (let i = x; i < x + w; i += 3) { const a = ((i - x) / 3) & 1; R(i, y, 3, 1, a ? sh(c, 0.14) : sh(c, -0.06)); R(i, y + 1, 3, 1, a ? sh(c, -0.3) : sh(c, -0.18)); P(i, y, sh(c, -0.22)); }   // 27B-DINGE
  else if (k === 'lino2') for (let i = x; i < x + w; i += 4) { R(i, y, 2, 1, sh(c, 0.1)); P(i + 2, y, sh(c, -0.12)); P(i + 3, y, '#c8b878'); }   // 27B-DINGE: Linoleum mit 80er-Muster
  else for (let i = x + 4; i < x + w; i += 5) P(i, y, sh(c, -0.25));
}
// Hindernisse/Flächen im Raum (für das Platzieren der Dinge)
const ob = (x0, x1, y0, y1) => { if (M.ob) M.ob.push([x0, x1, y0, y1]); };
const surf = (x0, x1, y, front) => { if (M.surf) M.surf.push({ x0, x1, y, front: !!front, u: x0 }); };
const hitO = (x0, x1, y0, y1) => { for (const o of M.ob) if (x0 < o[1] && x1 > o[0] && y0 < o[3] && y1 > o[2]) return true; return false; };
function fitX(w, y0, y1, xa, xb) { for (let x = xa; x + w <= xb; x++) if (!hitO(x - 1, x + w + 1, y0, y1)) return x; return null; }
function notes(x, y) { const f = (T * 0.9) % 1; for (let i = 0; i < 2; i++) { const k = (f + i * 0.5) % 1, nx = Math.round(x + Math.sin(k * 6 + i) * 2 + i * 3), ny = Math.round(y - k * 8); if (k > 0.85) continue; const c = 'rgba(255,250,220,' + (0.95 - k).toFixed(2) + ')'; R(nx, ny, 1, 3, c); R(nx - 1, ny + 2, 1, 1, c); P(nx + 1, ny, c); } }
function sparkle(x, y) { const f = blink(3, x) % 6; if (f > 3) return; const c = f === 1 ? '#ffffff' : '#fff2a0', k = f === 1 ? 2 : 1; R(x - k, y, k * 2 + 1, 1, c); R(x, y - k, 1, k * 2 + 1, c); if (f === 1) { P(x - 1, y - 1, 'rgba(255,255,255,.6)'); P(x + 1, y + 1, 'rgba(255,255,255,.6)'); } }
// Zeichen-Helfer für den Katalog (js/dinge-katalog.js)
const A = { R: (x, y, w, h, c) => R(x, y, w, h, c), P: (x, y, c) => R(x, y, 1, 1, c), sh, mix, box: (x, y, w, h, c, o) => box(x, y, w, h, c, o), an, blink: (n, p) => blink(n, p), T: () => T, rnd, lampAt: (x, y, c, r, p, k) => lampAt(x, y, c, r, p, k), slot: (r, p, x, o) => slot(r, p, x, o),
  N: r => N(r), front: fn => M.front.push(fn), screen: (x, y, w, h, on, ph) => screen(x, y, w, h, on, ph), poster: (x, y, k) => poster(x, y, k), shelf: (x, fy, w, h, k, c) => shelf(x, fy, w, h, k, c), stereo: (x, fy, t) => stereo(x, fy, t), boombox: (x, y) => boombox(x, y), teddy: (x, fy) => teddy(x, fy), toysAt: (x, fy, s) => toys(x, fy, s),
  toolwall: (x, y, w, h) => toolwall(x, y, w, h), desk: (x, fy, w, c, r, d, o) => desk(x, fy, w, c, r, d, o), notes: (x, y) => notes(x, y), room: null, seed: 0, tier: 1 };
function putAt(it, x, y, extra) {   // ein Ding zeichnen (Position x/y je nach Platz-Art) und merken
  M.taken.add(it.k.id); A.room = M; A.seed = (M.hs * 7 + it.k.n * 131) >>> 0; A.tier = M.tier; let res = null;
  try { res = it.k.draw(A, x, y, extra); } catch (e) { /* ein kaputtes Ding stört den Raum nicht */ }
  const k = it.k, top = k.platz === 'boden' || k.platz === 'tv' ? y - k.h : k.platz === 'tisch' ? y - k.h : y;
  if (k.grp === 'musik' && k.platz === 'boden' && k.id !== 'keyboard') slot('music', 'back', x + (k.w >> 1), { st: 'music' });
  if (window.DINGE && DINGE.isNew(it.e)) { const sx = x + k.w - 1, sy = top + 1; an(() => sparkle(sx, sy)); }
  return res;
}
function takeG(grp, platz) { if (!M.items) return null; for (const it of M.items) if (it.k.grp === grp && !M.taken.has(it.k.id) && (!platz || it.k.platz === platz)) { M.taken.add(it.k.id); return it; } return null; }
function rugAt(x, w, defC) { const it = takeG('teppich'); if (it) { putAt(it, x, M.fy, w); return; } if (defC) rug(x, M.fy, w, defC); }
function fill() {   // freie Plätze mit dem Rest füllen: Boden, Decke, Wand, Tische
  if (!M.items) return; const { x, y, w, fy } = M, x0 = x + 2, x1 = x + w - 2;
  for (const it of M.items) { const k = it.k; if (M.taken.has(k.id)) continue; let px = null, py = 0;
    if (k.platz === 'boden') { px = fitX(k.w, fy - k.h, fy, x0, x1); py = fy; if (px != null) ob(px, px + k.w, fy - k.h, fy); }
    else if (k.platz === 'decke') { if (k.h > M.h - 18) continue; px = fitX(k.w, y, y + k.h, x0 + 2, x1 - 2); py = y; if (px != null) ob(px, px + k.w, y, y + k.h); }
    else if (k.platz === 'wand') { const yy = y + 3 + (k.h <= 11 ? 2 : 0); if (yy + k.h > fy - 4) continue; px = fitX(k.w, yy, yy + k.h, x0 + 1, x1 - 1); py = yy; if (px != null) ob(px, px + k.w, yy, yy + k.h); }
    else if (k.platz === 'tisch') { for (const s of M.surf) if (s.x1 - s.u >= k.w && !hitO(s.u, s.u + k.w, s.y - k.h, s.y - 1)) { px = s.u; py = s.y; s.u += k.w + 1; ob(px, px + k.w, py - k.h, py); if (s.front) { const a = px, b = py; M.taken.add(k.id); M.front.push(() => putAt(it, a, b)); px = null; } break; } }
    if (px != null) putAt(it, px, py); }
}
function wallDeco(w, h, fn) { const y0 = M.y + 5, px = fitX(w, y0, y0 + h, M.x + 3, M.x + M.w - 3); if (px == null) return false; ob(px, px + w, y0, y0 + h); fn(px, y0); return true; }
function lampR(x, k) { ob(x - 5, x + 6, M.y, M.y + 10); lamp(x, k); }
function winR(x, y, w, h, cur, style) { ob(x - 3, x + w + 3, y - 3, y + h + 3); if (M.wins) M.wins.push([x, y, w, h]); win(x, y, w, h, cur, style); }
function pet(x, fy, onBed) {   // Haustier des Haushalts: Katze (rollt sich nachts ein) oder Hund im Korb
  const p = M.pet; if (!p) return; const s = M.hs >> 3;
  if (p === 'dog') { const c = ['#b8844a', '#f2efe6', '#3a2a20', '#d8b070'][s & 3], d = sh(c, -0.25); R(x - 1, fy - 3, 14, 3, '#a8744a'); R(x - 1, fy - 4, 14, 1, '#c8945a'); R(x, fy - 2, 12, 1, '#c8302c');
    R(x + 1, fy - 6, 8, 3, c); R(x + 8, fy - 7, 4, 4, c); P(x + 11, fy - 5, '#1e1c22'); R(x + 8, fy - 8, 2, 2, d); const zz = NF > 0.6; if (!zz) P(x + 10, fy - 6, '#1e1c22'); else R(x + 9, fy - 6, 2, 1, sh(c, -0.4));
    an(() => { const wg = blink(zz ? 0.4 : 3, s) & 1; R(x - 1, fy - 6 - wg, 2, 1, c); P(x - 2, fy - 7 + wg * 0, d); }); return; }
  const c = ['#e08a3c', '#8a8c92', '#2a2420', '#f0e4c6'][s & 3], d = sh(c, -0.3);
  if (onBed || NF > 0.6) { R(x, fy - 3, 7, 3, c); R(x + 1, fy - 4, 5, 1, c); R(x + 5, fy - 5, 3, 3, c); P(x + 5, fy - 6, c); P(x + 7, fy - 6, c); R(x + 6, fy - 4, 2, 1, sh(c, -0.4)); R(x - 1, fy - 1, 4, 1, d); if (s & 4) R(x + 2, fy - 2, 2, 1, '#fff');
    an(() => { const b = blink(0.5, s) & 1; R(x + 1, fy - 4 - b, 4, 1, b ? c : 'rgba(0,0,0,0)'); }); }
  else cat(x, fy, s);
}
const STYLE_OF = () => M.sty || styleOf(M.seed, M.kind, M.tier, M.v);
const ROOMS = {
  kitchen() {
    const { x, y, w, fy, tier: t } = M, S = STYLE_OF(), cab = [S.acc === '#c8642a' ? '#c89a6a' : '#b8ab8c', ['#d98a3c', '#c8a050', '#7a9a6a', '#e8dcc0'][M.hs & 3], ['#7a4a2a', '#e8e0d0', '#5a3a22'][M.hs % 3]][t], topC = ['#8a8474', '#f2e8d0', '#d8d2c8'][t];
    wallp(S.w[0], S.w[1], S.w[2], S.w[3]); floorS(S.f);
    const cook = N('cook') > 0, eat = N('eat') > 0, r = rnd(M.seed);
    // Kühlschrank (arm: alter, runder; reich: Kühl-Gefrier-Kombi)
    const fc = t === 0 ? '#a8c8b8' : t === 1 ? '#f2efe6' : '#e8dcc0', fh = t === 2 ? 26 : 23; box(x + 2, fy - fh, 10, fh, fc, sh(fc, -0.4)); R(x + 3, fy - fh + 1, 8, 1, sh(fc, 0.15)); R(x + 3, fy - (t === 2 ? 15 : 16), 8, 1, sh(fc, -0.3)); R(x + 10, fy - fh + 2, 1, 4, '#8a8c92'); R(x + 10, fy - 13, 1, 5, '#8a8c92');
    if (t === 0) { R(x + 2, fy - fh, 1, 1, '#000'); R(x + 11, fy - fh, 1, 1, '#000'); P(x + 4, fy - 3, '#8a6a4a'); P(x + 5, fy - 2, '#8a6a4a'); } else { P(x + 5, fy - 12, '#c8302c'); R(x + 6, fy - 9, 3, 3, '#fff8d0'); P(x + 7, fy - 8, '#e0509a'); R(x + 4, fy - 20, 2, 2, '#f0c82c'); }
    ob(x + 2, x + 12, fy - fh, fy); surf(x + 2, x + 12, fy - fh);
    // Unterschrank mit Herd und Spüle, Fliesenspiegel
    const cx = x + 14, cw = Math.min(30, w - 44); if (t > 0 && !DRY) { R(cx, fy - 20, cw, 9, S.w[2]); for (let i = cx + 2; i < cx + cw; i += 4) R(i, fy - 20, 1, 9, sh(S.w[2], -0.12)); R(cx, fy - 16, cw, 1, sh(S.w[2], -0.12)); }
    box(cx, fy - 10, cw, 10, cab); R(cx, fy - 11, cw, 2, topC); R(cx, fy - 11, cw, 1, sh(topC, 0.2)); R(cx + 11, fy - 9, 1, 9, sh(cab, -0.3)); if (!DRY) for (let i = cx + 14; i < cx + cw - 3; i += 7) { R(i, fy - 7, 5, 5, sh(cab, 0.1)); P(i + 2, fy - 6, '#e8d090'); }
    box(cx + 1, fy - 9, 10, 9, t === 0 ? '#d8d2c2' : '#f2efe6'); R(cx + 3, fy - 6, 6, 4, '#2a2420'); R(cx + 3, fy - 6, 6, 1, '#4a4440'); if (cook) an(() => R(cx + 4, fy - 5, 4, 2, blink(4) & 1 ? '#ff9a3c' : '#ffb85a')); P(cx + 3, fy - 8, '#c8302c'); P(cx + 5, fy - 8, '#1e1c22'); P(cx + 7, fy - 8, '#1e1c22');
    // Topf auf dem Herd: Deckel hüpft und dampft beim Kochen
    R(cx + 2, fy - 14, 6, 3, t === 2 ? '#c8302c' : '#8a8c92'); R(cx + 1, fy - 14, 8, 1, t === 2 ? '#e0504c' : '#c4ccd4'); P(cx + 9, fy - 13, '#1e1c22');
    if (cook) an(() => { const f = blink(3) % 3; P(cx + 4, fy - 15 - (blink(2) & 1), '#5a5c64'); P(cx + 3 + f, fy - 16 - f, 'rgba(255,255,255,.8)'); P(cx + 6 - f, fy - 17 - (f ^ 1), 'rgba(255,255,255,.6)'); P(cx + 4, fy - 19 - f, 'rgba(255,255,255,.35)'); });
    if (cw >= 22) { R(cx + 15, fy - 12, 6, 1, '#c4ccd4'); R(cx + 19, fy - 15, 1, 3, '#c4ccd4'); R(cx + 17, fy - 15, 3, 1, '#c4ccd4'); }
    ob(cx, cx + cw, fy - 20, fy); if (cw >= 26) surf(cx + 22, cx + cw - 1, fy - 11);
    // Hängeschränke
    box(cx, y + 6, cw, 9, cab); if (!DRY) for (let i = cx + 1; i < cx + cw - 3; i += 7) { R(i, y + 7, 6, 7, sh(cab, 0.12)); P(i + 4, y + 12, '#e8d090'); } R(cx + 12, y + 17, 9, 1, '#8a8c92'); if (!DRY) for (let i = 0; i < 3; i++) R(cx + 13 + i * 3, y + 18, 1, 3, ['#c4ccd4', '#7a4e2c', '#c8302c'][i]); ob(cx - 1, cx + cw + 1, y + 5, y + 21);
    slot('cook', 'back', cx + 6, { st: 'cook' });
    // Essplatz mit Fenster
    const tw = 16, tx0 = x + w - tw - 9; winR(tx0 + 2, y + 7, 12, 11, t === 1 ? S.acc : t === 2 ? '#f0e4c6' : null, 'cafe'); lampR(tx0 + 8, t === 0 ? 0 : t === 2 ? 2 : 1);
    const chc = t === 2 ? '#6a3e22' : t === 0 ? '#8a8c92' : '#9a6a3a'; chair(tx0 - 3, fy, 1, chc); chair(tx0 + tw + 3, fy, -1, chc); slot('eat|idle', 'sitS', tx0 - 3, { dir: 1, st: 'eat' }); slot('eat|idle', 'sitS', tx0 + tw + 3, { dir: -1, st: 'eat' }); slot('eat', 'sitF', tx0 + 8, { st: 'eat' });
    ob(tx0 - 7, tx0 + tw + 7, fy - 14, fy);
    table(tx0, fy, tw, t === 2 ? '#7a4a2a' : t === 0 ? '#c8c0a8' : '#b8844a', 9); if (t > 0) M.front.push(() => { R(tx0 + 1, fy - 9, tw - 2, 1, t === 1 ? '#f2efe6' : '#e8dcc0'); if (t === 1 && !DRY) for (let i = tx0 + 2; i < tx0 + tw - 1; i += 2) P(i, fy - 9, S.acc); });
    M.front.push(() => { if (eat) { R(tx0 + 2, fy - 10, 4, 1, '#f2efe6'); R(tx0 + tw - 6, fy - 10, 4, 1, '#f2efe6'); R(tx0 + 7, fy - 12, 3, 2, S.acc); R(tx0 + 6, fy - 12, 5, 1, '#8a8c92'); an(() => P(tx0 + 8, fy - 14 - (blink(3) & 1), 'rgba(255,255,255,.7)')); } else { R(tx0 + 6, fy - 11, 5, 2, '#8a5a34'); P(tx0 + 7, fy - 12, '#c8302c'); P(tx0 + 9, fy - 12, '#f0c82c'); P(tx0 + 8, fy - 13, '#2e8a44'); } });
    if (!M.items || !M.items.some(it => it.k.id === 'kuckucksuhr')) { clock(x + 7, y + 6); ob(x + 3, x + 11, y + 2, y + 10); }   // Küchenuhr nur ohne Kuckucksuhr
    fill();
    if (w > 70) wallDeco(8, 7, (px, py) => picture(px + 1, py + 1, 6, 5, (r() * 4) | 0));
    slot('idle', 'stand', cx + cw - 5, { st: 'home' });
  },
  living() {
    const { x, y, w, fy, tier: t } = M, r = rnd(M.seed), S = STYLE_OF(); wallp(S.w[0], S.w[1], S.w[2], S.w[3]); if (t === 2 && S.w[1] !== 'wood') wains('#7a5234', 9); floorS(S.f);
    const tvI = takeG('tv'); M.tvOn = !!tvI && N('tv') + N('tvk') > 0 && !M.allAsleep;
    let tvx = x + w - 2, tvG = null; if (tvI) { tvx = x + w - tvI.k.w - 3; tvG = putAt(tvI, tvx, fy) || { x: tvx, w: tvI.k.w, top: fy - tvI.k.h, cab: fy - 8 }; ob(tvx, tvx + tvI.k.w, tvG.top - 6, fy); const v = takeG('tv2'); if (v) putAt(v, tvx, fy, tvG); }
    // Musik-Ecke links (was der Haushalt hat), sonst bleibt der Platz für Pflanze/Regal
    let sx = x + 4; const mu = takeG('musik', 'boden'); if (mu) { putAt(mu, x + 3, fy); ob(x + 3, x + 3 + mu.k.w, fy - mu.k.h, fy); sx = x + 6 + mu.k.w; }
    else if (t === 0) { crate(x + 2, fy, 10, 7); ob(x + 2, x + 12, fy - 7, fy); surf(x + 3, x + 11, fy - 7); sx = x + 15; }
    const seat = takeG('sitz'), space = tvx - sx - 4 - (seat ? seat.k.w + 2 : t > 0 ? 14 : 0), n = space >= 28 ? 3 : 2, sw = n * 8 + 4, col = t === 0 ? '#8a6a4a' : S.acc2 === S.acc ? sh(S.acc, -0.15) : S.acc2;
    rugAt(sx - 1, sw + 10, t === 2 ? '#7c1c30' : t === 1 ? '#6a7438' : null);
    winR(sx + (sw >> 1) - 7, y + 6, 14, 11, t === 0 ? '#b0a888' : sh(S.acc, 0.25)); lampR(sx + sw + 4, t === 0 ? 0 : t === 2 ? 2 : 1);
    sofa(sx, fy, n, col, tvI ? 'tv|read|idle|nap' : 'read|idle|nap', { patch: t === 0, cush: t === 2 ? '#c8a040' : t === 1 ? '#f0e4c6' : null, so: { st: tvI ? 'tv' : 'read' } }); ob(sx - 1, sx + sw + 1, fy - 15, fy);
    // Couchtisch vorn (verdeckt die Füße, trägt Kleinkram)
    if (t > 0) { const cx0 = sx + 3, cw0 = sw - 6; M.front.push(() => { R(cx0, fy - 5, cw0, 1, t === 2 ? '#5a2a14' : '#9a6a3a'); R(cx0, fy - 5, cw0, 1, sh(t === 2 ? '#7a4a2a' : '#b8844a', 0.1)); R(cx0 + 1, fy - 4, 1, 4, '#5a3a22'); R(cx0 + cw0 - 2, fy - 4, 1, 4, '#5a3a22'); R(cx0 + 2, fy - 4, cw0 - 4, 1, t === 2 ? '#e8dcc0' : 'rgba(0,0,0,0)'); }); surf(cx0 + 1, cx0 + cw0 - 1, fy - 5, true); }
    let ax = sx + sw + 3; if (seat && tvx - ax >= seat.k.w) { putAt(seat, ax, fy); ob(ax, ax + seat.k.w, fy - seat.k.h, fy); ax += seat.k.w + 1; } else if (t > 0 && tvx - ax >= 13) { armchair(ax, fy, sh(col, -0.1), 'read|tv|idle', { st: 'read' }); ob(ax, ax + 12, fy - 17, fy); ax += 13; }
    if (M.pet) { const onS = N('tv') + N('read') + N('idle') + N('nap') < n; if (onS && M.pet === 'cat' && NF < 0.6) M.front.push(() => pet(sx + sw - 10, fy - 6)); else { const px = fitX(M.pet === 'dog' ? 14 : 9, fy - 7, fy, sx, tvx); if (px != null) { ob(px, px + 10, fy - 7, fy); M.front.push(() => pet(px + 1, fy)); } } }
    fill();
    if (!M.items || !M.items.some(it => it.k.platz === 'wand' && M.taken.has(it.k.id))) wallDeco(9, 8, (px, py) => picture(px + 1, py + 1, 7, 6, (r() * 8) | 0));
    if (t === 2) wallDeco(8, 8, (px, py) => clock(px + 4, py + 4));
    slot('tvk|play|game', 'floor', tvx - 7, { st: 'tv' }); slot('idle', 'stand', sx + sw + 5, { st: 'home' }); slot('idle', 'stand', x + w - 30, { st: 'home', dir: -1 });
  },
  bedroom() {
    const { x, y, w, fy, tier: t } = M, r = rnd(M.seed), S = STYLE_OF(); wallp(S.w[0], S.w[1], S.w[2], S.w[3]); floorS(S.f);
    const col = t === 0 ? '#8a8c92' : S.acc, n = M.beds || 2, bw = n > 1 ? 34 : 28, bx = x + 4;
    winR(bx + 14, y + 6, 13, 11, t === 0 ? null : t === 1 ? '#f0e4c6' : sh(col, 0.2)); lampR(bx + bw + 6, t === 0 ? 0 : t === 2 ? 2 : 1);
    bed(bx, fy, bw, t, col, n); ob(bx, bx + bw, fy - 18, fy); nightstand(bx + bw + 1, fy, t, M.lit && NF > 0.4); ob(bx + bw + 1, bx + bw + 8, fy - 13, fy);
    const wx = x + w - 19; if (t === 0) { R(wx, fy - 22, 15, 1, '#8a8c92'); R(wx, fy - 22, 1, 22, '#8a8c92'); R(wx + 14, fy - 22, 1, 22, '#8a8c92'); if (!DRY) for (let i = 0; i < 4; i++) R(wx + 2 + i * 3, fy - 21, 2, 9 + (i & 1) * 2, ['#c8302c', '#3e68a4', '#6a7438', '#d8c4a0'][i]); crate(wx + 2, fy, 10, 6); } else wardrobe(wx, fy, 16, t === 2 ? 30 : 27, t === 2 ? '#6a3e22' : '#a87444'); ob(wx, wx + 16, fy - 31, fy);
    // Kommode mit Spiegel (ab mittlerem Wohlstand, wenn Platz ist)
    const kx = bx + bw + 10; if (t > 0 && wx - kx >= 15) { const c = t === 2 ? '#6a3e22' : '#b8844a'; box(kx, fy - 9, 13, 9, c); R(kx + 1, fy - 6, 11, 1, sh(c, -0.3)); P(kx + 6, fy - 4, '#e8d090'); P(kx + 6, fy - 7, '#e8d090'); R(kx + 3, fy - 19, 7, 9, t === 2 ? '#c8a040' : '#8a5a34'); R(kx + 4, fy - 18, 5, 7, '#cfe4ea'); P(kx + 5, fy - 17, '#fff'); P(kx + 7, fy - 13, '#b8d4dc'); ob(kx, kx + 13, fy - 20, fy); surf(kx + 1, kx + 3, fy - 9); surf(kx + 10, kx + 12, fy - 9); }
    rugAt(bx + 4, bw - 2, t === 2 ? '#c8a040' : '#9a8a6a');
    if (M.pet === 'cat' && NF > 0.6 && N('sleep') > 0) M.front.push(() => pet(bx + bw - 11, fy - 9, 1));
    fill();
    if (!M.items || !M.items.some(it => it.k.platz === 'wand' && M.taken.has(it.k.id))) wallDeco(8, 7, (px, py) => picture(px + 1, py + 1, 6, 5, (r() * 8) | 0));
    slot('idle', 'stand', wx - 4, { st: 'home', dir: -1 }); slot('idle', 'stand', bx + bw + 12, { st: 'home' });
  },
  kidroom() {
    const { x, y, w, fy, tier: t } = M, r = rnd(M.seed), S = STYLE_OF(); wallp(S.w[0], S.w[1], S.w[2], S.w[3]); floorS(t === 0 ? FL.arm[0] : ['#c8a468', 'dielen']);
    const bx = x + 3, bw = 26, c1 = S.acc, wood = t === 0 ? '#7a7e86' : '#b8844a', bunk = (M.kids || 1) > 1;
    if (bunk) { bed(bx, fy, bw, t === 0 ? 0 : 1, c1, 1, { kid: 1, y: fy - 16 }); R(bx, fy - 31, 2, 31, wood); R(bx + bw - 2, fy - 26, 2, 26, wood); R(bx + bw - 5, fy - 16, 1, 16, wood); if (!DRY) for (let j = fy - 13; j < fy - 1; j += 4) R(bx + bw - 5, j, 3, 1, wood); ob(bx, bx + bw, fy - 32, fy); }
    else ob(bx, bx + bw, fy - 18, fy);
    bed(bx, fy, bw, t === 0 ? 0 : 1, bunk ? sh(c1, 0.25) : c1, 1, { kid: 1 });
    const rx = x + w - 3; winR(rx - 15, y + 6, 11, 10, t === 0 ? null : '#f0c82c'); lampR(x + (w >> 1) + 4, t === 0 ? 0 : 1);
    if (!bunk) { wallDeco(9, 12, (px, py) => poster(px, py, 3 + ((r() * 3) | 0))); }
    rugAt(bx + bw + 2, 20, ['#e07a2c', '#3fd8f0', '#f0c82c'][(r() * 3) | 0]);
    if (!DRY && NF > 0.3) { R(bx + bw + 1, fy - 5, 3, 3, '#fff2a0'); } if (NF > 0.3) lampAt(bx + bw + 2, fy - 4, '#ffe890', 14); ob(bx + bw, bx + bw + 4, fy - 6, fy);
    fill();
    const posters = M.items ? M.items.filter(it => it.k.id.startsWith('poster') && M.taken.has(it.k.id)).length : 0; if (!posters) wallDeco(11, 13, (px, py) => poster(px, py, (r() * 7) | 0));
    if (t >= 1 && !(M.items && M.items.some(it => it.k.id === 'heimcomputer' && M.taken.has(it.k.id)))) { const px = fitX(13, fy - 20, fy, x + 3, x + w - 3); if (px != null) { ob(px, px + 13, fy - 20, fy); shelf(px, fy, 12, 20, 'toys', '#b8844a'); } }
    slot('play|idle', 'floor', bx + bw + 9, { st: 'play' }); slot('play|idle', 'floor', bx + bw + 22, { st: 'play' }); slot('idle', 'stand', x + (w >> 1) + 12, { st: 'home' });
  },
  study() {
    const { x, y, w, fy, tier: t } = M, r = rnd(M.seed), S = STYLE_OF(); wallp(S.w[0], S.w[1], S.w[2], S.w[3]); floorS(S.f);
    winR(x + 28, y + 6, 13, 11, t === 0 ? null : '#d8c4a0'); lampR(x + (w >> 1), t === 0 ? 0 : t === 2 ? 4 : 1);
    let bk = M.items && M.items.find(it => it.k.id === 'buecherregal' && !M.taken.has(it.k.id)); if (bk) { putAt(bk, x + 3, fy); ob(x + 3, x + 17, fy - 27, fy); } else { shelf(x + 3, fy, 14, t === 0 ? 14 : 20, 'books', t === 2 ? '#6a3e22' : '#9a6a3a'); ob(x + 3, x + 17, fy - (t === 0 ? 14 : 20), fy); if (t === 0) surf(x + 4, x + 16, fy - 14); }
    const pc = M.items && M.items.find(it => it.k.id === 'heimcomputer' && !M.taken.has(it.k.id)), dx = x + w - 24;
    if (pc) { putAt(pc, dx - 2, fy); ob(dx - 2, dx + 24, fy - 20, fy); }
    else if (t > 0) { desk(dx + 4, fy, 18, t === 2 ? '#6a3e22' : '#b8844a', 'desk|read|idle', 1, { st: 'read' }); ob(dx - 2, dx + 22, fy - 14, fy); surf(dx + 5, dx + 21, fy - 10, true); }
    else { crate(dx + 6, fy, 12, 8); ob(dx + 6, dx + 18, fy - 8, fy); surf(dx + 7, dx + 17, fy - 8); slot('desk|idle', 'stand', dx + 2, { st: 'home', dir: 1 }); }
    const seat = takeG('sitz'); if (seat && dx - (x + 19) >= seat.k.w) { putAt(seat, x + 19, fy); ob(x + 19, x + 19 + seat.k.w, fy - 20, fy); } else if (w >= 72) { armchair(x + 20, fy, ['#8a6a4a', '#6a7438', '#5a2a2a'][t], 'read|idle|nap', { st: 'read' }); ob(x + 20, x + 32, fy - 17, fy); } else slot('read|idle', 'back', x + 12, { st: 'read' });
    fill();
    if (!M.items || !M.items.some(it => it.k.platz === 'wand' && M.taken.has(it.k.id))) wallDeco(8, 7, (px, py) => picture(px + 1, py + 1, 6, 5, 2 + ((r() * 4) | 0)));
    slot('idle', 'stand', w >= 72 ? x + 42 : x + 26, { st: 'home' });
  },
  trailer() {
    const { x, y, w, fy, tier: t } = M, r = rnd(M.seed), S = STYLE_OF(); wallp(t === 0 ? '#c8ac7c' : '#d8b478', 'panel', t === 0 ? '#b0946a' : '#c09a5c'); floorS(t === 0 ? ['#8a8474', 'lino'] : ['#b89a6a', 'teppich']);
    const col = t === 0 ? '#8a8c92' : S.acc; bed(x + 2, fy, 30, t === 0 ? 0 : 1, col, 2); ob(x + 2, x + 32, fy - 16, fy); winR(x + 10, y + 5, 12, 8, t === 0 ? '#b0a888' : '#e8c060');
    const kx = x + 36, cab = t === 0 ? '#b8ab8c' : '#d98a3c', cook = N('cook') > 0; box(kx, fy - 10, 20, 10, cab); R(kx, fy - 11, 20, 2, '#e8e0d0'); R(kx + 2, fy - 7, 6, 5, '#2a2420'); if (cook) an(() => R(kx + 3, fy - 6, 4, 2, blink(4) & 1 ? '#ff9a3c' : '#ffb85a')); R(kx + 2, fy - 14, 5, 3, '#8a8c92'); R(kx + 1, fy - 14, 7, 1, '#c4ccd4');
    if (cook) an(() => { const f = blink(3) % 3; P(kx + 4, fy - 16 - (blink(3) & 1), 'rgba(255,255,255,.7)'); P(kx + 3 + f, fy - 18 - f, 'rgba(255,255,255,.4)'); });
    R(kx + 12, fy - 12, 5, 1, '#c4ccd4'); R(kx + 15, fy - 14, 1, 2, '#c4ccd4'); box(kx, y + 4, 20, 7, cab); R(kx + 10, y + 5, 1, 5, sh(cab, -0.3)); slot('cook', 'back', kx + 5, { st: 'cook' }); ob(kx, kx + 20, y + 3, fy); surf(kx + 8, kx + 19, fy - 11);
    lampR(kx + 28, t === 0 ? 0 : 1); const tx0 = kx + 30; chair(tx0 - 3, fy, 1); chair(tx0 + 14, fy, -1); slot('eat|idle', 'sitS', tx0 - 3, { dir: 1, st: 'eat' }); slot('eat|idle', 'sitS', tx0 + 14, { dir: -1, st: 'eat' }); table(tx0, fy, 11, '#b8844a', 9); winR(tx0, y + 5, 11, 8, t === 0 ? null : S.acc, 'cafe'); ob(tx0 - 7, tx0 + 18, fy - 14, fy);
    const eat = N('eat') > 0; M.front.push(() => { if (eat) { R(tx0 + 2, fy - 10, 3, 1, '#f2efe6'); R(tx0 + 6, fy - 10, 3, 1, '#f2efe6'); } else { R(tx0 + 4, fy - 11, 3, 2, '#2e8a44'); P(tx0 + 5, fy - 12, '#f0c82c'); } });
    const tvI = takeG('tv'); M.tvOn = !!tvI && N('tv') > 0 && !M.allAsleep; let tvx = x + w - 2; if (tvI) { tvx = x + w - tvI.k.w - 2; const gq = putAt(tvI, tvx, fy) || { top: fy - tvI.k.h }; ob(tvx, tvx + tvI.k.w, gq.top - 6, fy); const v = takeG('tv2'); if (v) putAt(v, tvx, fy, gq); }
    const sx = tx0 + 20, n = tvx - sx - 4 >= 20 ? 2 : 1; sofa(sx, fy, n, t === 0 ? '#8a6a4a' : '#6a7438', (tvI ? 'tv|' : '') + 'idle|nap|sleep|read', { patch: t === 0, so: { st: tvI ? 'tv' : 'read' } }); ob(sx - 1, sx + n * 8 + 5, fy - 15, fy);
    if (M.pet) { const px = fitX(10, fy - 7, fy, kx + 20, x + w - 2); if (px != null) { ob(px, px + 10, fy - 7, fy); M.front.push(() => pet(px, fy)); } }
    fill(); if (!M.items || !M.items.some(it => it.k.platz === 'wand' && M.taken.has(it.k.id))) wallDeco(11, 13, (px, py) => poster(px, py, (r() * 7) | 0));
    slot('idle|play', 'floor', sx - 6, { st: 'home' }); slot('idle', 'stand', kx + 14, { st: 'home' });
  },
  flat() {   // kleine Wohnung in einem Block: v = 0 Familie, 1 Student, 2 Senioren
    const { x, y, w, fy, tier: t } = M, r = rnd(M.seed), v = M.v || 0, S = STYLE_OF();
    if (M.vacant) { wallp('#d8d2c0', 'raufaser', '#c8c2ae'); floorS(['#a8a090', 'dielen']); win(x + (w >> 1) - 6, y + 5, 12, 10, null); R(x + 4, fy - 5, 7, 5, '#b08a54'); R(x + 13, fy - 3, 5, 3, '#c49a64'); R(x + 5, fy - 4, 5, 1, '#8a6a3a'); if (!DRY) { R(x + w - 12, y + 3, 1, 4, '#d8d8d0'); P(x + w - 13, y + 6, '#d8d8d0'); R(x + 3, fy - 2, 2, 2, '#e8e4d8'); } return; }
    wallp(S.w[0], S.w[1], S.w[2], S.w[3]); floorS(v === 1 ? ['#9a9484', t ? 'teppich' : 'lino'] : S.f);
    const col = t === 0 ? '#8a8c92' : S.acc, n = M.beds || 1, bw = n > 1 ? 24 : 19;
    if (v === 1 && t === 0) { R(x + 2, fy - 4, bw, 4, '#d8d2c2'); R(x + 2, fy - 4, bw, 1, '#f2efe6'); R(x + 2, fy - 1, bw, 1, '#a8a294'); R(x + 3, fy - 7, 6, 3, '#fffdf4'); slot('sleep', 'lie', x + 7, { y: fy - 3, st: 'sleep' }); M.front.push(() => { if (M.used && M.slots.some((s2, i) => M.used[i] && s2.pose === 'lie')) { R(x + 9, fy - 6, bw - 8, 3, col); R(x + 9, fy - 6, 2, 3, '#fffdf4'); } else { R(x + 9, fy - 5, bw - 8, 2, col); } }); ob(x + 2, x + 2 + bw, fy - 8, fy); }   // Matratze auf dem Boden
    else { bed(x + 1, fy, bw, v === 2 ? 1 : Math.min(t, 1), col, n); ob(x + 1, x + 1 + bw, fy - 16, fy); }
    winR(x + 5, y + 5, 11, 9, v === 2 ? '#f0e4c6' : v === 1 ? null : sh(S.acc, 0.25)); lampR(x + bw + 7, v === 1 || t === 0 ? 0 : 1);
    const tvI = takeG('tv'); M.tvOn = !!tvI && N('tv') > 0 && !M.allAsleep; let tvx = x + w - 2;
    if (tvI && tvI.k.w <= 16) { tvx = x + w - tvI.k.w - 2; const gq = putAt(tvI, tvx, fy) || { top: fy - tvI.k.h }; ob(tvx, tvx + tvI.k.w, gq.top - 6, fy); const vv = takeG('tv2'); if (vv) putAt(vv, tvx, fy, gq); }
    else if (tvI) { tvx = x + w - 18; const gq = putAt(Object.assign({}, tvI, { k: DINGE.get('tv_farb') }), tvx, fy) || { top: fy - 24 }; ob(tvx, tvx + 16, gq.top - 6, fy); }
    let ax = x + bw + 3; const seat = takeG('sitz'); let kx = 0;
    if (w >= 60 && !(v === 1 && t === 0) && (tvx - 17) - ax >= 12) { kx = tvx - 17; const cab = v === 2 ? '#b8ab8c' : t === 2 ? '#e8dcc0' : '#d98a3c', cook = N('cook') > 0; box(kx, fy - 10, 15, 10, cab); R(kx, fy - 11, 15, 2, '#e8e0d0'); R(kx + 2, fy - 7, 6, 5, '#2a2420'); if (cook) an(() => R(kx + 3, fy - 6, 4, 2, blink(4) & 1 ? '#ff9a3c' : '#ffb85a')); R(kx + 2, fy - 14, 5, 3, '#8a8c92'); R(kx + 1, fy - 14, 7, 1, '#c4ccd4'); if (cook) an(() => P(kx + 4, fy - 16 - (blink(3) & 1), 'rgba(255,255,255,.7)')); P(kx + 11, fy - 6, '#e8d090'); box(kx, y + 9, 15, 7, cab); R(kx + 7, y + 10, 1, 5, sh(cab, -0.3)); slot('cook', 'back', kx + 5, { st: 'cook' }); ob(kx, kx + 15, y + 8, fy); surf(kx + 9, kx + 14, fy - 11); }
    const lim = kx || tvx;
    if (v === 1 && t === 0) { const dx2 = ax + 1; if (tvx - dx2 >= 22) { table(dx2 + 6, fy, 12, '#9a8a6a', 9); chair(dx2 + 2, fy, 1); slot('desk|eat|tv|read|idle', 'sitS', dx2 + 2, { dir: 1, st: 'learn' }); surf(dx2 + 7, dx2 + 17, fy - 9, true); ob(dx2 - 2, dx2 + 18, fy - 13, fy); M.front.push(() => { R(dx2 + 13, fy - 11, 4, 2, '#f2efe6'); R(dx2 + 13, fy - 12, 3, 1, '#e8e4d8'); }); } }
    else if (seat && lim - ax >= seat.k.w) { putAt(seat, ax, fy); ob(ax, ax + seat.k.w, fy - 20, fy); }
    else if (lim - ax >= 12) { armchair(ax, fy, v === 2 ? '#a86a6a' : sh(col, -0.15), (tvI ? 'tv|' : '') + 'eat|read|idle|knit', { st: tvI ? 'tv' : 'read' }); ob(ax, ax + 12, fy - 17, fy); if (v === 2) R(ax + 2, fy - 17, 8, 2, '#f6f0e0'); }
    if (M.kids && w >= 60) { const px = fitX(14, fy - 9, fy, x + 3, x + w - 3); if (px != null) { ob(px, px + 14, fy - 9, fy); R(px, fy - 9, 1, 9, '#b8844a'); R(px + 13, fy - 9, 1, 9, '#b8844a'); for (let i = px + 2; i < px + 13; i += 2) R(i, fy - 8, 1, 4, '#b8844a'); R(px + 1, fy - 4, 12, 2, '#f2ede0'); R(px + 1, fy - 2, 12, 1, '#b8844a'); R(px, fy - 9, 14, 1, '#d8a46a'); slot('sleepK', 'lie', px + 4, { y: fy - 3, st: 'sleep' }); const cc = S.acc; M.front.push(() => { if (M.used && M.slots.some((s2, i) => M.used[i] && s2.roles[0] === 'sleepK' && s2.pose === 'lie')) { R(px + 5, fy - 5, 8, 2, cc); } for (let i = px + 2; i < px + 13; i += 2) R(i, fy - 8, 1, 4, '#b8844a'); }); } }
    if (M.pet) { const px = fitX(10, fy - 7, fy, x + 2, x + w - 2); if (px != null) { ob(px, px + 10, fy - 7, fy); M.front.push(() => pet(px, fy)); } }
    fill();
    if (!M.items || !M.items.some(it => it.k.platz === 'wand' && M.taken.has(it.k.id))) wallDeco(8, 7, (px, py) => (v === 1 ? poster(px - 1, py - 1, (r() * 7) | 0) : picture(px + 1, py + 1, 6, 5, (r() * 4) | 0)));
    slot('idle|eat|play', 'stand', x + bw + 16, { st: 'home' }); slot('idle|play|sleepK|game', 'floor', x + w - 18, { st: 'home' });
  },
};

// ---------- Betriebe: gemeinsame Teile ----------
function counter(x, fy, w, c, o) {   // Theke vorn (verdeckt die Beine des Personals dahinter)
  o = o || {}; const top = o.top || sh(c, 0.3), hh = o.h || 11;
  M.front.push(() => { R(x, fy - hh, w, 2, top); R(x, fy - hh, w, 1, sh(top, 0.25)); R(x, fy - hh + 2, w, hh - 2, c); R(x, fy - 1, w, 1, sh(c, -0.35)); if (!DRY) for (let i = x + 6; i < x + w - 2; i += 8) R(i, fy - hh + 3, 1, hh - 5, sh(c, -0.18));
    if (o.glass) { const gw = Math.min(w - (o.reg ? 12 : 4), o.gw || 99); R(x + 2, fy - hh + 3, gw, hh - 6, '#30383c'); R(x + 3, fy - hh + 4, gw - 2, hh - 8, '#dfeef0'); if (!DRY) { const r = rnd(x + w); for (let i = x + 4; i < x + gw - 1; i += 3) { const cc = o.glass[(r() * o.glass.length) | 0]; R(i, fy - hh + 5 + (hh > 11 ? 1 : 0), 2, hh - 10 > 1 ? 2 : 2, cc); P(i, fy - hh + 5, sh(cc, 0.35)); } R(x + 3, fy - hh + 4, gw - 2, 1, 'rgba(255,255,255,.6)'); } }
    if (o.reg) { const rx = x + w - 9; R(rx, fy - hh - 5, 7, 5, '#5a5c64'); R(rx + 1, fy - hh - 7, 5, 2, '#3a3c44'); R(rx + 2, fy - hh - 6, 3, 1, '#5de870'); if (!DRY) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) P(rx + 1 + i * 2, fy - hh - 4 + j * 2, '#c4ccd4'); R(rx - 1, fy - hh - 1, 9, 1, '#3a3c44'); }
    if (o.on) o.on(); });
}
function door(x, fy, open) { R(x - 1, fy - 24, 13, 24, '#5e4226'); R(x, fy - 23, 11, 23, '#8a6238'); R(x + 1, fy - 22, 9, 13, SKY[1]); R(x + 1, fy - 22, 9, 6, SKY[0]); R(x + 1, fy - 8, 9, 7, '#7a5430'); P(x + 9, fy - 10, '#e8d090'); R(x + 2, fy - 20, 7, 5, open ? '#2e8a44' : '#c8302c'); R(x + 3, fy - 19, 5, 1, '#f2efe6'); R(x + 4, fy - 17, 3, 1, '#f2efe6'); P(x + 5, fy - 21, '#3a3c44'); R(x + 4, fy - 26, 3, 2, '#e8c040'); }
function board(x, y, w, h, title) { R(x - 1, y - 1, w + 2, h + 2, '#7a5430'); R(x, y, w, h, '#2a4a3a'); if (title) txt(title, x + 2, y + 2, '#f4f0e0'); if (!DRY) { const r = rnd(x + y); for (let j = y + (title ? 9 : 3); j < y + h - 2; j += 3) { R(x + 2, j, 3 + r() * (w - 12), 1, '#d8e0d0'); R(x + w - 5, j, 3, 1, '#f0c82c'); } } }
function neon(s, x, y, c) { if (DRY) { lampAt(x + txtW(s) / 2, y + 2, c, 18); return; } const on = blink(1.5, x) % 5 !== 0; R(x - 2, y - 2, txtW(s) + 4, 9, '#1a1420'); txt(s, x, y, on ? c : sh(c, -0.55)); if (on) lampAt(x + txtW(s) / 2, y + 2, c, 18); }
function car(x, fy, c, k, sc) { scaled(sc || (k === 'van' || k === 'fire' ? 1.3 : 1.4), x, fy, () => car0(x, fy, c, k)); }
function car0(x, fy, c, k) {
  const d = sh(c, -0.3), l = sh(c, 0.25), wh = (wx, r2) => { R(wx - 2, fy - 5 - (r2 || 0), 5, 5 + (r2 || 0), '#1e1c22'); R(wx - 3, fy - 4 - (r2 || 0), 7, 3 + (r2 || 0), '#1e1c22'); R(wx - 1, fy - 4 - (r2 ? 1 : 0), 3, 3, '#8a8c92'); P(wx, fy - 3 - (r2 ? 1 : 0), '#3a3c44'); };
  if (k === 'tractor') { R(x + 8, fy - 13, 20, 7, c); R(x + 24, fy - 16, 5, 4, c); R(x + 27, fy - 21, 1, 6, '#3a3c44'); R(x, fy - 22, 12, 12, c); R(x + 1, fy - 21, 10, 7, '#cfe4ea'); R(x + 5, fy - 21, 1, 7, d); R(x - 1, fy - 23, 14, 2, d); P(x + 28, fy - 11, '#f2ee40'); wh(x + 5, 5); R(x + 2, fy - 8, 7, 5, '#f0c82c'); R(x + 4, fy - 6, 3, 2, '#1e1c22'); wh(x + 25, 1); return; }
  if (k === 'van' || k === 'fire') { const ln = k === 'fire' ? 50 : 40; R(x, fy - 21, ln - 11, 18, c); R(x + ln - 11, fy - 16, 11, 13, c); R(x + ln - 10, fy - 15, 7, 6, '#cfe4ea'); R(x, fy - 21, ln - 11, 1, l); R(x, fy - 5, ln, 2, d); P(x + ln - 1, fy - 8, '#f2ee40'); R(x + ln - 12, fy - 21, 1, 16, d);
    if (k === 'fire') { R(x + 2, fy - 24, ln - 16, 2, '#c4ccd4'); if (!DRY) for (let i = x + 4; i < x + ln - 16; i += 4) R(i, fy - 25, 1, 4, '#8a8c92'); R(x + 3, fy - 15, 18, 1, '#f2efe6'); R(x + 3, fy - 12, 12, 5, '#8a1c1c'); R(x + 5, fy - 11, 8, 3, '#d8a430'); R(x + ln - 9, fy - 19, 3, 2, !DRY && blink(3) & 1 ? '#3fd8f0' : '#2c58b0'); R(x + 22, fy - 13, 6, 6, '#c4ccd4'); } else { R(x + 3, fy - 16, ln - 18, 7, l); R(x, fy - 9, ln - 11, 2, '#5a8a4a'); R(x + 8, fy - 15, 10, 5, '#5a8a4a'); }
    wh(x + 8); wh(x + ln - 9); return; }
  R(x + 1, fy - 9, 36, 6, c); R(x, fy - 7, 38, 3, c); R(x + 8, fy - 14, 18, 5, c); R(x + 7, fy - 13, 1, 4, c); R(x + 26, fy - 12, 2, 3, c); R(x + 10, fy - 13, 7, 4, '#cfe4ea'); R(x + 18, fy - 13, 7, 4, '#cfe4ea'); R(x + 1, fy - 9, 36, 1, l); R(x + 9, fy - 14, 16, 1, l); R(x, fy - 4, 38, 1, d); R(x + 17, fy - 9, 1, 5, d); P(x + 37, fy - 7, '#f2ee40'); P(x, fy - 7, '#c8302c'); R(x - 1, fy - 5, 2, 1, '#c4ccd4'); R(x + 37, fy - 5, 2, 1, '#c4ccd4');
  if (k === 'taxi') { R(x + 14, fy - 17, 6, 3, '#f2efe6'); if (!DRY) txt('T', x + 16, fy - 17, '#1e1c22'); R(x + 2, fy - 7, 34, 1, '#1e1c22'); }
  wh(x + 8); wh(x + 30);
}
function lift(x, fy, w, up) { R(x, fy - 26, 2, 26, '#d8a430'); R(x + w - 2, fy - 26, 2, 26, '#d8a430'); R(x - 1, fy - 1, 4, 1, '#3a3c44'); R(x + w - 3, fy - 1, 4, 1, '#3a3c44'); R(x + 2, fy - up - 1, w - 4, 2, '#8a8c92'); }
function toolwall(x, y, w, h) { box(x, y, w, h, '#c8a878', '#7a5430'); if (DRY) return; const r = rnd(x * 7 + y); for (let i = x + 2; i < x + w - 3; i += 5) { const k = (r() * 4) | 0, c = ['#8a8c92', '#c8302c', '#4a4c54', '#2c58b0'][(r() * 4) | 0]; if (k === 0) { R(i + 1, y + 2, 1, h - 5, '#7a5430'); R(i, y + 2, 3, 2, c); } else if (k === 1) { R(i + 1, y + 2, 1, h - 4, c); R(i, y + h - 4, 3, 1, c); } else if (k === 2) { R(i, y + 2, 3, 4, c); R(i + 1, y + 6, 1, h - 9, '#7a5430'); } else { R(i, y + 3, 3, 1, c); R(i + 2, y + 3, 1, h - 6, c); } } }
function sack(x, fy, c) { c = c || '#e8dcc0'; R(x, fy - 7, 7, 7, c); R(x + 1, fy - 8, 5, 1, c); R(x + 2, fy - 9, 3, 1, sh(c, -0.25)); R(x, fy - 1, 7, 1, sh(c, -0.25)); R(x + 2, fy - 5, 3, 2, sh(c, -0.3)); }
function barrel(x, fy, c) { c = c || '#8a5a34'; R(x, fy - 9, 7, 9, c); R(x - 1, fy - 7, 9, 5, c); R(x, fy - 8, 7, 1, '#4a4c54'); R(x - 1, fy - 3, 9, 1, '#4a4c54'); R(x + 1, fy - 9, 5, 1, sh(c, 0.25)); }
function washer(x, fy, spin, c) { box(x, fy - 13, 11, 13, c || '#e8e6dc', '#8a8c92'); R(x + 1, fy - 12, 9, 2, '#b8bcc0'); P(x + 2, fy - 11, '#c8302c'); P(x + 8, fy - 11, spin ? '#5de870' : '#4a4c54'); R(x + 2, fy - 9, 7, 7, '#5a5c64'); R(x + 3, fy - 8, 5, 5, spin ? '#bfe0f0' : '#3a4a56'); if (spin && !DRY) { const f = blink(5) % 4; P(x + 4 + (f & 1), fy - 7 + (f >> 1), '#e0509a'); P(x + 6 - (f & 1), fy - 5 - (f >> 1), '#f0c82c'); P(x + 5, fy - 6, '#fff'); } }
function arcade(x, fy, c, ph, on) { R(x, fy - 24, 10, 24, c); R(x + 1, fy - 25, 8, 1, c); R(x + 1, fy - 23, 8, 3, on ? '#f2ee40' : '#8a8440'); R(x + 1, fy - 19, 8, 7, '#16141c'); if (on && !DRY) { const f = blink(4, ph); P(x + 2 + f % 6, fy - 17, '#5de870'); P(x + 7 - f % 5, fy - 15, '#ff4fa6'); R(x + 4, fy - 14, 2, 1, '#3fd8f0'); P(x + 2 + (f * 3) % 6, fy - 18, '#fff'); } R(x, fy - 11, 10, 2, sh(c, 0.3)); P(x + 3, fy - 12, '#c8302c'); P(x + 6, fy - 11, '#f0c82c'); P(x + 7, fy - 11, '#3fd8f0'); R(x + 3, fy - 6, 4, 4, sh(c, -0.3)); P(x + 5, fy - 4, '#c8a040'); R(x, fy - 1, 10, 1, sh(c, -0.4)); if (on) lampAt(x + 5, fy - 16, '#a0ffd0', 14); }
function bistro(x, fy, c, roles, st, extra) { chair(x - 7, fy, 1, c); chair(x + 7, fy, -1, c); slot(roles, 'sitS', x - 7, { dir: 1, st }); slot(roles, 'sitS', x + 7, { dir: -1, st }); const room = M, i0 = M.slots.length - 2; M.front.push(() => { R(x - 4, fy - 9, 9, 1, '#f2efe6'); R(x - 4, fy - 8, 9, 1, '#c8c0b0'); R(x, fy - 7, 1, 6, '#4a4c54'); R(x - 2, fy - 1, 5, 1, '#4a4c54'); if (room.used && (room.used[i0] || room.used[i0 + 1])) extra && extra(x, fy - 9); else { R(x, fy - 11, 1, 2, '#2e8a44'); P(x, fy - 12, '#e0509a'); } }); }
const cup = c => (x, y) => { R(x - 3, y - 2, 2, 2, c || '#f2efe6'); R(x + 2, y - 2, 2, 2, c || '#f2efe6'); if (!DRY && blink(2) & 1) P(x - 3, y - 4, 'rgba(255,255,255,.6)'); };
const bench = (x, fy, w, c, roles, st) => { R(x, fy - 12, w, 2, c); R(x, fy - 8, w, 1, sh(c, -0.1)); R(x, fy - 12, 1, 12, sh(c, -0.3)); R(x + w - 1, fy - 12, 1, 12, sh(c, -0.3)); R(x, fy - 5, w, 2, c); R(x, fy - 5, w, 1, sh(c, 0.2)); for (let i = x + 5; i < x + w - 3; i += 9) slot(roles, 'sitF', i, { st }); };
const stdShop = (o) => {   // Laden: Regale hinten, Theke mit Kasse, Tür, Kunden vor den Regalen
  const { x, y, w, fy } = M; wallp(o.wall, o.style || 'plain', o.c2); floorC(o.floor || '#c8b088'); const dx = x + w - 14; door(dx, fy, M.open);
  const cw = Math.min(34, Math.max(22, (w * 0.3) | 0)), cx = dx - cw - 13; let sx = x + 3; const kinds = o.goods, sw = Math.max(14, Math.min(20, ((cx - sx - 2) / Math.max(1, Math.round((cx - sx) / 19))) | 0)); let k = 0;
  while (sx + sw <= cx - 1) { shelf(sx, fy, sw - 1, o.sh || 30, kinds[k % kinds.length], o.wood || '#8a5a34'); slot(k === 1 ? 'staff2|cust' : 'cust', 'back', sx + (sw >> 1), { st: k === 1 ? 'work' : 'shop' }); sx += sw; k++; }
  lamp(x + (w >> 2), o.lamp || 1); lamp(x + ((w * 3) >> 2) - 4, o.lamp || 1);
  shelf(cx + 1, fy - 14, cw - 2, 18, kinds[kinds.length - 1], o.wood || '#8a5a34'); slot('staff0|staff', 'stand', cx + 8, { st: 'serve', outfit: o.outfit }); if (cw > 26) slot('staff', 'stand', cx + cw - 14, { st: 'serve', outfit: o.outfit });
  counter(cx, fy, cw, o.cc || '#9a6a3a', { reg: 1, glass: o.glass, gw: cw - 14 }); slot('cust', 'stand', dx - 6, { dir: -1, st: 'shop' }); slot('cust', 'stand', dx + 5, { dir: -1, st: 'shop' });
  if (o.sign) { const bw = txtW(o.sign) + 5; board(x + (w >> 1) - (bw >> 1) - 2, y + 5, bw, 9, o.sign); } if (o.extra) o.extra(x, y, w, fy);
};
const stdWork = (o) => { const { x, y, w, fy } = M; wallp(o.wall || '#b8a890', o.style || 'brick', o.c2); floorC(o.floor || '#8a8474'); lamp(x + (w >> 2), 3); if (w > 60) lamp(x + ((w * 3) >> 2), 3); if (o.win !== 0) { win(x + (w >> 1) - 7, y + 6, 14, 10, null); } o.fn(x, y, w, fy); };

// ---------- Betriebe: Räume ----------
Object.assign(ROOMS, {
  backstube() {
    const { x, y, w, fy } = M; wallp('#efe6d2', 'plain'); wains('#f6f2e8', 16); if (!DRY) { for (let i = x + 3; i < x + w; i += 4) R(i, fy - 16, 1, 15, '#d8d2c2'); for (let j = fy - 12; j < fy - 1; j += 4) R(x, j, w, 1, '#d8d2c2'); } floorC('#b8a890'); const work = N('staff') > 0;
    // Steinofen mit Feuer
    R(x + 2, fy - 34, 26, 34, '#a8563a'); if (!DRY) { for (let j = fy - 31; j < fy; j += 4) R(x + 2, j, 26, 1, '#8a4630'); for (let j = fy - 34, k = 0; j < fy; j += 4, k++) for (let i = x + 5 + (k & 1) * 4; i < x + 28; i += 8) R(i, j, 1, 3, '#8a4630'); }
    R(x + 10, y, 8, fy - 34 - y, '#7a7e86'); R(x + 10, y + 3, 8, 1, '#5a5c64'); R(x + 6, fy - 22, 18, 12, '#2a1c18'); R(x + 8, fy - 24, 14, 2, '#2a1c18'); R(x + 5, fy - 10, 20, 2, '#6a3a28');
    if (!DRY) { if (work || M.lit) { const f = blink(5); R(x + 8, fy - 14, 14, 4, '#e0501c'); for (let i = 0; i < 6; i++) R(x + 8 + i * 2 + (f + i) % 2, fy - 16 - ((f + i * 3) % 3), 2, 3, (f + i) % 3 ? '#ffb030' : '#ffe070'); R(x + 9, fy - 20, 5, 2, '#c88a3c'); R(x + 16, fy - 20, 5, 2, '#d8a050'); } else R(x + 9, fy - 12, 12, 2, '#5a2a1a'); }
    if (work || M.lit) lampAt(x + 15, fy - 15, '#ff9a40', 30);
    R(x + 30, fy - 30, 1, 30, '#8a5a34'); R(x + 28, fy - 34, 6, 5, '#b8844a');
    slot('staff', 'stand', x + 34, { dir: -1, st: 'bake', outfit: 'baker' });
    // Teigtisch, Brotregal an der Wand
    const tx0 = x + 41, tw = w - 44; shelf(tx0 + 1, fy - 29, tw - 2, 14, 'bread', '#9a8a7a'); slot('staff', 'stand', tx0 + (tw >> 1), { st: 'bake', outfit: 'baker' }); slot('staff', 'back', x + 15, { st: 'bake', outfit: 'baker' }); table(tx0, fy, tw, '#c8a468', 11);
    M.front.push(() => { R(tx0 + 2, fy - 13, 5, 2, '#f4e8c8'); R(tx0 + 3, fy - 14, 3, 1, '#f4e8c8'); R(tx0 + 9, fy - 12, 6, 1, '#b8844a'); R(tx0 + 8, fy - 12, 1, 1, '#7a5430'); R(tx0 + 15, fy - 12, 1, 1, '#7a5430'); if (!DRY) { P(tx0 + 8, fy - 13, '#fff'); P(tx0 + 13, fy - 13, '#fff'); } sack(tx0 + tw - 9, fy, '#e8dcc0'); });
    lamp(tx0 + (tw >> 1), 3);
  },
  baeckerei() { stdShop({ wall: '#f2dcae', style: 'stripe', c2: '#ecd09a', floor: '#d8c8a0', goods: ['bread', 'jars', 'bread'], glass: ['#c88a3c', '#f6d2e0', '#8a5a3a', '#f0e4c6', '#d8a050'], sign: 'FRESH', outfit: 'apron', cc: '#b8844a', extra: (x, y, w, fy) => { const bx = x + w - 22; R(bx, fy - 8, 6, 8, '#b08a54'); R(bx + 1, fy - 13, 1, 6, '#d8a050'); R(bx + 3, fy - 14, 1, 7, '#c88a3c'); R(bx + 4, fy - 12, 1, 5, '#d8a050'); } }); },
  kuehlraum() { stdWork({ wall: '#dfe8ea', style: 'tile', c2: '#c4d2d6', floor: '#a8b0b4', win: 0, fn: (x, y, w, fy) => { R(x + 3, y + 10, w - 6, 1, '#8a8c92'); for (let i = x + 6, k = 0; i < x + w - 8; i += 7, k++) { R(i + 1, y + 11, 1, 2, '#8a8c92'); if (k % 3 === 2) { R(i - 1, y + 13, 5, 12, '#c8605a'); R(i, y + 14, 2, 9, '#e8a8a0'); R(i, y + 25, 3, 2, '#f2efe6'); } else { R(i, y + 13, 3, 9 + (k & 1) * 3, k & 1 ? '#a8402c' : '#8a3020'); P(i + 1, y + 14, '#c86a50'); } }
    const tx0 = x + (w >> 1) - 9; slot('staff', 'stand', tx0 + 9, { st: 'work', outfit: 'apron' }); table(tx0, fy, 18, '#c8a468', 11); M.front.push(() => { R(tx0 + 3, fy - 13, 6, 2, '#c8605a'); R(tx0 + 11, fy - 13, 1, 2, '#c4ccd4'); R(tx0 + 12, fy - 14, 3, 1, '#4a3020'); }); crate(x + 3, fy, 10, 8, '#c4ccd4'); crate(x + w - 14, fy, 11, 9, '#c4ccd4'); slot('staff', 'back', x + w - 9, { st: 'work', outfit: 'apron' }); } }); },
  metzgerei() { stdShop({ wall: '#f2f0e8', style: 'tile', c2: '#d8d8d0', floor: '#c8c0b0', goods: ['cans', 'jars'], glass: ['#c8605a', '#a8402c', '#e8a8a0', '#f2efe6'], sign: 'MEAT', outfit: 'apron', cc: '#e8e6dc', lamp: 3, extra: (x, y, w, fy) => { R(x + 4, y + 14, 30, 1, '#8a8c92'); for (let i = x + 6; i < x + 32; i += 5) R(i, y + 15, 2, 6 + (i % 3), '#a8402c'); } }); },
  gemischt() { stdShop({ wall: '#e0c898', style: 'wood', c2: '#ccb480', goods: ['goods', 'jars', 'cans', 'bottles'], sign: 'STORE', cc: '#9a6a3a', glass: ['#e0509a', '#f0c82c', '#5de870', '#c8302c'], extra: (x, y, w, fy) => { barrel(x + w - 26, fy); R(x + w - 25, fy - 12, 1, 3, '#d8a430'); R(x + w - 23, fy - 13, 1, 4, '#d8a430'); } }); },
  kiosk() { stdShop({ wall: '#d8e0c8', style: 'stripe', c2: '#c8d2b4', goods: ['books', 'goods'], sign: 'NEWS', cc: '#3c7a6a', glass: ['#e0509a', '#f0c82c', '#3fd8f0', '#c8302c'], sh: 28 }); },
  supermarkt() { stdShop({ wall: '#f0ece0', style: 'plain', floor: '#d8d8d0', goods: ['cans', 'goods', 'bottles', 'goods', 'jars'], cc: '#c8302c', lamp: 3, wood: '#a8aab0', extra: (x, y, w, fy) => { if (!DRY) for (let i = x + 4; i < x + w - 50; i += 19) { R(i + 2, fy - 38, 11, 6, '#f0c82c'); txt('-' + (10 + ((i * 7) % 4) * 10), i + 3, fy - 37, '#c8302c'); } } }); },
  lager() { stdWork({ wall: '#c8c0b0', style: 'brick', c2: '#b4ac9c', fn: (x, y, w, fy) => { crate(x + 3, fy, 12, 10); crate(x + 4, fy - 10, 10, 8, '#c49a64'); crate(x + 16, fy, 10, 8, '#9a7444'); shelf(x + w - 20, fy, 18, 30, 'boxes', '#8a8c92'); R(x + 28, fy - 3, 12, 3, '#b08a54'); crate(x + 29, fy - 3, 10, 9, '#c49a64'); slot('staff', 'back', x + w - 11, { st: 'work' }); slot('staff', 'stand', x + 30, { st: 'work', dir: 1 }); } }); },
  baumarkt() { stdShop({ wall: '#d8d0b8', style: 'brick', c2: '#c8c0a8', floor: '#a8a090', goods: ['tools', 'paint', 'boxes', 'tools'], sign: 'TOOLS', cc: '#e07a2c', lamp: 3, extra: (x, y, w, fy) => { const lx = x + w - 28; R(lx, fy - 30, 1, 30, '#d8a430'); R(lx + 5, fy - 30, 1, 30, '#d8a430'); if (!DRY) for (let j = fy - 27; j < fy; j += 5) R(lx, j, 6, 1, '#d8a430'); } }); },
  moebelhaus() { const { x, y, w, fy } = M; wallp('#e8dcc0', 'stripe', '#dccca8'); floorC('#c8a468'); const dx = x + w - 14; door(dx, fy, M.open); lamp(x + 20, 2); lamp(x + w - 50, 1); rug(x + 4, fy, 40, '#7c1c30'); sofa(x + 6, fy, 3, '#6a7438', 'cust', { cush: '#f0e4c6', so: { st: 'shop' } }); R(x + 34, fy - 18, 6, 4, '#f0c82c'); if (!DRY) txt('99', x + 34, fy - 17, '#c8302c');
    R(x + 38, fy - 22, 1, 22, '#c8a040'); R(x + 35, fy - 27, 7, 5, '#f0e4c6'); armchair(x + 46, fy, '#b84a6a', 'cust', { st: 'shop' }); const bx = x + 62; if (dx - bx > 46) { M.beds = 1; bed(bx, fy, 28, 2, '#22305a', 1, { roles: 'none' }); wardrobe(bx + 31, fy, 14, 30, '#6a3e22'); } else if (dx - bx > 16) wardrobe(bx, fy, 14, 30, '#6a3e22');
    const cx = dx - 24; if (cx > x + 60) { slot('staff', 'stand', cx + 8, { st: 'serve' }); counter(cx, fy, 20, '#6a3e22', { reg: 1 }); } else slot('staff', 'stand', dx - 5, { st: 'serve', dir: -1 }); slot('staff', 'stand', x + 43, { st: 'serve', dir: -1 }); slot('cust', 'stand', dx + 3, { dir: -1, st: 'shop' }); picture(x + 8, y + 8, 9, 7, 6); picture(x + 50, y + 10, 7, 6, 1); },
  videothek() { stdShop({ wall: '#2a2444', style: 'diamond', c2: '#3a3260', floor: '#5a2a4a', goods: ['tapes', 'tapes', 'tapes'], cc: '#22305a', wood: '#3a3c44', glass: ['#f0c82c', '#c8302c', '#f2efe6'], extra: (x, y, w, fy) => { neon('VIDEO', x + w - 62, y + 5, '#ff4fa6'); const tx0 = x + w - 26; R(tx0, y + 16, 10, 8, '#3a3c44'); screen(tx0 + 1, y + 17, 8, 6, true, 5); lampAt(tx0 + 5, y + 20, '#a8c8ff', 16); poster(x + 4, y + 3, 5); poster(x + 22, y + 3, 0); } }); },
  grossmarkt() { stdWork({ wall: '#c4c8c0', style: 'plain', fn: (x, y, w, fy) => { const cs = ['#e07a2c', '#c8302c', '#2e8a44', '#f0c82c']; for (let i = 0; i < 4 && x + 4 + i * 16 < x + w - 60; i++) { R(x + 3 + i * 16, fy - 2, 14, 2, '#b08a54'); for (let j = 0; j < 2 + (i & 1); j++) { crate(x + 4 + i * 16, fy - 2 - j * 8, 12, 8, '#c49a64'); R(x + 5 + i * 16, fy - 9 - j * 8, 10, 2, cs[(i + j) % 4]); } }
    const fx = x + w - 54; R(fx, fy - 14, 14, 10, '#f0c82c'); R(fx + 2, fy - 22, 9, 8, '#3a3c44'); R(fx + 3, fy - 21, 7, 6, '#cfe4ea'); R(fx + 14, fy - 24, 2, 23, '#4a4c54'); R(fx + 16, fy - 6, 9, 1, '#4a4c54'); R(fx + 2, fy - 4, 4, 4, '#1e1c22'); R(fx + 9, fy - 4, 4, 4, '#1e1c22'); crate(fx + 17, fy - 7, 8, 7); slot('staff', 'stand', fx - 6, { st: 'work', dir: 1 }); R(x + 6, y + 6, 34, 9, '#f2efe6'); if (!DRY) { txt('FRUIT', x + 8, y + 8, '#2e8a44'); R(x + 30, y + 8, 3, 3, '#e07a2c'); R(x + 34, y + 9, 4, 3, '#f0c82c'); }
    shelf(x + w - 24, fy, 22, 36, 'boxes', '#8a8c92'); slot('staff', 'back', x + w - 13, { st: 'work' }); slot('staff', 'stand', x + 40, { st: 'work' }); slot('staff', 'stand', x + 70, { st: 'work', dir: -1 }); slot('staff', 'stand', x + 24, { st: 'work' }); slot('staff', 'stand', x + 56, { st: 'work' }); slot('cust', 'stand', x + 9, { st: 'shop', dir: 1 }); } }); },
  imbiss() { const { x, y, w, fy } = M; wallp('#f0dc9a', 'tile', '#e0c880'); floorC('#b8a890'); const dx = x + w - 14; door(dx, fy, M.open); lamp(x + (w >> 1), 3); board(x + 4, y + 4, 30, 14, 'FRIES'); const cw = Math.min(38, dx - x - 8); R(x + 3, fy - 24, 12, 2, '#8a8c92'); R(x + 5, fy - 22, 8, 8, '#c4ccd4'); if (!DRY && (M.lit || M.open)) { const f = blink(3) % 3; P(x + 7 + f, fy - 27 - f, 'rgba(255,255,255,.7)'); P(x + 10 - f, fy - 29, 'rgba(255,255,255,.4)'); }
    slot('staff', 'stand', x + 16, { st: 'serve', outfit: 'apron' }); counter(x + 2, fy, cw, '#c8302c', { reg: 1, top: '#f2efe6', glass: ['#d8a430', '#c8605a', '#f0c82c'], gw: 14 }); const sx = x + cw + 8; if (dx - sx > 6) { slot('cust', 'stand', sx, { dir: -1, st: 'eat' }); } slot('cust', 'stand', dx + 3, { dir: -1, st: 'wait' }); slot('cust', 'stand', dx + 10, { dir: -1, st: 'wait' }); },
  eisdiele() { const { x, y, w, fy } = M; wallp('#f6d8e0', 'stripe', '#bfe4d4'); floorC('#f2efe6'); if (!DRY) for (let i = x; i < x + w; i += 4) P(i, fy, '#e9a8b6'); const dx = x + w - 14; door(dx, fy, M.open); lamp(x + 16, 1); lamp(x + w - 36, 1); const cw = 34; shelf(x + 4, fy - 14, cw - 6, 16, 'ice', '#f2efe6'); R(x + 8, y + 4, 9, 4, '#e8c890'); R(x + 10, y + 8, 5, 3, '#e8c890'); R(x + 11, y + 11, 3, 2, '#e8c890'); R(x + 8, y + 1, 4, 4, '#f6d2e0'); R(x + 12, y + 2, 4, 3, '#bfe4c8'); R(x + 10, y, 4, 3, '#fff8e0');
    slot('staff', 'stand', x + 10, { st: 'serve', outfit: 'apron' }); slot('staff', 'stand', x + 26, { st: 'serve', outfit: 'apron' }); counter(x + 2, fy, cw, '#8fd0b0', { reg: 1, top: '#f2efe6', glass: ['#f6d2e0', '#fff8e0', '#8a5a3a', '#bfe4c8', '#f0c82c'], gw: 20 });
    const ice = (tx0, ty) => { R(tx0 - 3, ty - 3, 2, 3, '#e8c890'); R(tx0 - 3, ty - 5, 2, 2, '#f6d2e0'); R(tx0 + 2, ty - 3, 2, 3, '#e8c890'); R(tx0 + 2, ty - 5, 2, 2, '#bfe4c8'); }; let bx = x + cw + 14; while (bx + 9 < dx - 1) { bistro(bx, fy, '#f2efe6', 'cust', 'eat', ice); bx += 24; } slot('cust', 'stand', dx + 4, { dir: -1, st: 'wait' }); },
  waschsalon() { const { x, y, w, fy } = M; wallp('#cfe4ea', 'tile', '#b8d2da'); floorC('#d8d8d0'); const dx = x + w - 14; door(dx, fy, M.open); lamp(x + (w >> 1), 3); const busy = N('cust') > 0; let i = 0; for (let mx = x + 3; mx + 11 < dx - 14; mx += 12, i++) { washer(mx, fy, busy && i % 2 === 0); box(mx, fy - 26, 11, 12, '#d8d6cc', '#8a8c92'); R(mx + 2, fy - 24, 7, 7, '#5a5c64'); R(mx + 3, fy - 23, 5, 5, busy && i % 3 === 1 ? '#f0c8a0' : '#3a4a56'); if (i < 3) slot('cust', 'back', mx + 5, { st: 'wash' }); }
    neon('WASH', x + 5, y + 5, '#3fd8f0'); R(dx - 12, fy - 20, 9, 14, '#e07a2c'); R(dx - 11, fy - 19, 7, 5, '#f2efe6'); P(dx - 8, fy - 10, '#1e1c22'); slot('staff', 'stand', dx - 15, { st: 'work', dir: -1 }); slot('cust', 'stand', dx + 4, { dir: -1, st: 'wait' }); },
  cafe() { const { x, y, w, fy } = M; wallp('#e8d4b0', 'plain'); wains('#7a5234', 12); floorC('#f2efe6'); if (!DRY) for (let i = x; i < x + w; i += 4) P(i, fy, '#3a3c44'); const dx = x + w - 14; door(dx, fy, M.open); const cw = 36; shelf(x + 4, fy - 15, cw - 6, 18, 'bottles', '#6a3e22'); board(x + 8, y + 4, 21, 9, 'CAFE');
    slot('staff', 'stand', x + 10, { st: 'serve', outfit: 'apron' }); slot('staff', 'stand', x + 24, { st: 'serve', outfit: 'apron' }); counter(x + 2, fy, cw, '#6a3e22', { reg: 1, glass: ['#f6d2e0', '#8a5a3a', '#f0e4c6', '#c8302c'], gw: 14, on: () => { R(x + 19, fy - 19, 7, 8, '#c4ccd4'); R(x + 20, fy - 21, 5, 2, '#8a8c92'); P(x + 21, fy - 14, '#1e1c22'); P(x + 23, fy - 14, '#1e1c22'); R(x + 20, fy - 12, 2, 1, '#f2efe6'); if (!DRY && blink(2) & 1) P(x + 22, fy - 23, 'rgba(255,255,255,.6)'); } });
    let bx = x + cw + 14, k = 0; while (bx + 9 < dx - 1) { bistro(bx, fy, '#4a3020', 'cust', k & 1 ? 'eat' : 'guest', cup()); if (k === 0) lamp(bx, 4); if (k === 1) { win(bx - 7, y + 20, 14, 11, '#c8302c', 'cafe'); } bx += 24; k++; } slot('staff', 'stand', x + cw + 6, { st: 'serve', outfit: 'apron' }); slot('cust', 'stand', dx + 4, { dir: -1, st: 'wait' }); plant(dx - 4, fy, 1); },
  wirtshaus() { const { x, y, w, fy } = M; wallp('#d8c090', 'plain'); wains('#5a3a22', 16); floorC('#7a5234'); const dx = x + w - 14; door(dx, fy, M.open); const cw = 40; lamp(x + 20, 4); shelf(x + 4, fy - 16, cw - 8, 20, 'bottles', '#4a2a16');
    slot('staff', 'stand', x + 9, { st: 'serve', outfit: 'apron' }); slot('staff', 'stand', x + 22, { st: 'serve' }); counter(x + 2, fy, cw, '#5a3a22', { top: '#8a5a34', h: 12, on: () => { for (const i of [14, 18, 22]) { R(x + i, fy - 17, 1, 5, '#c8a040'); R(x + i - 1, fy - 18, 3, 1, '#c8a040'); } R(x + 28, fy - 15, 3, 3, '#f0c82c'); R(x + 28, fy - 16, 3, 1, '#fff'); } });
    for (const i of [cw + 7, cw + 16]) { if (x + i > dx - 30) break; R(x + i - 2, fy - 8, 5, 1, '#8a5a34'); R(x + i, fy - 7, 1, 7, '#4a4c54'); slot('cust', 'sitS', x + i, { dir: -1, st: 'drink', y: fy - 4 }); }
    const beer = (tx0, ty) => { R(tx0 - 3, ty - 3, 2, 3, '#f0c82c'); P(tx0 - 3, ty - 4, '#fff'); R(tx0 + 2, ty - 3, 2, 3, '#f0c82c'); P(tx0 + 2, ty - 4, '#fff'); }; let bx = x + cw + 34, k = 0; while (bx + 9 < dx - 1) { bistro(bx, fy, '#4a2a16', 'cust', k ? 'guest' : 'eat', beer); if (k === 0) lamp(bx, 4); bx += 24; k++; }
    // Musikbox und Geweih
    const jx = dx - 13; if (jx > x + cw + 50) { R(jx, fy - 20, 11, 20, '#7c1c30'); R(jx + 1, fy - 22, 9, 2, '#7c1c30'); R(jx + 2, fy - 19, 7, 6, '#f0c82c'); if (!DRY) { const f = blink(3); for (let i = 0; i < 3; i++) P(jx + 3 + i * 2, fy - 17, ['#ff4fa6', '#3fd8f0', '#5de870'][(i + f) % 3]); } R(jx + 2, fy - 11, 7, 8, '#3a2a1a'); lampAt(jx + 5, fy - 16, '#ffc060', 14); }
    R(x + cw + 12, y + 8, 1, 3, '#e8dcc0'); R(x + cw + 18, y + 8, 1, 3, '#e8dcc0'); R(x + cw + 11, y + 6, 2, 2, '#e8dcc0'); R(x + cw + 18, y + 6, 2, 2, '#e8dcc0'); R(x + cw + 13, y + 11, 5, 3, '#8a5a34'); R(x + cw + 28, y + 6, 7, 7, '#2a4a3a'); R(x + cw + 30, y + 8, 3, 3, '#c8302c'); P(x + cw + 31, y + 9, '#f0c82c'); slot('cust', 'stand', dx + 4, { dir: -1, st: 'guest' }); },
  foyer() { const { x, y, w, fy } = M; wallp('#7c1c30', 'diamond', '#9a2a40'); floorC('#5a2a3a'); door(x + 2, fy, M.open); lamp(x + (w >> 1), 2); poster(x + 18, y + 6, 5); if (w > 44) poster(x + 31, y + 6, 0); const cx = x + w - 26; R(cx + 3, fy - 28, 12, 17, '#c8302c'); R(cx + 4, fy - 27, 10, 11, '#fff8d0'); if (!DRY) { const r = rnd(5); for (let i = 0; i < 16; i++) P(cx + 5 + r() * 8, fy - 20 + r() * 4 - (blink(4, i) % 5 === 0 ? 2 : 0), '#f0c82c'); } R(cx + 3, fy - 29, 12, 2, '#f0c82c');
    slot('staff', 'stand', cx + 20, { st: 'serve' }); counter(cx, fy, 25, '#c8a040', { reg: 1, top: '#7c1c30' }); slot('cust', 'stand', x + 18, { dir: 1, st: 'wait' }); slot('cust', 'stand', cx - 5, { dir: 1, st: 'wait' }); },
  kinosaal() { const { x, y, w, fy } = M; R(x, y, w, M.h, '#2a1c2c'); if (!DRY) for (let i = x + 3; i < x + w; i += 9) R(i, y, 1, M.h, '#34243a'); floorC('#4a1c2a'); const on = N('cust') > 0 || M.open, sx = x + 11, sw = w - 22, sy = y + 6, shh = 23;
    R(sx - 2, sy - 2, sw + 4, shh + 4, '#16101a'); R(sx, sy, sw, shh, on ? '#d8d4cc' : '#8a8690');
    if (on && !DRY) { const f = blink(0.22) % 3, m = blink(3);
      if (f === 0) { for (let j = 0; j < shh; j++) R(sx, sy + j, sw, 1, mix('#3a2a6a', '#ff9a4a', Math.min(1, j / 15))); R(sx + (sw >> 1) - 5, sy + 8, 10, 8, '#ffe070'); R(sx + (sw >> 1) - 4, sy + 7, 8, 1, '#ffe070'); R(sx, sy + 16, sw, shh - 16, '#2a1a3a'); for (let i = 0; i < sw; i += 7) R(sx + i, sy + 15 - (i * 3) % 4, 5, 2, '#2a1a3a'); const cx0 = sx + 4 + (m % (sw - 22)); R(cx0, sy + 18, 13, 3, '#c8302c'); R(cx0 + 3, sy + 16, 6, 2, '#c8302c'); P(cx0 + 2, sy + 21, '#111'); P(cx0 + 10, sy + 21, '#111'); }
      else if (f === 1) { R(sx, sy, sw, shh, '#0e1230'); const r = rnd(11); for (let i = 0; i < 26; i++) P(sx + r() * sw, sy + r() * shh, '#fff'); R(sx + sw - 20, sy + 4, 9, 9, '#c8a878'); R(sx + sw - 18, sy + 6, 3, 2, '#a88858'); const rx0 = sx + 6 + (m % 20); R(rx0, sy + 11, 12, 4, '#c4ccd4'); R(rx0 + 12, sy + 12, 3, 2, '#c8302c'); R(rx0 - 3 - (m & 1), sy + 12, 3, 2, '#ffb030'); R(rx0 + 4, sy + 9, 4, 2, '#3fd8f0'); }
      else { R(sx, sy, sw, shh, '#c89a8a'); R(sx, sy + 15, sw, 8, '#7a5a6a'); const hx0 = sx + (sw >> 1); R(hx0 - 13, sy + 5, 10, 12, '#eab890'); R(hx0 - 14, sy + 3, 12, 4, '#6a4424'); R(hx0 - 14, sy + 5, 2, 10, '#6a4424'); P(hx0 - 6, sy + 10, '#2a1c18'); R(hx0 + 3, sy + 4, 10, 13, '#d09a6c'); R(hx0 + 3, sy + 2, 11, 4, '#1c1a20'); P(hx0 + 5, sy + 9, '#2a1c18'); R(hx0 - 13, sy + 17, 11, 6, '#c8302c'); R(hx0 + 2, sy + 17, 12, 6, '#22305a'); if (m % 6 < 3) { P(hx0 - 1, sy + 4, '#e0509a'); P(hx0, sy + 3, '#e0509a'); P(hx0 + 1, sy + 4, '#e0509a'); P(hx0, sy + 5, '#e0509a'); } }
      if (m & 1) R(sx, sy + (m * 5) % shh, sw, 1, 'rgba(255,255,255,.12)'); }
    for (const cx0 of [sx - 8, sx + sw + 2]) { R(cx0, y + 2, 6, shh + 9, '#7c1c30'); R(cx0 + 1, y + 2, 1, shh + 9, '#9a2a40'); R(cx0 + 4, y + 2, 1, shh + 9, '#5a1424'); } R(sx - 8, y + 1, sw + 16, 3, '#9a2a40'); if (!DRY) for (let i = sx - 8; i < sx + sw + 8; i += 4) P(i + 2, y + 4, '#9a2a40');
    if (on) lampAt(x + (w >> 1), sy + 12, '#c8d8ff', 50);
    const n = Math.max(2, ((w - 14) / 11) | 0), x0 = x + ((w - n * 11) >> 1) + 5; for (let i = 0; i < n; i++) { const c = x0 + i * 11; if (i < n - 1 || n < 4) slot('cust', 'back', c, { st: 'film', y: fy + 2 }); else slot('staff|cust', 'stand', c, { st: 'work', dir: -1 }); }
    M.front.push(() => { for (let i = 0; i < n - (n < 4 ? 0 : 1); i++) { const c = x0 + i * 11; R(c - 5, fy - 9, 10, 9, '#a82030'); R(c - 5, fy - 10, 10, 1, '#c84a54'); R(c - 5, fy - 9, 1, 9, '#7a1422'); R(c + 4, fy - 9, 1, 9, '#7a1422'); R(c - 3, fy - 7, 6, 1, '#b83040'); } });
    M.dim = 0.3; M.prio = 1; },
  disco() { const { x, y, w, fy } = M; R(x, y, w, M.h, '#1c1430'); if (!DRY) { const r = rnd(9); for (let i = 0; i < 26; i++) P(x + r() * w, y + r() * 30, ['#ff4fa6', '#3fd8f0', '#f2ee40'][i % 3]); } const f = blink(2.5), on = M.open || N('cust') > 0;
    if (!DRY) for (let i = x + 44, k = 0; i < x + w - 30; i += 6, k++) { R(i, fy, 6, 2, on ? ['#ff4fa6', '#3fd8f0', '#f2ee40', '#5de870'][(k + f) % 4] : '#3a2a4a'); } else R(0, 0, 0, 0, '');
    const bx = x + (w >> 1) + 8; R(bx, y, 1, 5, '#8a8c92'); R(bx - 3, y + 5, 7, 7, '#c4ccd4'); if (!DRY) { for (let i = 0; i < 4; i++) P(bx - 2 + (i * 2 + f) % 6, y + 6 + (i * 3 + f) % 5, '#fff'); R(bx - 3, y + 8, 7, 1, '#8a8c92'); if (on) { g.save(); g.globalAlpha = 0.13; const cs = ['#ff4fa6', '#3fd8f0', '#f2ee40']; for (let i = 0; i < 3; i++) { g.fillStyle = cs[(i + f) % 3]; g.beginPath(); g.moveTo(bx, y + 9); const tx0 = x + 46 + ((i * 37 + f * 11) % Math.max(10, w - 90)); g.lineTo(tx0, fy); g.lineTo(tx0 + 16, fy); g.closePath(); g.fill(); } g.restore(); } }
    if (on) { lampAt(bx, y + 9, '#ff80d0', 40); lampAt(x + 20, fy - 18, '#80d0ff', 26); }
    // DJ-Pult mit Boxen
    R(x + 2, fy - 26, 9, 26, '#16141c'); R(x + 3, fy - 24, 7, 7, '#3a3c44'); R(x + 3, fy - 14, 7, 11, '#3a3c44'); P(x + 6, fy - 21, '#8a8c92'); R(x + 5, fy - 10, 3, 3, '#8a8c92'); slot('staff', 'stand', x + 22, { st: 'work', dir: 1 }); counter(x + 12, fy, 22, '#2a2444', { top: '#3a3c44', h: 12, on: () => { R(x + 14, fy - 14, 7, 2, '#16141c'); R(x + 24, fy - 14, 7, 2, '#16141c'); P(x + 17, fy - 14, '#c8302c'); P(x + 27, fy - 14, '#c8302c'); R(x + 21, fy - 16, 3, 1, '#5de870'); } });
    for (let i = x + 48, k = 0; i < x + w - 34; i += 11, k++) slot('cust', 'dance', i, { st: 'dance', dir: k & 1 ? -1 : 1 });
    const cx = x + w - 30; shelf(cx + 2, fy - 16, 24, 16, 'bottles', '#2a2444'); slot('staff', 'stand', cx + 9, { st: 'serve' }); slot('staff', 'stand', cx + 20, { st: 'serve' }); counter(cx, fy, 28, '#4a2a6a', { top: '#ff4fa6', h: 12 }); neon('BAR', cx + 8, y + 6, '#3fd8f0'); M.dim = 0.26; },
  bowling() { const { x, y, w, fy } = M; wallp('#e0c890', 'stripe', '#d8b870'); floorC('#e8c888'); const dx = x + 2; door(dx, fy, M.open); lamp(x + 30, 1); lamp(x + w - 40, 3);
    shelf(x + 17, fy - 15, 22, 16, 'goods', '#8a5a34'); slot('staff', 'stand', x + 26, { st: 'serve' }); counter(x + 16, fy, 26, '#c8642a', { reg: 1 }); bench(x + 46, fy, 22, '#c8302c', 'cust', 'fun'); const lx = x + 74;
    R(lx, fy - 2, x + w - lx - 2, 2, '#f0d8a0'); R(lx, fy - 2, 1, 2, '#c8302c'); if (!DRY) for (let i = lx + 12; i < x + w - 14; i += 12) P(i, fy - 1, '#c8a868'); const px0 = x + w - 12; R(px0 - 2, fy - 16, 12, 14, '#2a2420'); for (let i = 0; i < 4; i++) { R(px0 + i * 2 + (i & 1), fy - 7 - (i & 1) * 2, 1, 5, '#f2efe6'); P(px0 + i * 2 + (i & 1), fy - 6 - (i & 1) * 2, '#c8302c'); }
    R(lx - 3, fy - 5, 5, 5, '#3a3c44'); R(lx - 2, fy - 7, 3, 3, '#2c58b0'); const play = N('cust') > 0; if (play && !DRY) { const bx = lx + 12 + (blink(6) % 12) * ((x + w - lx - 30) / 12); R(bx, fy - 5, 3, 3, '#7c1c30'); P(bx + 1, fy - 5, '#c86a80'); } R(x + w - 44, y + 4, 40, 9, '#16141c'); if (!DRY) txt(play ? 'STRIKE!' : 'BOWLING', x + w - 42, y + 6, blink(2) & 1 ? '#f2ee40' : '#ff4fa6');
    slot('cust', 'stand', lx + 5, { dir: 1, st: 'fun' }); slot('cust', 'stand', dx + 14, { st: 'wait' }); slot('staff', 'stand', x + w - 22, { st: 'work', dir: 1, y: fy - 2 }); },
  spielhalle() { const { x, y, w, fy } = M; R(x, y, w, M.h, '#241c3c'); if (!DRY) { const r = rnd(4); for (let i = 0; i < 30; i++) { const a = x + r() * (w - 3), b = y + 3 + r() * (M.h - 8); R(a, b, 2, 1, ['#ff4fa6', '#3fd8f0', '#f2ee40', '#5de870'][i % 4]); } } R(x, fy - 2, w, 2, '#16141c'); floorC('#3a2a5a'); door(x + w - 14, fy, M.open); neon('ARCADE', x + (w >> 1) - 12, y + 5, '#f2ee40'); const cs = ['#c8302c', '#2c58b0', '#2e8a44', '#7a4ab0', '#e07a2c', '#22305a', '#b84a6a']; const on = M.open || N('cust') > 0; let k = 0;
    for (let ax = x + 30; ax + 10 < x + w - 18; ax += 13, k++) { arcade(ax, fy, cs[k % cs.length], k * 3, on); slot('cust', 'back', ax + 5, { st: 'fun' }); }
    R(x + 3, fy - 30, 20, 12, '#3a3c44'); R(x + 4, fy - 29, 18, 10, '#5a5c64'); if (!DRY) txt('COIN', x + 6, fy - 27, '#f0c82c'); slot('staff', 'stand', x + 12, { st: 'serve' }); counter(x + 2, fy, 22, '#4a2a6a', { reg: 1, top: '#3fd8f0' }); slot('staff', 'stand', x + 27, { st: 'work' }); M.dim = 0.2; },
  rollschuh() { const { x, y, w, fy } = M; wallp('#f0c8d8', 'stripe', '#bfe0f0'); R(x, fy - 2, w, 2, '#e8d0a0'); floorC('#f0dca8'); door(x + 2, fy, M.open); if (!DRY) for (let i = x + 4, k = 0; i < x + w - 4; i += 7, k++) { R(i, y + 2, 5, 1, '#8a8c92'); R(i + 1, y + 3, 3, 3, ['#c8302c', '#f0c82c', '#3fd8f0', '#5de870'][k % 4]); P(i + 2, y + 6, ['#c8302c', '#f0c82c', '#3fd8f0', '#5de870'][k % 4]); }
    const bx = x + (w >> 1) + 14; R(bx, y, 1, 9, '#8a8c92'); R(bx - 2, y + 9, 5, 5, '#c4ccd4'); if (!DRY) P(bx - 1 + blink(3) % 3, y + 10 + blink(2) % 3, '#fff'); lampAt(bx, y + 11, '#ffd0f0', 40);
    shelf(x + 18, fy - 15, 22, 16, 'toys', '#8a5a34'); slot('staff', 'stand', x + 26, { st: 'serve' }); counter(x + 16, fy, 26, '#3fa8c8', { reg: 1, top: '#f2efe6' }); R(x + 46, fy - 12, w - 50, 1, '#c8302c'); if (!DRY) for (let i = x + 46; i < x + w - 3; i += 10) R(i, fy - 12, 1, 12, '#c8a8a8');
    for (let i = x + 54, k = 0; i < x + w - 8; i += 13, k++) slot('cust', 'dance', i, { st: 'fun', dir: k & 1 ? -1 : 1 }); slot('staff', 'stand', x + w - 8, { st: 'work', dir: -1 }); },
  tankshop() { stdShop({ wall: '#e8e4d8', style: 'plain', floor: '#b8b4a8', goods: ['cans', 'bottles', 'goods'], sign: 'GAS', cc: '#c8302c', lamp: 3, glass: ['#f0c82c', '#c8302c', '#3fd8f0'] }); },
  garage() {   // v: car | taxi | van | tractor | fire | sale
    const { x, y, w, fy } = M, v = M.v || 'car'; wallp(v === 'sale' ? '#e8e4d8' : '#b8b0a0', v === 'sale' ? 'plain' : 'brick', v === 'sale' ? null : '#a8a090'); floorC(v === 'sale' ? '#d8d8d0' : '#8a8880'); lamp(x + (w >> 2), 3); lamp(x + ((w * 3) >> 2), 3);
    if (v === 'sale') { car(x + 4, fy, '#c8302c', null, 1.2); R(x + 20, fy - 29, 14, 7, '#f0c82c'); if (!DRY) txt('NEW', x + 21, fy - 28, '#c8302c'); car(x + 56, fy, '#2c58b0', null, 1.2); if (!DRY) for (let i = x + 4, k = 0; i < x + w - 40; i += 6, k++) { P(i, y + 3 + (k & 1), '#8a8c92'); R(i + 1, y + 4, 3, 3, ['#c8302c', '#f0c82c', '#2c58b0'][k % 3]); } const dx0 = x + w - 30; desk(dx0 + 6, fy, 18, '#6a3e22', 'staff', 1, { st: 'serve' }); M.front.push(() => { R(dx0 + 9, fy - 13, 4, 3, '#c8302c'); R(dx0 + 16, fy - 12, 5, 2, '#f2efe6'); }); picture(dx0 + 8, y + 8, 9, 7, 4); slot('cust', 'stand', dx0 - 8, { dir: 1, st: 'shop' }); slot('cust', 'stand', x + 52, { dir: -1, st: 'shop' }); slot('staff', 'stand', dx0 - 18, { st: 'serve', dir: -1 }); plant(x + w - 5, fy, 1); return; }
    const cw = v === 'fire' ? 65 : v === 'van' ? 52 : v === 'tractor' ? 42 : 53, cx = x + 6, up = v === 'car' ? 10 : 0, col = v === 'taxi' ? '#f0c82c' : v === 'van' ? '#e8e0d0' : v === 'fire' ? '#c8302c' : v === 'tractor' ? '#2e8a44' : ['#2c58b0', '#7c1c30', '#6a7438', '#e07a2c'][M.seed & 3], rest = x + w - (cx + cw);
    if (v === 'car') lift(cx - 2, fy, cw + 4, up); car(cx, fy - up, col, v === 'car' ? null : v); if (v === 'car') { slot('staff', 'back', cx + 26, { st: 'work' }); }
    const tx0 = cx + cw + 8; if (rest > 44 && v !== 'fire') { toolwall(tx0, y + 8, Math.min(30, rest - 14), 12); const bw = Math.min(26, rest - 24); slot('staff', 'stand', tx0 + (bw >> 1), { st: 'work' }); table(tx0, fy, bw, '#8a6a44', 11); M.front.push(() => { R(tx0 + 2, fy - 14, 5, 3, '#c8302c'); R(tx0 + bw - 8, fy - 13, 6, 2, '#8a8c92'); R(tx0 + 3, fy - 6, bw - 6, 1, '#6a4a2a'); }); } else if (rest <= 44 && v !== 'fire') toolwall(cx + 8, y + 7, 28, 10);
    const ex = x + w - 11; if (rest > 13) for (let i = 0; i < 3; i++) { R(ex, fy - 4 - i * 4, 9, 4, '#1e1c22'); R(ex + 3, fy - 3 - i * 4, 3, 2, '#5a5c64'); } if (rest > 26) barrel(ex - 10, fy, v === 'fire' ? '#c8302c' : '#2c58b0');
    if (v === 'fire') { R(tx0 - 3, y, 2, M.h, '#c8a040'); for (let i = 0; i < 2; i++) { const lx = tx0 + 3 + i * 9; R(lx, y + 7, 6, 5, '#f0c82c'); R(lx - 1, y + 11, 8, 1, '#c8a020'); R(lx, y + 14, 6, 9, '#3a3430'); R(lx, y + 19, 6, 1, '#f0c82c'); } }
    const of = v === 'fire' ? 'fire' : null; slot('staff', 'stand', Math.min(x + w - 6, cx + cw + 4), { st: 'work', dir: -1, outfit: of }); slot('staff', 'stand', Math.min(x + w - 6, ex - 14), { st: 'work', outfit: of }); slot('cust', 'stand', cx + 4, { dir: 1, st: 'wait' }); slot('staff', 'stand', cx + 40, { st: 'work', outfit: of }); },
  buero() {   // v: taxi | bau | fire | sped | rathaus
    const { x, y, w, fy } = M, v = M.v || 'bau'; wallp(v === 'rathaus' ? '#c8b890' : '#d8ceb4', v === 'rathaus' ? 'diamond' : 'plain', v === 'rathaus' ? '#b8a880' : null); if (v === 'rathaus') wains('#6a4428', 14); floorC(v === 'rathaus' ? '#8a5a34' : '#a89878'); lamp(x + (w >> 1), v === 'rathaus' ? 2 : 1);
    if (v === 'fire') { bed(x + 3, fy, 26, 1, '#c8302c', 1, { roles: 'nap' }); R(x + 34, y + 6, 7, 7, '#c8302c'); R(x + 36, y + 8, 3, 3, '#c8a040'); const tx0 = x + w - 22; if (tx0 > x + 34) { chair(tx0 - 3, fy, 1); slot('staff', 'sitS', tx0 - 3, { dir: 1, st: 'work', outfit: 'fire' }); table(tx0, fy, 12, '#9a6a3a', 9); M.front.push(() => cup('#c8302c')(tx0 + 6, fy - 9)); } slot('staff', 'stand', x + 34, { st: 'work', outfit: 'fire' }); return; }
    const dw = Math.min(22, w - 30), dx0 = x + w - dw - 5; desk(dx0, fy, dw, v === 'rathaus' ? '#6a3e22' : '#9a6a3a', 'staff', 1, { st: 'work' }); M.front.push(() => { R(dx0 + 3, fy - 13, 5, 3, '#3a3c44'); R(dx0 + 4, fy - 14, 3, 1, '#f2efe6'); R(dx0 + dw - 8, fy - 12, 4, 2, v === 'taxi' ? '#c8302c' : '#1e1c22'); R(dx0 + dw - 3, fy - 15, 1, 5, '#c8a040'); R(dx0 + dw - 4, fy - 17, 3, 2, '#3c8a5a'); });
    shelf(x + 3, fy, 16, 30, v === 'sped' ? 'boxes' : 'files', '#7a5430'); slot('staff', 'back', x + 11, { st: 'work' });
    if (v === 'rathaus') { R(x + 24, fy - 34, 1, 34, '#c8a040'); R(x + 25, fy - 33, 10, 7, '#3c8a8a'); R(x + 25, fy - 30, 10, 1, '#f0c82c'); R(x + 29, fy - 32, 2, 5, '#f0c82c'); picture(dx0 + 4, y + 6, 9, 11, 5); clock(x + 44, y + 9); slot('cust', 'stand', dx0 - 14, { dir: 1, st: 'wait' }); slot('staff', 'stand', x + 40, { st: 'work' }); rug(dx0 - 18, fy, 20, '#7c1c30'); }
    else { R(x + 24, y + 6, 22, 14, '#f2efe6'); R(x + 23, y + 5, 24, 1, '#7a5430'); if (v === 'bau') { R(x + 26, y + 8, 18, 10, '#3a6ab0'); if (!DRY) { R(x + 28, y + 10, 8, 6, '#3a6ab0'); for (const [a, b, c, d] of [[28, 10, 9, 1], [28, 15, 9, 1], [28, 10, 1, 6], [36, 10, 1, 6], [38, 12, 5, 1], [38, 12, 1, 4]]) R(x + a, y + b, c, d, '#dfeef8'); } } else { R(x + 25, y + 7, 20, 12, '#c4d8b0'); if (!DRY) { R(x + 27, y + 12, 16, 1, '#8a8c92'); R(x + 34, y + 8, 1, 10, '#8a8c92'); P(x + 30, y + 10, '#c8302c'); P(x + 39, y + 15, '#c8302c'); P(x + 36, y + 9, '#2c58b0'); } }
      if (v === 'taxi') { sofa(x + 22, fy, 2, '#6a7438', 'staff|cust', { so: { st: 'wait' } }); } else slot('staff', 'stand', x + 30, { st: 'work' }); slot('cust', 'stand', dx0 - 12, { dir: 1, st: 'wait' }); slot('staff', 'stand', x + 24, { st: 'work' }); }
  },
  archiv() { const { x, y, w, fy } = M; wallp('#a8a08c', 'plain'); floorC('#7a5a3a'); lamp(x + (w >> 1), 0); let sx = x + 3; while (sx + 16 < x + w - 16) { shelf(sx, fy, 15, 36, 'files', '#5a3a22'); sx += 16; } const lx = sx + 1; R(lx, fy - 30, 1, 30, '#b8844a'); R(lx + 5, fy - 30, 1, 30, '#b8844a'); if (!DRY) for (let j = fy - 27; j < fy; j += 5) R(lx, j, 6, 1, '#b8844a'); box(x + w - 13, fy - 14, 11, 14, '#4a4c54'); R(x + w - 9, fy - 9, 3, 3, '#c4ccd4'); P(x + w - 8, fy - 8, '#1e1c22'); crate(x + w - 12, fy - 14, 9, 6);
    if (!DRY) { R(x, y, 5, 1, '#d8d8d0'); P(x + 1, y + 1, '#d8d8d0'); P(x + 2, y + 2, '#d8d8d0'); P(x, y + 3, '#d8d8d0'); } slot('staff', 'back', x + 10, { st: 'work' }); slot('staff', 'stand', lx - 4, { st: 'work' }); },
  warte() { const { x, y, w, fy } = M; wallp('#dfe8dc', 'stripe', '#d2dfd0'); floorC('#c8c8b8'); door(x + 2, fy, M.open); lamp(x + 24, 1); lamp(x + w - 18, 1); const n = Math.max(2, Math.min(4, ((w - 46) / 9) | 0)); const bx = x + 17; R(bx, fy - 14, n * 9 + 1, 1, '#3c8a8a'); for (let i = 0; i < n; i++) { R(bx + i * 9, fy - 14, 8, 8, '#4aa0a0'); R(bx + i * 9, fy - 6, 8, 2, '#5ab8b8'); R(bx + i * 9 + 1, fy - 4, 1, 4, '#8a8c92'); R(bx + i * 9 + 6, fy - 4, 1, 4, '#8a8c92'); slot('cust', 'sitF', bx + i * 9 + 4, { st: 'wait' }); }
    poster(bx + 2, y + 5, 3); R(bx + 16, y + 6, 13, 9, '#3a3c44'); R(bx + 17, y + 7, 11, 7, '#4ab8d8'); if (!DRY) { const f = blink(1.5) % 8; R(bx + 18 + f, y + 9, 2, 1, '#f0a030'); P(bx + 17 + f, y + 9, '#f0a030'); R(bx + 26 - f, y + 11, 2, 1, '#e0509a'); R(bx + 18, y + 13, 9, 1, '#e8d8a0'); P(bx + 20, y + 12, '#3c8a4a'); P(bx + 20, y + 11, '#3c8a4a'); }
    const cx = x + w - 24; shelf(cx + 2, fy - 14, 18, 16, 'files', '#b8b0a0'); slot('staff', 'stand', cx + 10, { st: 'work', outfit: 'apron' }); counter(cx, fy, 22, '#f2efe6', { top: '#4aa0a0', on: () => { R(cx + 3, fy - 14, 5, 3, '#c8302c'); R(cx + 13, fy - 13, 5, 2, '#f2efe6'); } }); clock(cx + 11, y + 6); plant(cx - 5, fy, 1); slot('cust', 'stand', cx - 10, { dir: 1, st: 'wait' }); },
  behandlung() { const { x, y, w, fy } = M; wallp('#eef2ee', 'plain'); wains('#dfe8ea', 14); floorC('#c8d0d0'); lamp(x + (w >> 1), 3); const busy = N('patient') > 0;
    // Liege
    const lx = x + 4; R(lx, fy - 8, 26, 3, '#4aa0a0'); R(lx, fy - 8, 26, 1, '#6ac0c0'); R(lx + 1, fy - 5, 1, 5, '#8a8c92'); R(lx + 24, fy - 5, 1, 5, '#8a8c92'); R(lx, fy - 11, 7, 3, '#f2efe6'); R(lx + 5, fy - 8, 20, 1, '#f2efe6'); slot('patient', 'sitF', lx + 14, { st: 'treat', y: fy - 4 }); slot('doc|staff', 'stand', lx + 31, { dir: -1, st: 'doc', outfit: 'doc' }); R(lx + 19, y + 5, 10, 14, '#f8f8f0'); R(lx + 18, y + 4, 12, 1, '#5a5c64'); if (!DRY) { R(lx + 23, y + 6, 2, 2, '#e8a890'); R(lx + 22, y + 8, 4, 5, '#e8a890'); R(lx + 22, y + 13, 1, 5, '#e8a890'); R(lx + 25, y + 13, 1, 5, '#e8a890'); P(lx + 23, y + 10, '#c8302c'); R(lx + 21, y + 9, 1, 3, '#e8a890'); R(lx + 26, y + 9, 1, 3, '#e8a890'); }
    // Sehtafel, Medizinschrank, Waage, Skelett
    R(lx + 2, y + 5, 11, 15, '#f8f8f0'); R(lx + 1, y + 4, 13, 1, '#5a5c64'); if (!DRY) { txt('E', lx + 6, y + 6, '#1e1c22'); R(lx + 4, y + 12, 2, 2, '#1e1c22'); R(lx + 7, y + 12, 2, 2, '#1e1c22'); R(lx + 10, y + 12, 1, 2, '#1e1c22'); for (let i = 0; i < 5; i++) P(lx + 3 + i * 2, y + 16, '#1e1c22'); for (let i = 0; i < 9; i++) if (i % 3 !== 2) P(lx + 3 + i, y + 18, '#5a5c64'); }
    const sx = x + w - 34; if (sx > lx + 36) { R(sx + 4, y + 8, 5, 5, '#f2efe6'); P(sx + 5, y + 10, '#1e1c22'); P(sx + 7, y + 10, '#1e1c22'); R(sx + 5, y + 12, 3, 1, '#1e1c22'); R(sx + 6, y + 13, 1, 14, '#f2efe6'); for (let j = 0; j < 4; j++) R(sx + 3, y + 15 + j * 2, 7, 1, '#f2efe6'); R(sx + 2, y + 15, 1, 8, '#f2efe6'); R(sx + 10, y + 15, 1, 8, '#f2efe6'); R(sx + 4, y + 27, 5, 2, '#f2efe6'); R(sx + 4, y + 29, 1, 12, '#f2efe6'); R(sx + 8, y + 29, 1, 12, '#f2efe6'); R(sx + 6, y + 4, 1, 4, '#8a8c92'); R(sx + 4, fy - 1, 6, 1, '#8a8c92'); }
    const mx = x + w - 19; box(mx, fy - 34, 16, 34, '#f2efe6', '#8a8c92'); R(mx + 1, fy - 33, 14, 18, '#dfeef0'); R(mx + 8, fy - 33, 1, 18, '#8a8c92'); if (!DRY) { const r = rnd(8); for (let j = 0; j < 3; j++) { R(mx + 1, fy - 28 + j * 6, 14, 1, '#8a8c92'); for (let i = 0; i < 5; i++) { if (i === 2) continue; R(mx + 2 + i * 3, fy - 31 + j * 6, 2, 3, ['#c8302c', '#f2efe6', '#7a4e2c', '#3a6ad8', '#8fd0b0'][(r() * 5) | 0]); } } R(mx + 3, fy - 12, 10, 4, '#fff'); R(mx + 7, fy - 13, 2, 6, '#2e8a44'); R(mx + 5, fy - 11, 6, 2, '#2e8a44'); P(mx + 4, fy - 4, '#8a8c92'); P(mx + 11, fy - 4, '#8a8c92'); }
    if (busy && !DRY && blink(1) & 1) { P(lx + 22, fy - 22, '#c8302c'); }
    slot('staff', 'stand', mx - 5, { st: 'work', outfit: 'doc', dir: 1 }); slot('staff', 'stand', lx + 40, { st: 'work', outfit: 'doc' }); slot('staff', 'back', mx + 4, { st: 'work', outfit: 'doc' }); },
  wache() { const { x, y, w, fy } = M; wallp('#c8ccb8', 'plain'); wains('#5a6a5a', 13); floorC('#8a8470'); door(x + 2, fy, true); lamp(x + 30, 1); lamp(x + w - 24, 1);
    // Pinnwand: Steckbrief + Stadtplan
    const px0 = x + 18; R(px0, y + 5, 30, 16, '#b08a54'); R(px0 - 1, y + 4, 32, 1, '#6a4a2a'); R(px0 + 2, y + 7, 9, 12, '#f2efe6'); if (!DRY) { txt('?', px0 + 5, y + 8, '#c8302c'); R(px0 + 4, y + 14, 5, 3, '#4a4c54'); R(px0 + 3, y + 18, 7, 1, '#1e1c22'); } R(px0 + 13, y + 7, 15, 11, '#c4d8b0'); if (!DRY) { R(px0 + 14, y + 12, 13, 1, '#f2efe6'); R(px0 + 20, y + 8, 1, 9, '#f2efe6'); P(px0 + 17, y + 10, '#c8302c'); P(px0 + 24, y + 15, '#c8302c'); P(px0 + 23, y + 9, '#2c58b0'); }
    bench(x + 16, fy, 20, '#8a5a34', 'cust', 'wait');
    const dx0 = x + w - 62; if (dx0 >= x + 34) { desk(dx0, fy, 20, '#6a4a2a', 'staff', -1, { st: 'work', outfit: 'police' }); M.front.push(() => { R(dx0 + 3, fy - 14, 8, 4, '#3a3c44'); R(dx0 + 4, fy - 16, 6, 2, '#f2efe6'); R(dx0 + 13, fy - 12, 4, 2, '#1e1c22'); R(dx0 + 14, fy - 13, 2, 1, '#1e1c22'); }); }
    const cx = x + w - 30; box(cx, fy - 24, 11, 24, '#6a7468', '#3a4438'); for (let j = 0; j < 3; j++) { R(cx + 1, fy - 23 + j * 8, 9, 7, '#7a8478'); R(cx + 4, fy - 20 + j * 8, 3, 1, '#c4ccd4'); } R(cx + 1, fy - 29, 9, 5, '#3a3c44'); if (!DRY) { P(cx + 2, fy - 27, blink(2) & 1 ? '#5de870' : '#2a7a38'); R(cx + 4, fy - 28, 5, 3, '#1e1c22'); R(cx + 10, fy - 33, 1, 5, '#8a8c92'); }
    const kx = x + w - 17; R(kx, fy - 10, 14, 10, '#8a5a34'); R(kx, fy - 11, 14, 1, '#b8844a'); R(kx + 1, fy - 17, 5, 6, '#3a3c44'); R(kx + 2, fy - 14, 3, 3, '#7a4e2c'); if (!DRY && blink(2) & 1) P(kx + 3, fy - 19, 'rgba(255,255,255,.6)'); R(kx + 7, fy - 13, 6, 2, '#f6d2e0'); if (!DRY) { P(kx + 8, fy - 14, '#e0509a'); P(kx + 10, fy - 14, '#8a5a3a'); P(kx + 12, fy - 14, '#e0509a'); } R(kx + 3, y + 6, 8, 6, '#2c58b0'); R(kx + 3, y + 8, 8, 1, '#f2efe6'); R(kx + 3, y + 10, 8, 1, '#f2efe6');
    slot('staff', 'stand', cx - 5, { st: 'work', outfit: 'police', dir: 1 }); slot('staff', 'stand', kx - 4, { st: 'work', outfit: 'police' }); slot('staff', 'stand', x + 44, { st: 'work', outfit: 'police' }); slot('staff', 'stand', dx0 - 12, { st: 'work', outfit: 'police' }); slot('staff', 'back', cx + 5, { st: 'work', outfit: 'police' }); slot('staff', 'stand', x + 56, { st: 'work', outfit: 'police', dir: -1 }); },
  zelle() { const { x, y, w, fy } = M; wallp('#9a9488', 'brick', '#8a8478'); floorC('#7a7468'); R(x + w - 16, y + 7, 9, 7, '#5e4226'); R(x + w - 15, y + 8, 7, 5, SKY[0]); if (!DRY) for (let i = 0; i < 3; i++) R(x + w - 14 + i * 2, y + 8, 1, 5, '#3a3c44'); const bx = x + w - 30; R(bx, fy - 7, 26, 2, '#7a7e86'); R(bx, fy - 9, 26, 2, '#b8b4a4'); R(bx + 1, fy - 5, 1, 5, '#5a5c64'); R(bx + 24, fy - 5, 1, 5, '#5a5c64'); R(bx + 19, fy - 11, 6, 2, '#d8d2c2'); R(x + 14, fy - 5, 5, 5, '#8a8c92'); R(x + 13, fy - 6, 7, 1, '#a8aab0'); lamp(x + (w >> 1) + 4, 0);
    if (!DRY) { for (let i = 0; i < 5; i++) R(bx + 3 + i * 2, y + 22, 1, 4, '#5a5448'); R(bx + 2, y + 24, 10, 1, '#5a5448'); }
    M.front.push(() => { for (let i = x + 2; i < x + 11; i += 3) R(i, y, 1, M.h, '#4a4c54'); R(x, y + 12, 12, 1, '#4a4c54'); R(x, fy - 10, 12, 1, '#4a4c54'); R(x + 9, fy - 22, 3, 4, '#8a8c92'); P(x + 10, fy - 20, '#1e1c22'); }); slot('staff', 'stand', x + 24, { st: 'work', outfit: 'police', dir: -1 }); },
  klasse() { const { x, y, w, fy } = M; wallp('#e8dcb8', 'plain'); wains('#9ab0a0', 12); floorC('#b8905a'); lamp(x + 30, 3); lamp(x + w - 40, 3);
    R(x + 13, y + 5, 42, 20, '#7a5430'); R(x + 14, y + 6, 40, 18, '#2a4a3a'); if (!DRY) { txt('ABC', x + 17, y + 9, '#f4f0e0'); txt('1+1', x + 33, y + 9, '#f0c82c'); R(x + 17, y + 17, 20, 1, '#d8e0d0'); R(x + 17, y + 20, 14, 1, '#d8e0d0'); R(x + 42, y + 16, 7, 5, '#d8e0d0'); R(x + 43, y + 17, 5, 3, '#2a4a3a'); R(x + 16, y + 25, 36, 1, '#b8844a'); P(x + 20, y + 24, '#fff'); P(x + 46, y + 24, '#f0c82c'); }
    if (!DRY) for (let i = 0, a = 'ABCDEFGHIJKLMNOPQR'; i < a.length && x + 58 + i * 5 < x + w - 4; i++) { R(x + 58 + i * 5, y + 3, 5, 7, ['#f6d2e0', '#fff8d0', '#bfe4f4', '#c8e8c0'][i % 4]); txt(a[i], x + 59 + i * 5, y + 4, '#3a3c44'); }
    R(x + 2, y + 8, 9, 12, '#c4d8b0'); R(x + 1, y + 7, 11, 1, '#6a4a2a'); if (!DRY) { R(x + 4, y + 11, 4, 5, '#7da27a'); P(x + 6, y + 13, '#c8302c'); R(x + 3, y + 17, 6, 1, '#7ab4dc'); }
    slot('staff', 'stand', x + 12, { dir: 1, st: 'teach' }); const tx0 = x + 22; table(tx0, fy, 16, '#8a5a34', 10); M.front.push(() => { R(tx0 + 2, fy - 12, 3, 2, '#c8302c'); P(tx0 + 3, fy - 13, '#2e8a44'); R(tx0 + 8, fy - 11, 5, 1, '#f2efe6'); R(tx0 + 12, fy - 16, 4, 4, '#3a6ad8'); R(tx0 + 13, fy - 15, 2, 2, '#3c8a4a'); R(tx0 + 14, fy - 12, 1, 2, '#c8a040'); });
    let k = 0; for (let px0 = x + 50; px0 + 8 < x + w - 4; px0 += 13, k++) { const c = px0; M.front.push(() => { R(c - 8, fy - 8, 7, 1, '#c8a468'); R(c - 8, fy - 7, 1, 7, '#8a8c92'); R(c - 3, fy - 7, 1, 2, '#8a8c92'); if (!DRY) R(c - 7, fy - 9, 4, 1, k & 1 ? '#f2efe6' : '#bfe4f4'); }); chair(c, fy, -1, '#b8844a'); slot('pupil', 'sitS', c, { dir: -1, st: 'learn' }); }
    win(x + 62, y + 14, 16, 12, null); if (w > 110) win(x + 92, y + 14, 16, 12, null); clock(x + w - 8, y + 16); slot('staff', 'stand', x + w - 6, { st: 'work', dir: -1 }); slot('staff', 'stand', x + 44, { st: 'teach', dir: 1 }); },
  kita() { const { x, y, w, fy } = M; wallp('#fff0c8', 'plain'); floorC('#e8c888'); if (!DRY) { for (let i = 0; i < 4; i++) { g.strokeStyle = ['#c8302c', '#f0c82c', '#2e8a44', '#3a6ad8'][i]; g.beginPath(); g.arc(x + 30, y + 26, 20 - i * 2, Math.PI, 0); g.stroke(); } R(x + 8, y + 22, 8, 5, '#fff'); R(x + 46, y + 22, 8, 5, '#fff'); R(x + 60, y + 6, 8, 8, '#f0c82c'); for (let i = 0; i < 3; i++) { R(x + 76 + i * 12, y + 8, 9, 8, '#fff'); R(x + 78 + i * 12, y + 10, 5, 4, ['#e0509a', '#3fd8f0', '#5de870'][i]); } }
    lamp(x + (w >> 1) - 20, 1); lamp(x + (w >> 1) + 30, 1); shelf(x + 3, fy, 20, 18, 'toys', '#e07a2c'); rug(x + 26, fy, 44, '#3fa8c8'); toys(x + 30, fy, 3); toys(x + 52, fy, 8); teddy(x + 72, fy);
    for (let i = 0; i < 6 && x + 30 + i * 11 < x + w - 50; i++) slot('pupil|cust', 'floor', x + 30 + i * 11, { st: 'play' });
    const sx = x + w - 44; R(sx, fy - 14, 3, 14, '#c8302c'); R(sx + 3, fy - 14, 4, 2, '#c8302c'); if (!DRY) for (let i = 0; i < 14; i++) R(sx + 7 + i, fy - 13 + i, 2, 2, '#f0c82c'); R(sx - 3, fy - 2, 2, 2, '#8a8c92'); win(x + w - 20, y + 10, 14, 12, '#f0c82c'); slot('staff', 'stand', x + 24, { st: 'work', dir: 1 }); slot('staff', 'stand', sx - 8, { st: 'work' }); slot('staff', 'stand', x + w - 12, { st: 'work', dir: -1 }); slot('staff', 'floor', x + 76, { st: 'play' }); slot('staff', 'stand', x + 60, { st: 'work' }); },
  stall() { const { x, y, w, fy } = M; wallp('#b07c50', 'boards', '#8e5e38'); floorC('#c8a860'); if (!DRY) { const r = rnd(M.seed); for (let i = 0; i < 12; i++) R(x + r() * (w - 3), fy - 1, 3, 1, '#e8c870'); } lamp(x + (w >> 1), 0);
    const cow = (cx, c2) => { R(cx, fy - 12, 16, 8, '#f2efe6'); R(cx + 3, fy - 12, 5, 4, c2); R(cx + 10, fy - 9, 4, 4, c2); R(cx + 14, fy - 15, 6, 6, '#f2efe6'); R(cx + 17, fy - 12, 3, 3, '#f0c0b8'); P(cx + 16, fy - 13, '#1e1c22'); P(cx + 14, fy - 16, '#d8d2c2'); P(cx + 19, fy - 16, '#d8d2c2'); R(cx + 1, fy - 4, 2, 4, '#f2efe6'); R(cx + 5, fy - 4, 2, 4, '#f2efe6'); R(cx + 11, fy - 4, 2, 4, '#f2efe6'); R(cx + 14, fy - 4, 2, 4, '#f2efe6'); R(cx + 7, fy - 4, 3, 2, '#f0c0b8'); an(() => R(cx - 1, fy - 11 + (blink(1, cx) % 3 === 0 ? 1 : 0), 1, 5, '#d8d2c2')); };
    cow(x + 4, '#3a2a20'); if (w > 56) cow(x + 30, '#8a5a34'); M.front.push(() => { R(x + 1, fy - 9, w > 56 ? 54 : 26, 1, '#6a4428'); for (let i = x + 2; i < x + (w > 56 ? 54 : 26); i += 12) R(i, fy - 9, 1, 9, '#6a4428'); });
    const hx0 = x + w - 16; R(hx0, fy - 8, 13, 8, '#e0b850'); R(hx0, fy - 6, 13, 1, '#b89030'); R(hx0 + 6, fy - 8, 1, 8, '#b89030'); R(hx0 - 4, fy - 20, 1, 20, '#7a5430'); R(hx0 - 6, fy - 22, 5, 2, '#8a8c92'); R(hx0 - 9, fy - 5, 4, 5, '#8a8c92');
    slot('staff', 'stand', hx0 - 10, { st: 'work', dir: -1 }); slot('staff', 'stand', x + (w > 56 ? 56 : 28), { st: 'work', dir: -1 }); },
  heuboden() { const { x, y, w, fy } = M; wallp('#a27048', 'boards', '#84563a'); floorC('#b8905a'); for (let i = 0; i < 3; i++) { const bx = x + 3 + i * 13; if (bx + 14 > x + w - 14) break; R(bx, fy - 8, 12, 8, '#e0b850'); R(bx, fy - 5, 12, 1, '#b89030'); if (i < 2) { R(bx + 6, fy - 15, 12, 7, '#e8c460'); R(bx + 6, fy - 12, 12, 1, '#b89030'); } } R(x + w - 12, y + 6, 8, 8, '#5e4226'); R(x + w - 11, y + 7, 6, 6, SKY[0]); lamp(x + (w >> 1), 0); if ((M.seed >> 2) & 1) { const cs = M.seed; M.front.push(() => cat(x + 10, fy - 15, cs)); } slot('staff|idle', 'stand', x + w - 16, { st: 'work', dir: -1 }); },
  werk() {   // v: saege | schreiner | stein | muehle | molkerei | huehner
    const v = M.v; stdWork({ wall: v === 'molkerei' ? '#e8eeee' : v === 'huehner' ? '#b8905a' : v === 'muehle' ? '#d8ccb0' : '#b8a890', style: v === 'molkerei' ? 'tile' : v === 'huehner' ? 'wood' : v === 'muehle' ? 'plain' : 'brick', c2: v === 'molkerei' ? '#cddada' : v === 'huehner' ? '#a07a48' : null, floor: v === 'huehner' ? '#d8b868' : v === 'molkerei' ? '#b8c0c0' : '#9a8a70', win: v === 'huehner' ? 0 : 1, fn: (x, y, w, fy) => {
      const work = N('staff') > 0, f = work ? blink(6) : 0;
      if (v === 'saege') { R(x + 4, fy - 9, 60, 3, '#6a6c74'); R(x + 6, fy - 6, 2, 6, '#4a4c54'); R(x + 58, fy - 6, 2, 6, '#4a4c54'); R(x + 8, fy - 16, 32, 7, '#a8744a'); R(x + 8, fy - 16, 32, 1, '#c89060'); R(x + 8, fy - 15, 2, 5, '#e8c890'); if (!DRY) { g.fillStyle = '#c4ccd4'; g.beginPath(); g.arc(x + 48, fy - 12, 9, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = i * 0.785 + f * 0.4; P(x + 48 + Math.cos(a) * 9, fy - 12 + Math.sin(a) * 9, '#5a5c64'); } R(x + 46, fy - 14, 4, 4, '#c8302c'); if (work) for (let i = 0; i < 4; i++) P(x + 40 - i * 2 - f % 3, fy - 18 - (i * 3 + f) % 5, '#f0d8a0'); }
        for (let i = 0; i < 3; i++) { R(x + w - 36, fy - 3 - i * 3, 30, 3, i & 1 ? '#d8b070' : '#c8a060'); R(x + w - 36, fy - 1 - i * 3, 30, 1, '#a88048'); } for (let i = 0; i < 3; i++) { R(x + w - 60 + i * 7 - (i === 2 ? 10 : 0), fy - 7 - (i === 2 ? 6 : 0), 7, 7, '#8a5a34'); R(x + w - 58 + i * 7 - (i === 2 ? 10 : 0), fy - 5 - (i === 2 ? 6 : 0), 3, 3, '#d8b070'); }
        R(x + 66, fy - 2, 8, 2, '#e8c890'); if (!DRY) { for (const [bx, br] of [[x + w - 50, 5], [x + w - 37, 4], [x + w - 26, 3]]) { g.fillStyle = '#c4ccd4'; g.beginPath(); g.arc(bx, y + 14, br, 0, 7); g.fill(); P(bx, y + 14, '#5a5c64'); R(bx, y + 7, 1, 3, '#5a5c64'); } R(x + 8, y + 8, 22, 8, '#f0c82c'); for (let i = 0; i < 22; i += 6) R(x + 8 + i, y + 8, 3, 8, '#1e1c22'); R(x + 10, y + 10, 18, 4, '#f0c82c'); txt('SAW', x + 13, y + 10, '#1e1c22'); } slot('staff', 'stand', x + 62, { st: 'work', dir: -1 }); slot('staff', 'stand', x + w - 44, { st: 'work' }); slot('staff', 'stand', x + w - 10, { st: 'work', dir: -1 }); slot('staff', 'stand', x + 78, { st: 'work' }); slot('staff', 'stand', x + 20, { st: 'work', y: fy }); }
      else if (v === 'schreiner') { toolwall(x + 4, y + 8, 30, 12); const tx0 = x + 6; slot('staff', 'stand', tx0 + 14, { st: 'work' }); table(tx0, fy, 30, '#b8844a', 11); M.front.push(() => { R(tx0 + 3, fy - 14, 16, 3, '#e0c088'); R(tx0 + 22, fy - 14, 5, 3, '#5a5c64'); R(tx0 + 2, fy - 2, 26, 1, '#8a5a34'); if (!DRY) for (let i = 0; i < 4; i++) P(tx0 + 4 + i * 6, fy - 1, '#f0d8a0'); });
        const cx = x + 46; R(cx, fy - 14, 2, 14, '#c89060'); R(cx + 9, fy - 14, 2, 14, '#c89060'); R(cx, fy - 8, 11, 2, '#c89060'); R(cx, fy - 22, 2, 8, '#c89060'); R(cx, fy - 22, 11, 2, '#c89060'); for (let i = 0; i < 4; i++) R(x + w - 30 + i * 3, fy - 34 + i * 2, 2, 34 - i * 2, i & 1 ? '#d8b070' : '#c8a060'); box(x + w - 16, fy - 22, 13, 22, '#a8744a'); R(x + w - 10, fy - 21, 1, 20, '#7a5430'); slot('staff', 'stand', cx + 16, { st: 'work', dir: -1 }); }
      else if (v === 'stein') { for (let i = 0; i < 4; i++) { const bx = x + 4 + i * 13; R(bx, fy - 9, 12, 9, i & 1 ? '#a8a8a0' : '#b8b8b0'); R(bx, fy - 9, 12, 1, '#d0d0c8'); if (i < 2) { R(bx + 6, fy - 17, 12, 8, '#b0b0a8'); R(bx + 6, fy - 17, 12, 1, '#d0d0c8'); } } crate(x + w - 30, fy, 12, 9, '#c8302c'); if (!DRY) txt('TNT', x + w - 29, fy - 7, '#fff'); R(x + w - 14, fy - 20, 2, 20, '#4a4c54'); R(x + w - 16, fy - 23, 6, 4, '#f0c82c'); R(x + w - 13, fy - 4, 1, 4, '#8a8c92'); for (let i = 0; i < 3; i++) { R(x + 60 + i * 8, y + 22, 6, 4, '#f0c82c'); R(x + 59 + i * 8, y + 25, 8, 1, '#c8a020'); } R(x + 64, fy - 1, 34, 1, '#5a5c64'); if (!DRY) for (let i = x + 65; i < x + 98; i += 5) P(i, fy - 1, '#8a6a44'); R(x + 76, fy - 10, 16, 7, '#6a6c74'); R(x + 75, fy - 11, 18, 1, '#8a8c92'); R(x + 78, fy - 13, 5, 3, '#b8b8b0'); R(x + 84, fy - 14, 6, 4, '#a8a8a0'); R(x + 78, fy - 3, 3, 3, '#1e1c22'); R(x + 87, fy - 3, 3, 3, '#1e1c22'); if (!DRY) { for (let i = 0; i < 9; i++) { P(x + 12 + i, y + 8 + i, '#8a5a34'); P(x + 20 - i, y + 8 + i, '#8a5a34'); } R(x + 9, y + 7, 6, 2, '#8a8c92'); R(x + 18, y + 7, 6, 2, '#8a8c92'); } slot('staff', 'stand', x + 58, { st: 'work', dir: -1 }); slot('staff', 'stand', x + w - 22, { st: 'work' }); slot('staff', 'stand', x + 70, { st: 'work' }); slot('staff', 'stand', x + 82, { st: 'work', dir: -1 }); }
      else if (v === 'muehle') { const mx = x + 12; R(mx - 4, fy - 12, 28, 5, '#a8a8a0'); R(mx - 4, fy - 12, 28, 1, '#c8c8c0'); R(mx - 2, fy - 17, 24, 5, '#b8b8b0'); if (!DRY) for (let i = 0; i < 5; i++) P(mx + ((i * 5 + f) % 24) - 2, fy - 15, '#8a8a84'); R(mx - 6, fy - 7, 32, 7, '#8a5a34'); R(mx + 6, fy - 30, 8, 13, '#b8844a'); R(mx + 4, fy - 32, 12, 3, '#c89060'); R(mx + 9, y, 2, fy - 32 - y, '#7a5430');
        if (!DRY) { const gx = mx + 40, gy = fy - 22; g.fillStyle = '#7a5430'; g.beginPath(); g.arc(gx, gy, 10, 0, 7); g.fill(); g.fillStyle = '#b8844a'; g.beginPath(); g.arc(gx, gy, 8, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = i * 0.785 + f * 0.26; R(gx + Math.cos(a) * 10 - 1, gy + Math.sin(a) * 10 - 1, 2, 2, '#7a5430'); R(gx + Math.cos(a) * 4, gy + Math.sin(a) * 4, 1, 1, '#7a5430'); } R(gx - 1, gy - 1, 3, 3, '#4a4c54'); R(mx + 24, fy - 15, 8, 2, '#4a4c54'); if (work) { P(mx + 28, fy - 5 - f % 3, '#fff'); P(mx + 30, fy - 8 + f % 2, '#fff'); } }
        for (let i = 0; i < 3; i++) sack(x + w - 30 + i * 8, fy); sack(x + w - 26, fy - 7, '#e0d4b4'); sack(x + w - 18, fy - 7); slot('staff', 'stand', mx + 30, { st: 'work', dir: -1 }); slot('staff', 'stand', x + w - 36, { st: 'work', dir: 1 }); slot('staff', 'stand', x + 70, { st: 'work' }); }
      else if (v === 'molkerei') { for (let i = 0; i < 2; i++) { const tx0 = x + 5 + i * 22; R(tx0, fy - 30, 18, 27, '#c4ccd4'); R(tx0 + 1, fy - 32, 16, 2, '#a8b0b8'); R(tx0 + 2, fy - 29, 3, 24, '#e4ecf0'); R(tx0 + 14, fy - 29, 2, 24, '#98a0a8'); R(tx0 + 2, fy - 3, 2, 3, '#5a5c64'); R(tx0 + 14, fy - 3, 2, 3, '#5a5c64'); R(tx0 + 7, fy - 18, 4, 4, '#f2efe6'); P(tx0 + 8, fy - 17, '#c8302c'); R(tx0 + 8, y, 2, fy - 32 - y, '#8a8c92'); } R(x + 23, fy - 14, 4, 2, '#8a8c92');
        const cx = x + 52; for (let i = 0; i < 3; i++) { R(cx + i * 8, fy - 10, 6, 10, '#a8b0b8'); R(cx + 1 + i * 8, fy - 13, 4, 3, '#a8b0b8'); R(cx + i * 8, fy - 14, 6, 1, '#c4ccd4'); R(cx + 1 + i * 8, fy - 8, 1, 6, '#d8e0e4'); } shelf(x + w - 24, fy, 21, 28, 'ice', '#b8844a'); if (!DRY) for (let j = 0; j < 3; j++) R(x + w - 21, fy - 25 + j * 9, 7, 4, '#f0c82c'); slot('staff', 'stand', cx + 28, { st: 'work', dir: -1 }); slot('staff', 'back', x + w - 14, { st: 'work', outfit: 'apron' }); slot('staff', 'stand', x + 48, { st: 'work', dir: -1, outfit: 'apron' }); slot('staff', 'stand', cx + 38, { st: 'work' }); }
      else { const hen = (cx, cy, c) => { const b = !DRY && blink(2, cx) % 4 === 0 ? 1 : 0; R(cx, cy - 4, 5, 4, c); R(cx + 4, cy - 6 + b, 2, 3, c); P(cx + 6, cy - 5 + b, '#e0a030'); P(cx + 4, cy - 7 + b, '#c8302c'); P(cx - 1, cy - 5, c); }; box(x + 4, fy - 30, 44, 22, '#8a5a34'); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const nx = x + 6 + i * 10, ny = fy - 19 + j * 10 - 1; R(nx, ny - 8, 9, 9, '#5a3a22'); R(nx + 1, ny - 2, 7, 2, '#e8c870'); if ((i + j * 3 + M.seed) % 3) hen(nx + 2, ny - 1, (i + j) & 1 ? '#f2efe6' : '#b8703c'); else { P(nx + 3, ny - 2, '#fff8e8'); P(nx + 5, ny - 2, '#fff8e8'); } }
        R(x + 4, fy - 8, 2, 8, '#6a4428'); R(x + 46, fy - 8, 2, 8, '#6a4428'); hen(x + 54, fy, '#f2efe6'); hen(x + 66, fy, '#b8703c'); if (w > 100) hen(x + 80, fy, '#3a2a20'); R(x + w - 30, fy - 4, 8, 4, '#b08a54'); if (!DRY) for (let i = 0; i < 3; i++) P(x + w - 28 + i * 2, fy - 5, '#fff8e8'); sack(x + w - 12, fy, '#d8c890'); sack(x + w - 19, fy, '#e0d0a0'); slot('staff', 'stand', x + w - 36, { st: 'work', dir: 1 }); slot('staff', 'stand', x + 60, { st: 'work', dir: -1 }); }
    } }); },
});
ROOMS.treppe = function () { const { x, y, w, fy } = M; wallp('#c8c0ac', 'plain'); floorC('#9a9484'); if (!DRY) for (let i = 0; i < 9; i++) { R(x + 6 + i * 3, fy - 3 - i * 3, w - 12 - i * 3, 3, i & 1 ? '#a89c84' : '#b8ac94'); R(x + 6 + i * 3, fy - 3 - i * 3, 3, 1, '#d8ccb4'); } R(x + 5, fy - 30, 1, 30, '#6a4a2a'); for (let i = 0; i < 3; i++) { R(x + w - 13 + i * 4, y + 6, 3, 5, '#8a8c92'); P(x + w - 12 + i * 4, y + 7, '#1e1c22'); } lamp(x + (w >> 1), 0); slot('idle', 'stand', x + w - 8, { st: 'home' }); };

// ---------- Bauplan je Gebäudetyp ----------
const NOVIEW = { park: 1, friedhof: 1, spielplatz: 1, minigolf: 1, bushalt: 1, feld: 1 };
const HOUSE = { huette: { x0: 20, x1: 148, a: 58, shell: 'cabin', wall: '#8a5a34', roof: '#5a6a4a' }, reihenhaus: { x0: 12, x1: 156, a: 64, shell: 'house', wall: '#b8553a', roof: '#6a3a30' }, bungalow: { x0: 12, x1: 156, a: 64, shell: 'modern', wall: '#f0ece0', roof: '#d8d2c2' }, hof: { x0: 12, x1: 156, a: 62, shell: 'farm', wall: '#f0e8d8', roof: '#a83a2c' } };
const BIZ = {
  baeckerei: ['BAKERY', '#c8842c', [['backstube', 60], ['baeckerei', 82]]], metzgerei: ['BUTCHER', '#a8302c', [['kuehlraum', 50], ['metzgerei', 92]]], kiosk: ['KIOSK', '#3c7a6a', [['kiosk', 80]]], gemischt: ['GENERAL STORE', '#7a5430', [['gemischt', 110]]],
  supermarkt: ['FOODMART', '#c8302c', [['lager', 44], ['supermarkt', 98]]], baumarkt: ['HARDWARE', '#e07a2c', [['lager', 44], ['baumarkt', 98]]], moebelhaus: ['FURNITURE', '#6a3e22', [['moebelhaus', 144]]], videothek: ['VIDEO PALACE', '#7a2a8a', [['videothek', 120]]], grossmarkt: ['WHOLESALE', '#4a6a5a', [['grossmarkt', 144]]],
  imbiss: ['SNACKS', '#c8302c', [['imbiss', 80]]], cafe: ['CAFE', '#6a3e22', [['cafe', 124]]], wirtshaus: ['TAVERN', '#5a3a22', [['wirtshaus', 144]]], eisdiele: ['ICE CREAM', '#e0709a', [['eisdiele', 120]]],
  kino: ['CINEMA', '#7c1c30', [['foyer', 48], ['kinosaal', 94]]], disco: ['DISCO', '#5a2a8a', [['disco', 144]]], bowling: ['BOWLING', '#c8642a', [['bowling', 144]]], spielhalle: ['ARCADE', '#3a2a6a', [['spielhalle', 130]]], rollschuh: ['ROLLER RINK', '#3fa8c8', [['rollschuh', 144]]],
  tankstelle: ['GAS', '#c8302c', [['tankshop', 70], ['garage', 72, 'car']]], waschsalon: ['LAUNDRY', '#3f8ab8', [['waschsalon', 90]]], werkstatt: ['GARAGE', '#4a5a6a', [['garage', 120, 'car']]], autohaendler: ['MOTORS', '#22305a', [['garage', 144, 'sale']]],
  taxi: ['TAXI', '#c8a020', [['buero', 62, 'taxi'], ['garage', 80, 'taxi']]], spedition: ['FREIGHT', '#5a6a4a', [['buero', 56, 'sped'], ['garage', 86, 'van']]], landmaschinen: ['TRACTORS', '#2e7a44', [['garage', 130, 'tractor']]],
  rathaus: ['TOWN HALL', '#6a4428', [['buero', 86, 'rathaus'], ['archiv', 56]]], polizei: ['POLICE', '#22305a', [['wache', 96], ['zelle', 46]]], arzt: ['DOCTOR', '#3c8a8a', [['warte', 72], ['behandlung', 70]]], feuerwehr: ['FIRE DEPT', '#a8302c', [['garage', 100, 'fire'], ['buero', 42, 'fire']]],
  schule: ['SCHOOL', '#8a4a2a', [['klasse', 144]]], kindergarten: ['KINDERGARTEN', '#e07a2c', [['kita', 144]]],
  saegewerk: ['SAWMILL', '#7a5430', [['werk', 144, 'saege']]], schreinerei: ['JOINERY', '#8a5a34', [['werk', 110, 'schreiner']]], steinbruch: ['QUARRY', '#6a6c74', [['werk', 130, 'stein']]], baufirma: ['BUILDERS', '#c8842c', [['buero', 60, 'bau'], ['lager', 82]]], muehle: ['MILL', '#8a6a44', [['werk', 110, 'muehle']]], molkerei: ['DAIRY', '#4a8ab0', [['werk', 130, 'molkerei']]], huehner: ['POULTRY', '#a8642c', [['werk', 120, 'huehner']]],
};
const can = b => { try { const d = b && window.SIM && SIM.BDEF[b.t]; return !!(d && !d.decor && !d.paint && !d.outdoor && !NOVIEW[b.t] && (b.t === 'wohnwagen' || HOUSE[b.t] || d.units || BIZ[b.t])); } catch (e) { return false; } };
const WEALTH = { arm: 0, knapp: 0.5, normal: 1, wohlhabend: 2, reich: 2 }   /* WOHL: bescheiden */;
function tierOf(ppl, t) { const ad = ppl.filter(p => p.age >= 18); let v = ad.length ? Math.round(ad.reduce((s, p) => s + (WEALTH[SIM.wealthOf(p)] || 0), 0) / ad.length) : t === 'bungalow' ? 2 : t === 'wohnwagen' ? 0 : 1; if (t === 'wohnwagen') v = Math.min(v, 1); if (t === 'bungalow') v = Math.max(v, 1); return v; }
function plan(b, page) {
  const d = SIM.DB(b), t = b.t, res = G.S.people.filter(p => p.home === b.id), seed = (b.id * 131 + 7) | 0, tier = tierOf(res, t), kids = res.filter(p => p.age < 13).length, adults = res.length - kids;
  const pl = { b, t, rooms: [], pages: 1, page: 0, home: !!d.cap, shell: {}, res };
  const add = (kind, x, y, w, h, o) => { const r = mkRoom(kind, x, y, w, h, Object.assign({ seed: (seed + pl.rooms.length * 977) | 0, tier }, o)); pl.rooms.push(r); return r; };
  if (t === 'wohnwagen') { add('trailer', 20, 85, 128, 33); pl.shell = { kind: 'trailer', x0: 20, x1: 148, top: 85 }; }
  else if (HOUSE[t]) { const h = HOUSE[t], tot = h.x1 - h.x0, a = h.a, c = tot - a - 2;
    add('kitchen', h.x0, 86, a, 38); if (t === 'hof') add('stall', h.x0 + a + 2, 86, c, 38, { biz: 1 }); else add('living', h.x0 + a + 2, 86, c, 38);
    if (t === 'hof') { add('bedroom', h.x0, 45, a, 38, { beds: Math.max(1, Math.min(2, adults)) }); add(kids ? 'kidroom' : 'heuboden', h.x0 + a + 2, 45, c, 38, { kids, biz: kids ? 0 : 1 }); }
    else { add('bedroom', h.x0, 45, c, 38, { beds: Math.max(1, Math.min(2, adults)) }); add(kids ? 'kidroom' : 'study', h.x0 + c + 2, 45, a, 38, { kids }); }
    pl.shell = { kind: h.shell, x0: h.x0, x1: h.x1, top: 45, wall: h.wall, roof: h.roof }; }
  else if (d.units) { const U = d.units, cols = U <= 4 ? 2 : 3, per = cols * 3; pl.pages = Math.ceil(U / per); pl.page = Math.max(0, Math.min(pl.pages - 1, page | 0)); const first = pl.page * per, rows = Math.min(3, Math.ceil((U - first) / cols)), ws = cols === 2 ? [71, 71] : [46, 46, 48];
    for (let r = 0; r < rows; r++) { let x = 12; for (let c = 0; c < cols; c++) { const u = first + r * cols + c, fy = 124 - r * 36; if (u < U) { const oc = res.filter(p => (p.unit || 0) === u), k = oc.filter(p => p.age < 13).length; add('flat', x, fy - 33, ws[c], 33, { unit: u, v: t === 'studentenheim' ? 1 : t === 'seniorenheim' ? 2 : 0, vacant: !oc.length, kids: k, beds: Math.max(1, Math.min(2, oc.length - k)), tier: Math.min(tierOf(oc, t), t === 'siedlung' ? 2 : 1) }); } else add('treppe', x, fy - 33, ws[c], 33); x += ws[c] + 2; } }
    pl.first = first; pl.last = Math.min(U, first + per); pl.units = U; pl.shell = { kind: 'block', x0: 12, x1: 156, top: 124 - (rows - 1) * 36 - 33, wall: t === 'seniorenheim' ? '#e0d4b8' : t === 'studentenheim' ? '#b8a898' : '#c8c0b0', roof: '#6a6c74' }; }
  else { const z = BIZ[t], tot = z[2].reduce((s, r) => s + r[1], 0) + 2 * (z[2].length - 1); let x = Math.round((W - tot) / 2); const x0 = x; for (const r of z[2]) { add(r[0], x, 76, r[1], 48, { v: r[2], biz: 1, tier: 1 }); x += r[1] + 2; } pl.shell = { kind: 'shop', x0, x1: x - 2, top: 76, sign: z[0], signC: z[1], wall: '#d8ccb0', roof: sh(z[1], -0.2) }; }
  if (pl.home) decorate(pl, res, b);   // INNEN
  pl.fa = facade(b);
  return pl;
}
// INNEN: Haushalt, Besitz (DINGE), Stil und Haustier je Wohnraum
const HOMEK = { kitchen: 1, living: 1, bedroom: 1, kidroom: 1, study: 1, trailer: 1, flat: 1 };
const hhOf = ps => { const c = {}; let best = 0, n = 0; for (const p of ps) if (p.hh) { c[p.hh] = (c[p.hh] || 0) + 1; if (c[p.hh] > n) { n = c[p.hh]; best = +p.hh; } } return best; };
function hhItems(ps) { const out = [], seen = new Set(); if (!window.DINGE) return out; for (const h of [...new Set(ps.map(p => p.hh).filter(Boolean))]) for (const e of DINGE.of(h)) { const k = DINGE.get(e.i); if (k && !seen.has(e.i)) { seen.add(e.i); out.push({ k, e }); } } const pr = it => it.k.prio + (it.k.grp !== 'tv' && DINGE.isNew(it.e) ? 40 : 0); return out.sort((a, c) => pr(c) - pr(a) || a.k.n - c.k.n); }   // neu Gekauftes bekommt zuerst einen Platz
function petOf(ps, b, hs) {
  try { const f = G.S.sl && G.S.sl.fol && G.S.sl.fol.pets, d = f && f[b.id]; if (d && d.kind === 'dog' && (!d.own || ps.some(p => p.id === d.own))) return 'dog'; } catch (e) { /* egal */ }
  const lover = ps.some(p => (p.interests || []).includes('tiere') || (p.traits || []).includes('tierlieb')); return lover || (hs >> 3) % 4 === 0 ? ((hs >> 5) % 4 === 0 ? 'dog' : 'cat') : null;
}
function decorate(pl, res, b) {
  const groups = pl.units ? pl.rooms.filter(r => r.kind === 'flat' && !r.vacant).map(r => [r, res.filter(p => (p.unit || 0) === r.unit)]) : [[null, res]];
  for (const [rm0, ps] of groups) {
    const rooms = rm0 ? [rm0] : pl.rooms.filter(r => HOMEK[r.kind]), hh0 = hhOf(ps), hs = hh0 || ((b.id * 131 + 7 + (rm0 ? rm0.unit * 977 : 0)) | 0), its = hhItems(ps), pt = ps.length ? petOf(ps, b, hs) : null;
    for (const r of rooms) { r.hs = hs; r.items = []; r.sty = styleOf(hs, r.kind, r.tier, r.v); r.pet = null; if (window.EINKAUF && hh0) try { r.sty = EINKAUF.stil(hh0, r.kind, r.sty) || r.sty; } catch (e) { /* egal */ } }   // 27B-DINGE: gestrichen/tapeziert (Baumarkt)
    for (const it of its) { const tg = rooms.length === 1 ? rooms[0] : it.k.raum.map(k => rooms.find(r => r.kind === k)).find(Boolean); if (tg) tg.items.push(it); }
    // Probelauf: was im Wunsch-Raum keinen Platz findet, wandert in den nächsten passenden Raum des Haushalts
    if (rooms.length > 1) for (let pass = 0; pass < 2; pass++) { const left = []; DRY = 1; for (const r of rooms) { M = r; resetRoom(r); r.occ = r.occ || {}; try { ROOMS[r.kind](); } catch (e) { /* egal */ } for (const it of r.items) if (!r.taken.has(it.k.id)) left.push([it, r]); } DRY = 0; if (!left.length) break;
      for (const [it, r0] of left) { const ks = it.k.raum, i0 = ks.indexOf(r0.kind), nx = ks.slice(i0 + 1).map(k => rooms.find(r => r.kind === k)).find(r => r && r !== r0); if (nx) { r0.items = r0.items.filter(q => q !== it); nx.items.push(it); nx.items.sort((a, c) => c.k.prio - a.k.prio); } } }
    if (pt) { const pr = rooms.find(r => r.kind === 'living' || r.kind === 'flat' || r.kind === 'trailer'), bd = rooms.find(r => r.kind === 'bedroom'); if (pr) { pr.pet = pt; pr.bedRm = pt === 'cat' ? bd : null; } if (bd && pt === 'cat') bd.pet = 'cat'; }
  }
}

// ---------- Wer ist drin und wo? ----------
function wants(p, b, pl, ctx) {
  const a = p.act || {}, kid = p.age < 13, home = p.home === b.id, work = p.job === b.id && a.type === 'arbeit';
  if (work || (!pl.home && p.job === b.id)) return { roles: b.t === 'arzt' && ctx.cust && !ctx.doc ? (ctx.doc = 1, ['doc', 'staff', 'idle']) : (ctx.open && !ctx.s0 ? (ctx.s0 = 1, ['staff0', 'staff', 'staff2', 'idle']) : ['staff', 'staff0', 'staff2', 'idle']) };
  if (!pl.home) { if (a.type === 'schule') return { roles: ['pupil', 'cust', 'idle'] }; if (b.t === 'arzt' && !ctx.patient && ctx.staff) { ctx.patient = 1; return { roles: ['patient', 'cust', 'idle'] }; } return { roles: ['cust', 'pupil', 'idle', 'staff2'] }; }
  if (a.type === 'schlaf') return { roles: kid ? ['sleepK', 'sleep', 'nap', 'idle'] : ['sleep', 'nap', 'idle'], st: 'sleep', zz: 1 };
  if (a.type === 'zuhause' && a.sub === 'krank') return { roles: kid ? ['sleepK', 'sleep', 'nap'] : ['sleep', 'nap', 'idle'], st: 'sick', zz: 1 };
  if (!home) return { roles: ['eat', 'tv', 'idle', 'read'], st: 'visit' };
  if (a.sub === 'essen') { if (!kid && !ctx.cook && (p.kochlust || 0) >= 4) { ctx.cook = 1; return { roles: ['cook', 'eat', 'idle'] }; } return { roles: ['eat', 'idle', 'tv', 'cook'], st: 'eat' }; }
  if (kid) return { roles: HOUR >= 18 ? ['tvk', 'game', 'play', 'tv', 'idle'] : ['play', 'game', 'tvk', 'tv', 'idle'] };
  // INNEN: Hobby aus den Interessen (und was der Haushalt dafür hat: Gitarre, Keyboard, Konsole, Strickkorb …)
  const I = p.interests || [], z = (p.seed || p.id) >>> 0, k = (z >>> 3) % 4, hob = [];
  if (p.age >= 58 && (z & 1)) hob.push('knit'); if (I.includes('musik')) hob.push(z & 2 ? 'guitar' : 'keys', 'guitar', 'keys', 'music'); if (I.includes('lesen')) hob.push('read'); if (I.includes('arcade')) hob.push('game', 'desk'); if (I.includes('tanz')) hob.push('music');
  hob.push(...[['read', 'tv'], ['desk', 'read', 'tv'], ['music', 'tv'], ['tv', 'read']][k]);
  if (a.sub === 'hobby') return { roles: hob.concat(['idle', 'eat']) };
  return { roles: (HOUR >= 17 || HOUR < 6 ? ((z >>> 2) & 1 ? hob.slice(0, 2).concat(['tv', 'read']) : ['tv', 'read'].concat(hob)) : hob).concat(['idle', 'eat', 'desk']) };
}
function assign(st) {
  const pl = st.pl, b = pl.b, S = G.S;
  for (const rm of pl.rooms) { M = rm; resetRoom(rm); rm.occ = {}; rm.used = {}; rm.ppl = 0; rm.awake = 0; DRY = 1; try { ROOMS[rm.kind](); } catch (e) { /* Raum bleibt leer */ } DRY = 0; rm.wob = rm.ob.slice(); }   // 27B-FIX: Möbel-/Lampenflächen für die Tapeten-Motive
  const inside = S.people.filter(p => p.loc === b.id && p.st === 'in').sort((x, y) => x.id - y.id), ctx = { staff: inside.some(p => p.job === b.id && p.act && p.act.type === 'arbeit'), cust: inside.filter(p => p.job !== b.id).length, open: st.open }, figs = []; let more = 0;
  // Personal zuerst, dann der Rest (damit Theke und Ofen besetzt sind)
  const order = inside.filter(p => p.job === b.id).concat(inside.filter(p => p.job !== b.id));
  for (const p of order) {
    const w = wants(p, b, pl, ctx), mine = pl.units && p.home === b.id; let got = null;
    if (mine && !pl.rooms.some(r => r.unit === (p.unit || 0))) { more++; continue; }
    let rooms = mine ? pl.rooms.filter(r => r.unit === (p.unit || 0)) : pl.units ? pl.rooms.filter(r => !r.vacant) : pl.rooms; if (p.job !== b.id && pl.rooms.some(r => r.prio)) rooms = rooms.slice().sort((x, y) => (y.prio || 0) - (x.prio || 0));
    for (const role of w.roles) { for (const rm of rooms) { for (let i = 0; i < rm.slots.length; i++) { if (rm.used[i] || !rm.slots[i].roles.includes(role)) continue; if (role === 'sleep' && p.age < 13 && rm.kind !== 'kidroom' && rooms.some(r => r.kind === 'kidroom' && r.slots.some((s, j) => !r.used[j] && s.roles.includes('sleep')))) continue; got = { p, rm, si: i, role }; break; } if (got) break; } if (got) break; }
    if (!got) { more++; continue; }
    const s = got.rm.slots[got.si]; got.rm.used[got.si] = 1; got.rm.occ[got.role] = (got.rm.occ[got.role] || 0) + 1; got.rm.ppl++; if (!w.zz) got.rm.awake++;
    got.zz = !!w.zz; got.st = w.st || (got.role === 'cook' ? 'cook' : got.role === 'eat' ? 'eat' : got.role === 'tv' || got.role === 'tvk' ? 'tv' : got.role === 'read' ? 'read' : got.role === 'music' ? 'music' : got.role === 'desk' ? (s.st || 'desk') : got.role === 'play' ? 'play' : got.role === 'game' ? 'game' : got.role === 'knit' ? 'knit' : got.role === 'guitar' ? 'guitar' : got.role === 'keys' ? 'keys' : got.role === 'doc' ? 'doc' : s.st || 'home'); figs.push(got);
  }
  for (const rm of pl.rooms) rm.allAsleep = rm.ppl > 0 && !rm.awake;
  st.figs = figs; st.more = more; st.inside = inside.length;
}

// ---------- Himmel, Gelände, Hülle ----------
const SKS = [[0, '#0e1434', '#232c58'], [5, '#141a40', '#34325e'], [6.2, '#4a5a9a', '#f0a888'], [7.5, '#78b8e4', '#d4ecf4'], [16.5, '#78b8e4', '#d4ecf4'], [18.3, '#5a5aa0', '#f6a868'], [19.6, '#1e2254', '#5a3a6a'], [21, '#0e1434', '#232c58'], [24, '#0e1434', '#232c58']];
function setTime() {
  const S = G.S; HOUR = ((S.time || 0) * 24) % 24; let i = 0; while (i < SKS.length - 2 && SKS[i + 1][0] <= HOUR) i++; const a = SKS[i], c = SKS[i + 1], k = (HOUR - a[0]) / Math.max(0.01, c[0] - a[0]); SKY = [mix(a[1], c[1], k), mix(a[2], c[2], k)];
  NF = HOUR >= 7 && HOUR <= 17.5 ? 0 : HOUR > 17.5 && HOUR < 20 ? (HOUR - 17.5) / 2.5 : HOUR > 5 && HOUR < 7 ? (7 - HOUR) / 2 : 1;
}
function sky() {
  for (let j = 0; j < GY; j += 2) R(0, j, W, 2, mix(SKY[0], SKY[1], Math.min(1, j / 96)));
  if (NF > 0.5) { const r = rnd(42); for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * 70, tw = blink(1.5, i) % 7 === 0; P(x, y, tw ? '#8a94c8' : '#e8ecff'); } const mx = 20 + (((HOUR + 6) % 12) / 12) * (W - 40), my = 26 - Math.sin((((HOUR + 6) % 12) / 12) * Math.PI) * 14; R(mx - 3, my - 2, 7, 5, '#f4f0d8'); R(mx - 2, my - 3, 5, 7, '#f4f0d8'); R(mx, my - 2, 3, 3, mix(SKY[0], '#f4f0d8', 0.25)); glow(mx, my, 16, '#c8d0ff', 0.25); }
  else if (HOUR > 5.8 && HOUR < 19) { const k = (HOUR - 6) / 12.6, sx = 8 + k * (W - 16), sy = 40 - Math.sin(k * Math.PI) * 30, c = NF > 0.05 ? '#ffb060' : '#fff2a0'; R(sx - 3, sy - 4, 7, 9, c); R(sx - 4, sy - 3, 9, 7, c); R(sx - 2, sy - 2, 4, 4, '#fffbe0'); glow(sx, sy, 20, c, 0.35); }
  const cc = mix(NF > 0.5 ? '#3a4270' : '#ffffff', SKY[1], NF > 0.5 ? 0.3 : 0.15); for (let i = 0; i < 3; i++) { const cx = ((i * 71 + 20 + T * (1.2 + i * 0.5)) % (W + 50)) - 25, cy = 10 + i * 13; R(cx, cy, 20, 4, cc); R(cx + 4, cy - 3, 9, 3, cc); R(cx + 11, cy - 2, 6, 2, cc); R(cx - 3, cy + 1, 26, 2, cc); }
  // Nebeltal: zwei Hügelketten mit Tannen, dazwischen Dunst
  const h1 = mix('#6a8a8a', SKY[1], 0.55), h2 = mix('#3e6650', SKY[1], 0.25), fog = mix('#ffffff', SKY[1], 0.5);
  for (let x = 0; x < W; x++) { const y1 = 84 + Math.sin(x * 0.05) * 7 + Math.sin(x * 0.13 + 1) * 3; R(x, y1, 1, GY - y1, h1); }
  for (let x = 2; x < W; x += 9) { const y1 = 84 + Math.sin(x * 0.05) * 7 + Math.sin(x * 0.13 + 1) * 3; R(x, y1 - 4, 1, 4, h1); R(x - 1, y1 - 2, 3, 2, h1); }
  if (!DRY) { g.fillStyle = fog; g.globalAlpha = 0.45; g.fillRect(0, 98, W, 5); g.globalAlpha = 0.25; g.fillRect(0, 95, W, 3); g.fillRect(0, 103, W, 3); g.globalAlpha = 1; }
  for (let x = 0; x < W; x++) { const y2 = 108 + Math.sin(x * 0.07 + 2) * 5 + Math.sin(x * 0.19) * 2; R(x, y2, 1, GY - y2, h2); }
  for (let x = 5; x < W; x += 7) { const y2 = 108 + Math.sin(x * 0.07 + 2) * 5 + Math.sin(x * 0.19) * 2, c = sh(h2, -0.12); R(x, y2 - 7, 1, 7, c); R(x - 1, y2 - 5, 3, 2, c); R(x - 2, y2 - 2, 5, 2, c); }
}
function tree(x) { R(x, GY - 9, 2, 9, '#6a4a2a'); for (const [a, b, c, d] of [[-5, -22, 12, 9], [-6, -19, 14, 5], [-3, -25, 8, 4]]) R(x + a, GY + b, c, d, '#3e7a48'); R(x - 3, GY - 22, 4, 3, '#5a9a5a'); R(x + 2, GY - 17, 3, 2, '#2e6238'); }
function pine(x) { R(x, GY - 5, 2, 5, '#5a3a22'); for (let i = 0; i < 5; i++) R(x - i, GY - 22 + i * 4 - 1, 2 + i * 2, 4, i & 1 ? '#2e6a48' : '#3a7a54'); }
function streetlamp(x) { R(x, GY - 26, 1, 26, '#3a3c44'); R(x - 3, GY - 27, 5, 1, '#3a3c44'); R(x - 4, GY - 26, 3, 2, NF > 0.3 ? '#fff2b0' : '#c8c8b8'); if (NF > 0.3) glow(x - 3, GY - 24, 18, '#ffd890', 0.4 * NF); }
function ground(pl) {
  const s = pl.shell, shop = s.kind === 'shop', c = shop ? '#a8a498' : '#5e8a4a'; R(0, GY, W, H - GY, c); R(0, GY, W, 1, sh(c, 0.18)); R(0, GY + 4, W, H - GY - 4, sh(c, -0.14));
  if (shop) { for (let i = 6; i < W; i += 14) R(i, GY + 1, 1, 3, sh(c, -0.12)); R(0, GY + 4, W, 1, '#d8d4c8'); R(0, GY + 5, W, 3, '#5a5c64'); for (let i = 4; i < W; i += 16) R(i, GY + 6, 7, 1, '#e8e4d8'); }
  else { const r = rnd(pl.b.id * 17 + 3); for (let i = 0; i < 22; i++) { const x = r() * W, k = r(); if (x > s.x0 - 4 && x < s.x1 + 4) continue; if (k < 0.5) { P(x, GY - 1, '#4a7a3a'); P(x + 1, GY - 2, '#4a7a3a'); } else { P(x, GY - 2, ['#e0509a', '#f0c82c', '#f2efe6', '#c8302c'][(k * 8) & 3]); P(x, GY - 1, '#3a6a2e'); } } for (let i = 0; i < 12; i++) P(r() * W, GY + 2 + r() * 5, sh(c, 0.15)); }
  if (s.kind !== 'trailer') { R(s.x0 - 4, GY, s.x1 - s.x0 + 8, 3, '#8a8478'); R(s.x0 - 4, GY + 3, s.x1 - s.x0 + 8, 1, '#5a5448'); }
}
function txt2(s, x, y, c) { if (DRY) return; s = String(s).toUpperCase(); for (const ch of s) { glyph(ch, x, y, c, 2); x += ch === ' ' ? 5 : gw(ch) * 2 + 2; } }
const txt2W = s => { let n = 0; for (const ch of String(s).toUpperCase()) n += ch === ' ' ? 5 : gw(ch) * 2 + 2; return n - 2; };
function shopSign(st, lit) { const s = st.pl.shell, cx = (s.x0 + s.x1) >> 1, top = s.top, sw = txt2W(s.sign) + 10, sx = cx - (sw >> 1);
  R(sx + 4, top - 10, 2, 4, '#4a4c54'); R(sx + sw - 6, top - 10, 2, 4, '#4a4c54'); R(sx - 1, top - 26, sw + 2, 17, '#3a2a1a'); R(sx, top - 25, sw, 15, s.signC); R(sx, top - 25, sw, 1, sh(s.signC, 0.3)); R(sx, top - 11, sw, 1, sh(s.signC, -0.3)); txt2(s.sign, sx + 5, top - 23, lit ? '#fffbe0' : '#f4ecd0');
  if (!DRY) for (let i = sx + 2; i < sx + sw - 1; i += 4) { const l = lit && (blink(3) + i) % 3 !== 0; P(i, top - 26, l ? '#fff2a0' : '#c8a040'); P(i, top - 10, l ? '#fff2a0' : '#c8a040'); } if (lit) glow(cx, top - 18, sw * 0.62, '#ffd890', 0.28 * NF); }
// ---------- Wohnhäuser von außen: Farben wie das Gebäude in der Stadt (world-art.js: Putz, Klinker, Ziegel je Variante) // INNEN ----------
const FP = { creme: '#f0e4c6', rosa: '#e9a8b6', mint: '#a6d8be', himmel: '#8fc0dc', senf: '#dcab3c', koralle: '#ea7f68', weiss: '#f2efe6', beton: '#b4b0a4', flieder: '#b8a2d8', tuerkis: '#46b4ac', rosaD: '#c97f92', klinker: '#aa553c', klinker2: '#8c4232' };
const TIL = [['#b4533a', '#9a4230', '#c6654a'], ['#6e4a36', '#5c3c2c', '#7e5840'], ['#4e545e', '#424851', '#5c6470'], ['#4e6e58', '#426050', '#5c7e66']];
function facade(b) {
  const t = b.t, vv = (b.v || 0) & 3, lv = b.lv || 1;
  if (t === 'reihenhaus') { const c = [[FP.creme, FP.rosa, FP.mint], [FP.senf, FP.himmel, FP.creme], [FP.koralle, FP.creme, FP.flieder], [FP.mint, FP.weiss, FP.senf]][vv]; return { wall: c[1], nb: [c[0], c[2]], tiles: TIL[vv], plaster: 1, door: ['#2e8a3e', '#8a5a34', '#2c5cb0', '#c8342c'][vv] }; }
  if (t === 'huette') return { wall: '#9a6a3e', logs: 1, tiles: [['#6a5a4a', '#5a4a3c', '#7a6a58'], TIL[3], TIL[0], TIL[2]][vv], door: ['#4e6e58', '#a83a2e', '#2c5cb0', '#b4842a'][vv] };
  if (t === 'bungalow') return { wall: [FP.creme, FP.rosa, FP.mint, FP.himmel][vv], plaster: 1, flat: 1, frame: ['#8a5a34', '#5e3c22', '#3a3e46', '#6e4a36'][vv], door: ['#dc7a32', '#2c8a86', '#c75d4a', '#dcab3c'][vv] };
  if (t === 'hof') return { wall: '#f0e8d8', plaster: 1, tiles: [['#a83a2e', '#7e2a22', '#b84a3c'], TIL[0], TIL[1], TIL[0]][vv] };
  if (t === 'wohnwagen') return { stripe: [FP.tuerkis, FP.koralle, FP.senf, FP.rosaD][vv], door: ['#2c8a86', '#c75d4a', '#b4842a', '#c97f92'][vv] };
  if (t === 'siedlung') return { wall: [FP.creme, FP.creme, FP.weiss, FP.beton][Math.min(3, lv - 1)], plaster: 1, tiles: TIL[0], gable: 1, balc: [FP.koralle, FP.tuerkis, FP.senf, FP.rosa] };
  if (t === 'seniorenheim') return { wall: lv === 3 ? FP.senf : FP.creme, plaster: 1, tiles: TIL[0], gable: 1, balc: [FP.rosa, FP.mint, FP.creme, FP.himmel] };
  if (t === 'studentenheim') return { wall: FP.klinker, brick: 1, tiles: TIL[2], gable: 1, balc: [FP.koralle, FP.tuerkis, FP.weiss, FP.senf] };
  return { wall: '#c8c0b0', plaster: 1, tiles: TIL[2], gable: 0, balc: [FP.koralle, FP.tuerkis, FP.senf, FP.rosa] };
}
function wallTex(f, x, y, w, h) {   // Putz (fein gesprenkelt), Klinker oder Holzbohlen
  const c = f.wall; R(x, y, w, h, c); if (DRY) return; const r = rnd(x * 7 + y * 3 + w);
  if (f.logs) { for (let j = y + 2; j < y + h; j += 3) { R(x, j, w, 1, sh(c, -0.28)); R(x, j - 1, w, 1, sh(c, 0.08)); } for (let j = y; j < y + h; j += 3) { P(x, j, sh(c, 0.2)); P(x + w - 1, j + 1, sh(c, -0.35)); } return; }
  if (f.brick) { for (let j = y + 2, k = 0; j < y + h; j += 3, k++) { R(x, j, w, 1, sh(c, -0.25)); for (let i = x + (k & 1 ? 2 : 0); i < x + w; i += 4) P(i, j - 1, sh(c, -0.25)); } return; }
  for (let i = 0; i < (w * h) / 9; i++) P(x + r() * w, y + r() * h, r() < 0.5 ? sh(c, -0.07) : sh(c, 0.07));
}
function plinth(x, w) { const c = FP.klinker; R(x, GY - 3, w, 3, c); if (!DRY) { R(x, GY - 2, w, 1, FP.klinker2); for (let i = x + 1; i < x + w; i += 4) P(i, GY - 3, FP.klinker2); for (let i = x + 3; i < x + w; i += 4) P(i, GY - 1, FP.klinker2); } R(x, GY - 4, w, 1, sh(c, 0.2)); }
function tileRoof(cx, half0, yTop, rh, tl, snow) {   // Satteldach mit Ziegelreihen, Traufe und Rinne
  for (let j = 0; j < rh; j++) { const half = Math.round(half0 * (j + 1) / rh), y = yTop + j, row = j % 3; R(cx - half, y, half * 2, 1, row === 2 ? tl[1] : tl[0]);
    if (!DRY && row === 0) for (let i = cx - half + ((j / 3) & 1 ? 2 : 0); i < cx + half; i += 4) P(i, y, tl[2]);
    if (!DRY && row === 1) for (let i = cx - half + ((j / 3) & 1 ? 0 : 2); i < cx + half; i += 4) P(i, y, sh(tl[1], -0.1));
    if (snow && j < rh - 3) R(cx - half, y, half * 2, 1, row === 2 ? '#dfe6ea' : '#f4f8fa'); }
  R(cx - half0 - 1, yTop + rh, half0 * 2 + 2, 2, sh(tl[1], -0.25)); R(cx - half0 - 1, yTop + rh + 2, half0 * 2 + 2, 1, '#8a8c92');   // Traufe + Dachrinne
}
function antenna(x, y) { R(x, y - 10, 1, 10, '#8a8c92'); R(x - 4, y - 9, 9, 1, '#8a8c92'); R(x - 3, y - 6, 7, 1, '#8a8c92'); R(x - 2, y - 3, 5, 1, '#8a8c92'); P(x - 4, y - 10, '#8a8c92'); P(x + 4, y - 10, '#8a8c92'); }
function drawShellHome(st) {
  const pl = st.pl, s = pl.shell, x0 = s.x0, x1 = s.x1, top = s.top, w = x1 - x0, cx = (x0 + x1) >> 1, any = st.inside > 0, b = pl.b, f = pl.fa || facade(b);
  let seas = 1; try { seas = G.calendar().season | 0; } catch (e) { /* Sommer */ } const snow = seas === 3 && (G.S.snow || 0) >= 0.25;   // 28-WINTER
  ground(pl);
  if (s.kind === 'trailer') {   // Wohnwagen: weiß mit Zierstreifen in der Farbe des Wagens, Markise, Gasflasche, Lichterkette
    const sc = f.stripe || FP.tuerkis;
    R(8, GY - 9, 10, 2, '#5a5c64'); R(6, GY - 9, 3, 5, '#5a5c64'); for (const wx of [46, 112]) { R(wx, GY - 7, 9, 7, '#1e1c22'); R(wx - 1, GY - 6, 11, 5, '#1e1c22'); R(wx + 2, GY - 5, 5, 3, '#8a8c92'); P(wx + 4, GY - 4, '#3a3c44'); R(wx - 3, GY - 9, 15, 2, sh(sc, -0.2)); }
    R(24, GY - 5, 6, 5, '#8a8478'); R(138, GY - 5, 6, 5, '#8a8478');
    R(17, 81, 134, 39, '#f2efe6'); R(16, 83, 136, 35, '#f2efe6'); R(15, 85, 138, 31, '#f2efe6'); R(17, 81, 134, 2, '#d8d2c2'); R(16, 100, 136, 3, sc); R(16, 104, 136, 1, sh(sc, -0.25)); R(16, 112, 136, 4, sh('#f2efe6', -0.12));
    R(18, 84, 132, 35, '#4a3424'); R(60, 78, 14, 3, '#c4ccd4'); R(61, 77, 12, 1, '#e0e6ea'); R(100, 77, 1, 4, '#8a8c92'); R(97, 75, 7, 1, '#8a8c92'); R(98, 73, 5, 1, '#8a8c92'); if (snow) R(17, 80, 134, 1, '#f4f8fa');
    // Markise rechts mit Lichterkette
    R(152, 84, 15, 2, sh(sc, -0.25)); for (let i = 0; i < 15; i += 2) R(152 + i, 86, 1, 4, i % 4 ? '#f2efe6' : sc); R(165, 86, 1, GY - 86, '#8a8c92');
    an(() => { if (NF > 0.3 && any) for (let i = 0; i < 4; i++) P(153 + i * 4, 91 + (i & 1), ['#ff6a5a', '#ffe070', '#6ae0a0', '#6ab8ff'][(i + blink(1)) % 4]); });
    R(153, GY - 7, 4, 7, '#c8302c'); R(154, GY - 8, 2, 1, '#8a8c92'); R(158, GY - 3, 8, 3, '#8a6a44'); R(159, GY - 6, 5, 3, '#a8845a');
    R(2, GY - 12, 5, 12, '#d8d8d0'); R(3, GY - 14, 3, 2, '#8a8c92'); return;
  }
  const kindH = s.kind === 'house' || s.kind === 'cabin' || s.kind === 'farm';
  // Nachbarhäuser beim Reihenhaus (links und rechts, in ihren Farben)
  if (b.t === 'reihenhaus' && f.nb) for (const [nx, nw, c] of [[0, x0 - 4, f.nb[0]], [x1 + 4, W - x1 - 4, f.nb[1]]]) { if (nw <= 0) continue; wallTex({ wall: c, plaster: 1 }, nx, top + 2, nw, GY - top - 2); R(nx, top + 2, nw, 2, f.tiles[1]); R(nx, top, nw, 2, f.tiles[0]);
    for (const wy of [top + 10, top + 50]) { const wx = nx + (nw >> 1) - 3; R(wx - 1, wy - 1, 8, 10, '#f4ecd8'); R(wx, wy, 6, 8, NF > 0.5 && ((wy + nx) & 2) ? '#ffe9a0' : NF > 0.5 ? '#1c2444' : SKY[0]); R(wx + 3, wy, 1, 8, '#f4ecd8'); R(wx - 2, wy + 9, 10, 1, '#d8ccb0'); } plinth(nx, nw); }
  // Schornstein (Klinker) + Rauch, wenn jemand da ist
  if (kindH || (s.kind === 'block' && f.gable)) { const chx = x1 - 30, ct = s.kind === 'block' ? top - 18 : top - 22; R(chx, ct, 7, top - 6 - ct, FP.klinker); if (!DRY) for (let j = ct + 2; j < top - 6; j += 3) R(chx, j, 7, 1, FP.klinker2); R(chx - 1, ct - 1, 9, 2, '#6a3424'); if (snow) R(chx - 1, ct - 2, 9, 1, '#f4f8fa');
    if (any && !DRY) an(() => { for (let i = 0; i < 4; i++) { const k = (T * 3 + i * 5) % 20; g.globalAlpha = 0.5 * (1 - k / 20); R(chx + 2 + Math.sin(k * 0.5 + i) * 2 + k * 0.25, ct - 3 - k, 3 + (k > 8 ? 1 : 0), 2, '#f2efe6'); g.globalAlpha = 1; } }); }
  // Außenwand (Rahmen um den Schnitt)
  wallTex(f, x0 - 3, top - 3, w + 6, 3); wallTex(f, x0 - 3, top, 3, GY - top); wallTex(f, x1, top, 3, GY - top); R(x0 - 3, top - 3, 1, GY - top + 3, sh(f.wall, 0.2)); R(x1 + 2, top - 3, 1, GY - top + 3, sh(f.wall, -0.25));
  if (s.kind !== 'cabin') plinth(x0 - 3, w + 6);
  R(x0 - 1, top - 1, w + 2, GY - top + 1, '#4a3424');
  // Dach
  if (kindH) { const rh = s.kind === 'farm' ? 26 : 24, hw = Math.round(w / 2 + 6); tileRoof(cx, hw, top - 3 - rh, rh - 1, f.tiles || TIL[0], snow);
    R(cx - 5, top - 16, 11, 10, sh(f.wall, -0.1)); R(cx - 4, top - 15, 9, 8, '#5e4226'); R(cx - 3, top - 14, 7, 6, any && NF > 0.3 ? '#ffe9a0' : SKY[0]); R(cx, top - 14, 1, 6, '#5e4226'); R(cx - 3, top - 11, 7, 1, '#5e4226'); R(cx - 6, top - 17, 13, 2, (f.tiles || TIL[0])[1]);
    if (s.kind !== 'farm') antenna(cx - 22, top - 3 - Math.round(rh * 0.55));
    if (s.kind === 'farm') { R(cx - 1, top - 3 - rh - 5, 1, 6, '#3a3c44'); R(cx - 4, top - 3 - rh - 6, 7, 1, '#3a3c44'); R(cx + 1, top - 3 - rh - 9, 3, 3, '#3a3c44'); }
    // Fallrohr links, Außenlampe neben dem Eingang rechts
    R(x0 - 5, top - 2, 2, GY - top, '#8a8c92'); R(x0 - 6, GY - 3, 3, 2, '#8a8c92'); R(x1 + 3, GY - 22, 3, 4, '#3a3c44'); R(x1 + 3, GY - 21, 3, 2, NF > 0.3 ? '#fff2b0' : '#d8d2c2'); if (NF > 0.3) glow(x1 + 4, GY - 20, 12, '#ffd890', 0.35 * NF); }
  else if (s.kind === 'modern') { const fr = f.frame || '#8a5a34'; R(x0 - 9, top - 8, w + 18, 5, '#e8e4d8'); R(x0 - 9, top - 8, w + 18, 1, '#c8c2b2'); R(x0 - 9, top - 4, w + 18, 1, fr); if (!DRY) for (let i = x0 - 8; i < x1 + 8; i += 3) P(i, top - 7, '#b0a68e'); if (snow) R(x0 - 9, top - 9, w + 18, 1, '#f4f8fa');
    R(x0 + 20, top - 14, 26, 6, '#e8e4d8'); R(x0 + 20, top - 15, 26, 1, '#c8c2b2'); R(x0 + 22, top - 13, 22, 4, '#5a8ea8'); R(x0 + 22, top - 13, 22, 1, '#8ab8d0'); antenna(x1 - 30, top - 8); R(x1 + 3, GY - 22, 3, 4, '#3a3c44'); R(x1 + 3, GY - 21, 3, 2, NF > 0.3 ? '#fff2b0' : '#d8d2c2'); if (NF > 0.3) glow(x1 + 4, GY - 20, 12, '#ffd890', 0.35 * NF); }
  else if (s.kind === 'block') {
    if (f.gable) { const rh = Math.max(8, Math.min(18, top - 4)), hw = Math.round(w / 2 + 6); tileRoof(cx, hw, top - 3 - rh, rh - 1, f.tiles, snow); antenna(x0 + 30, top - 3 - Math.round(rh * 0.5)); if (rh > 12) antenna(x1 - 46, top - 3 - Math.round(rh * 0.6)); }
    else { R(x0 - 5, top - 7, w + 10, 4, '#6a6c74'); R(x0 - 5, top - 7, w + 10, 1, '#8a8c92'); antenna(x0 + 18, top - 7); R(x1 - 40, top - 12, 12, 5, '#8a8478'); R(x1 - 39, top - 13, 10, 1, '#6a6458'); }
    let k = 0; for (const rm of pl.rooms) if (rm.x + rm.w > x1 - 4) { const bc = f.balc[(k++ + (b.id & 3)) % 4]; R(x1 + 3, rm.fy - 9, 7, 1, '#5a5c64'); R(x1 + 3, rm.fy - 1, 7, 2, '#8a8478'); R(x1 + 4, rm.fy - 8, 5, 6, bc); R(x1 + 4, rm.fy - 8, 5, 1, sh(bc, 0.2)); R(x1 + 9, rm.fy - 9, 1, 9, '#5a5c64');
      if ((rm.seed >> 2) & 1) { R(x1 + 4, rm.fy - 12, 3, 3, '#b0603c'); P(x1 + 5, rm.fy - 13, '#e0509a'); P(x1 + 6, rm.fy - 14, '#3e8a48'); } else if ((rm.seed >> 3) & 1) { R(x1 + 6, rm.fy - 11, 3, 4, ['#3e68a4', '#f2efe6', '#e0509a'][rm.seed % 3]); } }
    R(x0 - 5, top - 2, 2, GY - top, '#8a8c92'); }
  // Garten / Straße
  if (s.kind === 'cabin') { pine(8); pine(158); R(x0 - 12, GY - 6, 7, 6, '#8a5a34'); R(x0 - 12, GY - 4, 7, 1, '#6a4428'); R(x0 - 11, GY - 9, 5, 3, '#a8744a'); if (!DRY) for (let i = 0; i < 3; i++) R(x0 - 13 + i * 2, GY - 10 - i, 1, 1, '#c8a060'); }
  else if (s.kind === 'block') { R(2, GY - 8, 6, 8, '#3e7a48'); R(1, GY - 6, 8, 4, '#3e7a48'); R(3, GY - 9, 3, 1, '#56a258'); R(160, GY - 9, 6, 9, '#2e8a3e'); R(160, GY - 9, 6, 1, '#3e9a4e'); R(161, GY - 7, 4, 1, '#1e6a2e'); }
  else if (b.t !== 'reihenhaus') { for (let i = 1; i < x0 - 6; i += 3) { R(i, GY - 6, 2, 6, '#f2efe6'); P(i, GY - 7, '#f2efe6'); } R(0, GY - 4, Math.max(0, x0 - 6), 1, '#d8d2c2'); for (let i = x1 + 7; i < W; i += 3) { R(i, GY - 6, 2, 6, '#f2efe6'); P(i, GY - 7, '#f2efe6'); } R(x1 + 6, GY - 4, W - x1 - 6, 1, '#d8d2c2'); }
}
function drawShell(st) {
  if (st.pl.home && st.pl.shell.kind !== 'shop') return drawShellHome(st);   // INNEN
  const pl = st.pl, s = pl.shell, x0 = s.x0, x1 = s.x1, top = s.top, w = x1 - x0, cx = (x0 + x1) >> 1, any = st.inside > 0, b = pl.b;
  ground(pl);
  if (s.kind === 'trailer') {
    R(8, GY - 9, 10, 2, '#5a5c64'); R(6, GY - 9, 3, 5, '#5a5c64'); R(46, GY - 7, 9, 7, '#1e1c22'); R(45, GY - 6, 11, 5, '#1e1c22'); R(48, GY - 5, 5, 3, '#8a8c92'); R(112, GY - 7, 9, 7, '#1e1c22'); R(111, GY - 6, 11, 5, '#1e1c22'); R(114, GY - 5, 5, 3, '#8a8c92'); R(24, GY - 5, 6, 5, '#8a8478'); R(138, GY - 5, 6, 5, '#8a8478');
    R(17, 81, 134, 39, '#f0ece0'); R(16, 83, 136, 35, '#f0ece0'); R(17, 81, 134, 2, '#d8d2c2'); R(16, 100, 136, 3, '#3fa8a0'); R(16, 104, 136, 1, '#e07a2c'); R(18, 84, 132, 35, '#4a3424'); R(60, 78, 14, 3, '#c4ccd4'); R(100, 77, 1, 4, '#8a8c92'); R(97, 75, 7, 1, '#8a8c92'); R(98, 73, 5, 1, '#8a8c92');
    R(152, GY - 3, 8, 3, '#8a6a44'); R(152, GY - 6, 4, 3, '#8a6a44');
    const fx = 161; R(fx, GY - 6, 1, 6, '#e0509a'); R(fx - 1, GY - 10, 4, 4, '#ff7ab0'); R(fx + 2, GY - 13, 1, 4, '#ff7ab0'); R(fx + 2, GY - 14, 2, 1, '#ff7ab0'); P(fx + 4, GY - 14, '#1e1c22');
    R(2, GY - 12, 5, 12, '#d8d8d0'); R(3, GY - 14, 3, 2, '#8a8c92'); return;
  }
  // Schornstein + Rauch (wenn jemand da ist)
  if (s.kind === 'house' || s.kind === 'cabin' || s.kind === 'farm') { const chx = x1 - 30; R(chx, top - 22, 7, 16, '#8a4630'); R(chx - 1, top - 23, 9, 2, '#6a3424'); if (any && !DRY) an(() => { for (let i = 0; i < 4; i++) { const f = (T * 3 + i * 5) % 20; g.globalAlpha = 0.5 * (1 - f / 20); R(chx + 2 + Math.sin(f * 0.5 + i) * 2 + f * 0.25, top - 25 - f, 3 + (f > 8 ? 1 : 0), 2, '#f2efe6'); g.globalAlpha = 1; } }); }
  R(x0 - 3, top - 3, w + 6, GY - top + 3, s.wall); R(x0 - 3, top - 3, 1, GY - top + 3, sh(s.wall, 0.2)); R(x1 + 2, top - 3, 1, GY - top + 3, sh(s.wall, -0.25));
  if (!DRY && (s.kind === 'house')) for (let j = top; j < GY; j += 4) { R(x0 - 3, j, 2, 1, sh(s.wall, -0.2)); R(x1 + 1, j, 2, 1, sh(s.wall, -0.2)); }
  R(x0 - 1, top - 1, w + 2, GY - top + 1, '#4a3424');
  const rc = s.roof, rd = sh(rc, -0.22), rl = sh(rc, 0.16);
  if (s.kind === 'house' || s.kind === 'cabin' || s.kind === 'farm') { const rh = s.kind === 'farm' ? 26 : 24, hw = w / 2 + 6; for (let j = 0; j < rh; j++) { const k = (j + 1) / rh, half = s.kind === 'farm' ? hw * (k < 0.45 ? 0.62 * k / 0.45 : 0.62 + 0.38 * (k - 0.45) / 0.55) : hw * k; R(cx - half, top - 3 - rh + j, half * 2, 1, j % 4 === 3 ? rd : rc); if (j % 4 === 0) R(cx - half, top - 3 - rh + j, half * 2, 1, rl); } R(cx - hw, top - 4, hw * 2, 2, rd);
    R(cx - 4, top - 15, 9, 8, '#5e4226'); R(cx - 3, top - 14, 7, 6, any && NF > 0.3 ? '#ffe9a0' : SKY[0]); R(cx, top - 14, 1, 6, '#5e4226'); if (s.kind === 'farm') { R(cx - 1, top - 3 - rh - 5, 1, 6, '#3a3c44'); R(cx - 4, top - 3 - rh - 6, 7, 1, '#3a3c44'); R(cx + 1, top - 3 - rh - 9, 3, 3, '#3a3c44'); } }
  else if (s.kind === 'modern') { R(x0 - 9, top - 8, w + 18, 5, '#f4f0e6'); R(x0 - 9, top - 8, w + 18, 1, '#c8c2b2'); R(x0 - 9, top - 4, w + 18, 1, '#a8a292'); R(x0 + 20, top - 14, 26, 6, '#e8e4d8'); R(x0 + 20, top - 15, 26, 1, '#c8c2b2'); R(x1 - 30, top - 22, 1, 14, '#8a8c92'); R(x1 - 34, top - 21, 9, 1, '#8a8c92'); R(x1 - 33, top - 18, 7, 1, '#8a8c92'); }
  else if (s.kind === 'block') { R(x0 - 5, top - 7, w + 10, 4, rc); R(x0 - 5, top - 7, w + 10, 1, rl); R(x0 + 18, top - 13, 1, 6, '#8a8c92'); R(x0 + 14, top - 13, 9, 1, '#8a8c92'); R(x0 + 15, top - 11, 7, 1, '#8a8c92'); R(x1 - 40, top - 12, 12, 5, '#8a8478'); R(x1 - 39, top - 13, 10, 1, '#6a6458'); for (const rm of pl.rooms) if (rm.x + rm.w > x1 - 4) { R(x1 + 3, rm.fy - 9, 6, 1, '#5a5c64'); R(x1 + 3, rm.fy - 1, 6, 2, '#8a8478'); R(x1 + 8, rm.fy - 9, 1, 9, '#5a5c64'); R(x1 + 5, rm.fy - 9, 1, 9, '#5a5c64'); if ((rm.seed >> 2) & 1) { R(x1 + 4, rm.fy - 4, 3, 3, '#b0603c'); P(x1 + 5, rm.fy - 5, '#e0509a'); } } }
  else { R(x0 - 6, top - 7, w + 12, 4, rc); R(x0 - 6, top - 7, w + 12, 1, rl); if (!DRY) for (let i = x0 - 6; i < x1 + 6; i += 6) { R(i, top - 3, 3, 2, s.signC); R(i + 3, top - 3, 3, 2, '#f2efe6'); }
    shopSign(st, false); }
  // Garten / Straße
  if (s.kind === 'shop') { if (x0 > 30) { tree(x0 - 18); streetlamp(x1 + 14); R(x1 + 22, GY - 7, 12, 2, '#8a5a34'); R(x1 + 23, GY - 5, 1, 5, '#4a4c54'); R(x1 + 32, GY - 5, 1, 5, '#4a4c54'); } else streetlamp(x1 + 7); }
  else if (s.kind === 'cabin') { pine(8); pine(158); R(x0 - 12, GY - 6, 7, 6, '#8a5a34'); R(x0 - 12, GY - 4, 7, 1, '#6a4428'); R(x0 - 11, GY - 9, 5, 3, '#a8744a'); }
  else if (s.kind === 'block') { R(2, GY - 8, 6, 8, '#3e7a48'); R(1, GY - 6, 8, 4, '#3e7a48'); }
  else { for (let i = 1; i < x0 - 4; i += 3) { R(i, GY - 6, 2, 6, '#f2efe6'); P(i, GY - 7, '#f2efe6'); } R(0, GY - 4, x0 - 4, 1, '#d8d2c2'); for (let i = x1 + 5; i < W; i += 3) { R(i, GY - 6, 2, 6, '#f2efe6'); P(i, GY - 7, '#f2efe6'); } R(x1 + 4, GY - 4, W - x1 - 4, 1, '#d8d2c2'); }
}

// ---------- ein Bild der Bühne ----------
function selMark(st) {
  if (st.sel) { const h = st.hits.find(q => q.p.id === st.sel); if (h) { const bx = h.x + 6, by = Math.max(6, h.y - 3 - (blink(3) & 1)); R(bx - 3, by - 5, 7, 3, '#3a2210'); R(bx - 2, by - 2, 5, 1, '#3a2210'); R(bx - 1, by - 1, 3, 1, '#3a2210'); P(bx, by, '#3a2210'); R(bx - 2, by - 4, 5, 2, '#ffd27a'); R(bx - 1, by - 2, 3, 1, '#ffd27a'); P(bx, by - 1, '#ffd27a'); } }
}
// ---------- Wohnhäuser: Bild aus Zwischenspeichern (INNEN) ----------
// Stehendes (Hülle, Räume, Möbel, Licht) wird nur neu gemalt, wenn sich etwas ändert (Bewohner, Uhrzeit je 15 Min., Besitz); jedes Bild malt nur Bewegtes und die Figuren.
function figProps(F, f, s, x, y) {   // Tätigkeit sichtbar machen: Buch, Strickzeug, Gitarre, Spielkonsole
  const th = F.kid === 2 ? 5 : F.kid ? 6 : 7, lh = F.kid === 2 ? 3 : F.kid ? 4 : 5, ph = f.p.id;
  if ((f.role === 'read' || (f.st === 'read' && s.pose === 'sitF')) && s.pose === 'sitF') { const by = y - 3 - th + 2, c = ['#c8302c', '#2c58b0', '#2e8a44', '#7a4ab0'][ph & 3]; R(x - 4, by, 9, 5, c); R(x - 3, by, 3, 4, '#f6f2e8'); R(x + 1, by, 3, 4, '#f6f2e8'); R(x, by, 1, 5, sh(c, -0.3)); P(x - 2, by + 1, '#b8b0a0'); P(x + 2, by + 2, '#b8b0a0');
    const fl = blink(0.35, ph) % 6; if (fl === 0) R(x - 1 + (blink(6) % 3), by - 1, 1, 4, '#ffffff'); }
  else if (f.role === 'knit' && s.pose === 'sitF') { const by = y - 3 - th + 2, yc = ['#c8302c', '#3e68a4', '#e0509a', '#6a7438'][ph & 3], o = blink(3, ph) & 1; R(x - 2, by + 2, 5, 3, yc); R(x - 2, by + 4, 5, 1, sh(yc, -0.2)); P(x - 4 + o, by, '#c4ccd4'); P(x - 3 + o, by + 1, '#c4ccd4'); P(x + 4 - o, by, '#c4ccd4'); P(x + 3 - o, by + 1, '#c4ccd4'); P(x + 3, by + 5, yc); P(x + 4, by + 6, yc); }
  else if (f.role === 'guitar') { const hy = y - 1 - lh, c = (M.hs * 7 + 75 * 131) & 1 ? '#c8302c' : '#d8842c'; R(x - 4, hy - 4, 5, 4, c); R(x - 3, hy - 5, 3, 1, c); P(x - 2, hy - 3, '#2a1c14'); R(x - 3, hy - 2, 3, 1, '#e8dcc0'); for (let i = 0; i < 7; i++) P(x + 1 + i, hy - 5 - (i >> 1), '#6a3e22'); R(x + 7, hy - 9, 2, 2, '#2a1c14'); P(x - 1 + (blink(4, ph) & 1), hy - 3 - (blink(4, ph) & 1), F.skin); notes(x + 4, hy - 16); }
  else if (f.role === 'game' && s.pose === 'floor') { const hy = y - 4; R(x - 2, hy, 5, 2, '#2a2a30'); P(x - 1, hy, '#c8302c'); P(x + 2, hy + (blink(5, ph) & 1), '#f0c82c'); }
}
function roomKey(st, rm) { let k = (rm.lit ? 1 : 0) + (rm.tvOnly ? 't' : '') + (rm.allAsleep ? 'z' : '') + '|' + Math.floor(HOUR) + '|' + Math.round(NF * 10) + '|' + (window.DINGE ? DINGE.ver : 0) + '|' + (st.pl.b.closed ? 1 : 0) + '|' + st.dirtyN + '|' + LG(); for (const i in rm.used) k += ',' + i; for (const q in rm.occ) k += q[0] + q[1] + rm.occ[q]; return k; }
function prepLit(st) { const closed = !!st.pl.b.closed, late = HOUR >= 21.5 || HOUR < 5;
  for (const rm of st.pl.rooms) { const tvw = (rm.occ.tv || 0) + (rm.occ.tvk || 0); rm.tvOnly = !closed && late && NF > 0.5 && rm.awake > 0 && tvw >= rm.awake; rm.lit = !closed && NF > 0.15 && (rm.biz && !st.pl.home ? (st.open || rm.ppl > 0) : rm.awake > 0) && !rm.tvOnly; } }
function cv0(st, k) { let c = st[k]; if (!c) { c = st[k] = document.createElement('canvas'); c.width = W; c.height = H; } return c.getContext('2d'); }
function beam(x0, y0, w, x1, y1, col, a0, a1) {   // Lichtstreifen vom Fenster schräg auf den Boden
  const gr = g.createLinearGradient(0, y0, 0, y1), c = hx(col); gr.addColorStop(0, 'rgba(' + c + ',' + a0 + ')'); gr.addColorStop(1, 'rgba(' + c + ',' + a1 + ')');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w, y0); g.lineTo(x1 + w + 4, y1); g.lineTo(x1 - 2, y1); g.closePath(); g.fill(); }
function cone(x, y, fy, col, a) { const gr = g.createLinearGradient(0, y, 0, fy), c = hx(col); gr.addColorStop(0, 'rgba(' + c + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + c + ',' + (a * 0.25) + ')'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 3, y); g.lineTo(x + 19, fy); g.lineTo(x - 18, fy); g.closePath(); g.fill();
  const e = g.createRadialGradient(x, fy, 0, x, fy, 20); e.addColorStop(0, 'rgba(' + c + ',' + (a * 0.9) + ')'); e.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = e; g.fillRect(x - 20, fy - 4, 40, 6); }
const clipR = rm => { g.save(); g.beginPath(); g.rect(rm.x, rm.y, rm.w, rm.h + 2); g.clip(); };
function buildShell(st) { const g0 = g; LAY = 1; g = cv0(st, 'cShell'); g.clearRect(0, 0, W, H); ASINK = st.animS = []; try { drawShell(st); } catch (e) { if (!st.err) { st.err = 1; console.error('HAUS Hülle', e); } } ASINK = null; LAY = 0; g = g0; }
function buildRoom(st, rm) {   // einen Raum in die vier Zwischenspeicher malen (Hinten, Vorn, Dunkel, Licht)
  const g0 = g, closed = !!st.pl.b.closed; M = rm; resetRoom(rm); LAY = 1;
  for (const k of ['cBack', 'cFront', 'cDark', 'cGlow']) cv0(st, k).clearRect(rm.x, rm.y, rm.w, rm.h + 2);
  g = cv0(st, 'cBack'); clipR(rm); ASINK = rm.animB = []; try { ROOMS[rm.kind](); } catch (e) { if (!st.err) { st.err = 1; console.error('HAUS', rm.kind, e); } } g.restore();
  const frS = rm.front; rm.front = []; g = cv0(st, 'cFront'); clipR(rm); ASINK = rm.animF = []; for (const fn of frS) { try { fn(); } catch (e) { /* egal */ } }
  if (rm.unit >= 0) { const n = String(rm.unit + 1); R(rm.x + rm.w - txtW(n) - 5, rm.y + 2, txtW(n) + 4, 7, '#f2efe6'); R(rm.x + rm.w - txtW(n) - 5, rm.y + 8, txtW(n) + 4, 1, '#c8c0a8'); txt(n, rm.x + rm.w - txtW(n) - 3, rm.y + 3, '#4a3424'); }
  g.restore(); ASINK = null; LAY = 0; rm.front = frS;
  g = cv0(st, 'cDark'); const dk = rm.lit ? 0 : rm.tvOnly ? 0.5 * NF : 0.58 * NF; if (dk > 0) { g.fillStyle = 'rgba(10,12,40,' + dk.toFixed(3) + ')'; g.fillRect(rm.x, rm.y, rm.w, rm.h + 2); } if (closed) { g.fillStyle = 'rgba(70,64,56,.45)'; g.fillRect(rm.x, rm.y, rm.w, rm.h + 2); }
  g = cv0(st, 'cGlow'); clipR(rm); const day = NF < 0.3 && HOUR > 6.5 && HOUR < 18.5, moon = NF > 0.6;
  for (const wn of rm.wins) { const [wx, wy, ww, wh] = wn, d = day ? (HOUR < 12 ? 1 : -1) * Math.round(8 + Math.abs(HOUR - 12) * 1.5) : 9;
    if (day) beam(wx, wy + wh, ww, wx + d, rm.fy, '#fff0c0', 0.16, 0.05); else if (moon && !rm.lit) { beam(wx, wy + wh, ww, wx + d, rm.fy, '#9ab4ff', 0.1, 0.03); glow(wx + ww / 2, wy + wh / 2, ww, '#8aa4ff', 0.1); } }
  for (const l of rm.lamps) { if (l[5] === 'tv') continue; const always = l[4];
    if (rm.lit) { if (l[5] === 'pend' || l[5] === 'cone') cone(l[0], l[1], rm.fy, l[2], 0.13 * Math.max(NF, 0.25)); glow(l[0], l[1], l[3], l[2], (always ? 0.24 : 0.27) * Math.max(NF, 0.25)); }
    else if (always) glow(l[0], l[1], l[3], l[2], 0.45 * Math.max(NF, 0.3)); }
  if (rm.lit) { g.fillStyle = 'rgba(255,196,110,' + (0.07 * NF).toFixed(3) + ')'; g.fillRect(rm.x, rm.y, rm.w, rm.h + 2); }
  g.restore(); g = g0; rm.tvL = rm.lamps.filter(l => l[5] === 'tv');
}
const callA = L => { if (!L) return; LAY = 2; INA++; for (const fn of L) { try { fn(); } catch (e) { /* egal */ } } INA--; LAY = 0; };
function renderHome(st) {
  const pl = st.pl; g = st.bctx; DRY = 0; setTime(); g.clearRect(0, 0, W, H); const t0 = performance.now();
  if (!st.skyCv) { st.skyCv = document.createElement('canvas'); st.skyCv.width = W; st.skyCv.height = H; st.skyT = -9; } if (T - st.skyT > 1.2 || T < st.skyT) { st.skyT = T; g = st.skyCv.getContext('2d'); LAY = 0; sky(); g = st.bctx; } g.drawImage(st.skyCv, 0, 0);
  prepLit(st); let seas = 1; try { seas = G.calendar().season | 0; } catch (e) { /* egal */ }
  const sk = st.sig + '|' + Math.round(NF * 10) + '|' + Math.floor(HOUR) + '|' + (st.inside > 0) + '|' + seas + '|' + st.dirtyN; if (sk !== st.sk || !st.cShell) { st.sk = sk; buildShell(st); }
  // geänderte Räume neu cachen (beim Öffnen alle, danach höchstens so viele, wie in ~6 ms passen)
  const first = !st.cBack || st.ckPl !== pl; st.ckPl = pl; let n = 0;
  for (const rm of pl.rooms) { const k = roomKey(st, rm); if (k === rm.ck) continue; if (!first && n > 0 && performance.now() - t0 > 6) break; rm.ck = k; buildRoom(st, rm); n++; }
  g = st.bctx;
  g.drawImage(st.cShell, 0, 0); callA(st.animS);
  if (NF > 0) { g.fillStyle = 'rgba(14,18,52,' + (0.5 * NF) + ')'; g.fillRect(0, 0, W, H); }
  g.drawImage(st.cBack, 0, 0); st.hits = [];
  for (const rm of pl.rooms) { if (!rm.animB) continue; M = rm; clipR(rm); callA(rm.animB);
    const fs = st.figs.filter(f => f.rm === rm).sort((a, c) => (rm.slots[a.si] ? rm.slots[a.si].y : 0) - (rm.slots[c.si] ? rm.slots[c.si].y : 0));
    for (const f of fs) { const s = rm.slots[f.si]; if (!s) continue; const F = figOf(f.p), moving = (f.st === 'cook' || f.st === 'play' || f.st === 'game') ? (blink(1.6, f.p.id) % 3 === 0 ? 1 : 0) : 0;
      const hgt = drawFig(F, s.pose, s.x, s.y, s.dir, moving, f.zz ? (s.pose === 'lie' ? '' : 'zz') : s.outfit || ''); figProps(F, f, s, s.x, s.y); st.hits.push({ p: f.p, x: s.x - 6, y: s.y - hgt, w: 13, h: hgt, st: f.st, rm }); }
    g.restore(); }
  g.drawImage(st.cFront, 0, 0);
  for (const rm of pl.rooms) if (rm.animF && rm.animF.length) { M = rm; clipR(rm); callA(rm.animF); g.restore(); }
  g.drawImage(st.cDark, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(st.cGlow, 0, 0); g.globalCompositeOperation = 'source-over';
  for (const rm of pl.rooms) if (rm.tvL && rm.tvL.length) { clipR(rm); for (const l of rm.tvL) { const fl = 0.78 + 0.22 * Math.sin(T * 9 + l[0]) * Math.sin(T * 3.7 + l[1]), col = ['#a8c8ff', '#c8d8ff', '#90b0f0', '#b8c0ff'][blink(0.55, l[0]) % 4]; glow(l[0], l[1], l[3] * (rm.tvOnly ? 1.25 : 1), col, (rm.tvOnly ? 0.5 : 0.2) * fl * Math.max(NF, 0.35)); } g.restore(); }
  selMark(st); st.frMs = performance.now() - t0; st.frN = n;
}
function renderScene(st) {
  if (st.mode !== 'garden' && st.pl.home) return renderHome(st);   // INNEN
  const pl = st.pl; g = st.bctx; DRY = 0; setTime(); g.clearRect(0, 0, W, H);
  if (st.mode === 'garden') { if (!st.skyCv) { st.skyCv = document.createElement('canvas'); st.skyCv.width = W; st.skyCv.height = H; st.skyT = -9; } if (T - st.skyT > 1.2 || T < st.skyT) { st.skyT = T; g = st.skyCv.getContext('2d'); sky(); g = st.bctx; } g.drawImage(st.skyCv, 0, 0); try { renderGarden(st); } catch (e) { if (!st.err) { st.err = 1; console.error('HAUS Garten', e); } } selMark(st); return; }
  const p0 = performance.now(); if (!st.skyCv) { st.skyCv = document.createElement('canvas'); st.skyCv.width = W; st.skyCv.height = H; st.skyT = -9; } if (T - st.skyT > 1.2 || T < st.skyT) { st.skyT = T; g = st.skyCv.getContext('2d'); sky(); g = st.bctx; } g.drawImage(st.skyCv, 0, 0); const p1 = performance.now(); drawShell(st); st.prof = [p1 - p0, performance.now() - p1, 0, {}];
  if (NF > 0) { g.fillStyle = 'rgba(14,18,52,' + (0.5 * NF) + ')'; g.fillRect(0, 0, W, H); if (pl.shell.kind === 'shop' && NF > 0.3 && !pl.b.closed && st.open) shopSign(st, true); }
  const closed = !!pl.b.closed; st.hits = [];
  for (const rm of pl.rooms) {
    M = rm; rm.slots = []; rm.front = []; rm.lamps = []; rm.lit = !closed && NF > 0.15 && (rm.biz && !pl.home ? (st.open || rm.ppl > 0) : rm.awake > 0);
    g.save(); g.beginPath(); g.rect(rm.x, rm.y, rm.w, rm.h + 2); g.clip();
    const q0 = performance.now(); try { ROOMS[rm.kind](); } catch (e) { if (!st.err) { st.err = 1; console.error('HAUS', rm.kind, e); } } st.prof[3][rm.kind] = (st.prof[3][rm.kind] || 0) + performance.now() - q0;
    const fs = st.figs.filter(f => f.rm === rm).sort((a, c) => (rm.slots[a.si] ? rm.slots[a.si].y : 0) - (rm.slots[c.si] ? rm.slots[c.si].y : 0));
    for (const f of fs) { const s = rm.slots[f.si]; if (!s) continue; const F = figOf(f.p), pose = s.pose === 'dance' ? 'dance' : s.pose, moving = s.pose === 'dance' ? blink(3, f.p.id) & 1 : (f.st === 'work' || f.st === 'bake' || f.st === 'serve' || f.st === 'cook' || f.st === 'play' || f.st === 'teach' || f.st === 'doc') ? (blink(1.6, f.p.id) % 3 === 0 ? 1 : 0) : 0;
      const hgt = drawFig(F, pose, s.x, s.y, s.dir, moving, f.zz ? (pose === 'lie' ? '' : 'zz') : s.outfit || ''); st.hits.push({ p: f.p, x: s.x - 6, y: s.y - hgt, w: 13, h: hgt, st: f.st, rm }); }
    for (const fn of rm.front) fn();
    if (rm.unit >= 0) { const n = String(rm.unit + 1); R(rm.x + rm.w - txtW(n) - 5, rm.y + 2, txtW(n) + 4, 7, '#f2efe6'); txt(n, rm.x + rm.w - txtW(n) - 3, rm.y + 3, '#4a3424'); }
    if (closed) { g.fillStyle = 'rgba(70,64,56,.45)'; g.fillRect(rm.x, rm.y, rm.w, rm.h + 2); R(rm.x, rm.y, 6, 1, '#e8e4d8'); P(rm.x + 1, rm.y + 1, '#e8e4d8'); P(rm.x + 2, rm.y + 2, '#e8e4d8'); P(rm.x, rm.y + 3, '#e8e4d8'); P(rm.x + 3, rm.y + 3, '#e8e4d8'); R(rm.x + rm.w - 5, rm.y, 5, 1, '#e8e4d8'); P(rm.x + rm.w - 2, rm.y + 1, '#e8e4d8'); P(rm.x + rm.w - 3, rm.y + 2, '#e8e4d8'); }
    const dk = rm.dim ? Math.max(rm.dim, rm.lit || NF < 0.15 ? 0 : 0.64 * NF) : rm.lit ? 0 : 0.64 * NF;
    if (dk > 0) { g.fillStyle = 'rgba(10,12,40,' + dk + ')'; g.fillRect(rm.x, rm.y, rm.w, rm.h + 2); }
    for (const l of rm.lamps) { const always = l[4]; if (rm.lit && !rm.dim) glow(l[0], l[1], l[3], l[2], (l[2] === '#e8fff0' ? 0.13 : always ? 0.24 : 0.27) * Math.max(NF, 0.25)); else if (always) glow(l[0], l[1], l[3], l[2], rm.dim ? 0.4 : 0.45 * Math.max(NF, 0.3)); }
    if (rm.lit && !rm.dim) { g.fillStyle = 'rgba(255,196,110,' + (0.07 * NF) + ')'; g.fillRect(rm.x, rm.y, rm.w, rm.h + 2); }
    g.restore();
  }
  selMark(st);
}

// ---------- Garten-Ansicht (Umschalter „Innen / Garten“): Haus von außen, davor der Garten je nach Bewohnern, Jahreszeit, Tageszeit ----------
const hasGarden = b => { try { const d = SIM.BDEF[b.t]; return !!(d && d.cap && (b.t === 'wohnwagen' || HOUSE[b.t] || d.units)); } catch (e) { return false; } };
let SEAS = 1, RAIN = 0, SNO = 0, SNF = 0;   // 28-WINTER: SNO = Schnee liegt, SNF = es schneit
const GH = 86;   // Hauskante / Beginn des Rasens
function gTree(x, by, big) {
  const tr = '#6a4a2a'; R(x, by - (big ? 16 : 11), big ? 3 : 2, big ? 16 : 11, tr); R(x + 1, by - (big ? 16 : 11), 1, big ? 16 : 11, sh(tr, -0.2)); const cy = by - (big ? 28 : 19), rw = big ? 13 : 8;
  if (SNO) { for (const [a, b2, c] of [[-6, 3, 7], [1, 1, 8], [-3, -4, 4], [3, -5, 3]]) { R(x + a, cy + 8 + b2, c, 1, tr); R(x + a, cy + 7 + b2, c, 1, '#f4f8fa'); } R(x - 1, cy + 3, 1, 8, tr); R(x + 3, cy + 1, 1, 9, tr); return; }
  const c = SEAS === 2 ? '#d8862c' : SEAS === 0 ? '#6ab058' : '#3e8a48', c2 = SEAS === 2 ? '#e8a83c' : SEAS === 0 ? '#8acc6a' : '#56a258', c3 = SEAS === 2 ? '#b8601c' : '#2e6e3a';
  R(x - rw + 3, cy, rw * 2 - 4, 14, c); R(x - rw + 1, cy + 3, rw * 2, 8, c); R(x - rw + 5, cy - 2, rw * 2 - 8, 2, c); R(x - rw + 4, cy + 1, 6, 4, c2); R(x + 1, cy + 4, 5, 3, c2); R(x - rw + 2, cy + 9, rw * 2 - 3, 2, c3); R(x - 2, cy + 12, 6, 2, c3);
  if (SEAS === 0 && !DRY) { const r = rnd(x * 7); for (let i = 0; i < 12; i++) P(x - rw + 2 + r() * (rw * 2 - 3), cy + r() * 12, r() < 0.5 ? '#ffd8e8' : '#fff'); }
  if (SEAS === 1 && big && !DRY) { const r = rnd(x * 5); for (let i = 0; i < 5; i++) R(x - rw + 3 + r() * (rw * 2 - 6), cy + 4 + r() * 7, 2, 2, '#c8302c'); }
  if (SEAS === 2 && !DRY) for (let i = 0; i < 4; i++) { const f = (T * 5 + i * 9) % 30; P(x - rw + 2 + i * 6 + Math.sin(f * 0.4 + i) * 2, cy + 12 + f, i & 1 ? '#d8862c' : '#b8601c'); }
}
function gFlowers(x, y, w, seed) { if (DRY) return; const r = rnd(seed); if (SNO) { for (let i = x; i < x + w; i += 5) R(i, y - 2, 4, 2, '#f4f8fa'); return; } R(x, y - 1, w, 2, '#6a4a30'); for (let i = x + 1; i < x + w - 1; i += 3) { const k = r(); R(i, y - 3 - (k * 2 | 0), 1, 3 + (k * 2 | 0), '#3e7a3a'); if (SEAS !== 2 || k < 0.4) P(i, y - 4 - (k * 2 | 0), ['#e0509a', '#f0c82c', '#f2efe6', '#c8302c', '#7a4ab0', '#ff8a3c'][(r() * 6) | 0]); if (k > 0.6) P(i + 1, y - 2, '#4e9a48'); } }
function gGnome(x, y) { R(x, y - 5, 4, 5, '#2c58b0'); R(x, y - 8, 4, 3, '#eab890'); R(x, y - 7, 4, 2, '#f2efe6'); P(x + 1, y - 8, '#2a1c18'); P(x + 2, y - 8, '#2a1c18'); R(x, y - 10, 4, 2, '#c8302c'); R(x + 1, y - 12, 2, 2, '#c8302c'); P(x + 2, y - 13, SNO ? '#fff' : '#c8302c'); R(x - 1, y - 1, 6, 1, '#4a3020'); P(x + 4, y - 4, '#8a5a34'); }
function gDog(x, y, s) { const c = ['#b8844a', '#f2efe6', '#3a2a20', '#d8b070'][s & 3], d = sh(c, -0.25), w = !DRY && blink(4, s) & 1; R(x, y - 6, 10, 4, c); R(x + 8, y - 9, 5, 5, c); R(x + 12, y - 7, 2, 2, c); P(x + 13, y - 7, '#1e1c22'); P(x + 10, y - 8, '#1e1c22'); R(x + 8, y - 10, 2, 3, d); R(x + 1, y - 2, 2, 2, c); R(x + 7, y - 2, 2, 2, c); R(x - 1 - (w ? 1 : 0), y - 8 + (w ? 0 : 1), 2, 3, c); R(x + 8, y - 5, 3, 1, '#c8302c'); }
function gHut(x, y) { R(x, y - 9, 12, 9, '#a8744a'); R(x - 1, y - 12, 14, 3, '#7c1c30'); R(x + 1, y - 14, 10, 2, '#7c1c30'); R(x + 4, y - 6, 4, 6, '#2a1c18'); R(x + 4, y - 7, 4, 1, '#2a1c18'); if (SNO) R(x + 1, y - 15, 10, 1, '#f4f8fa'); }
function gSwing(x, y, occ) { const c = '#c8302c'; for (let i = 0; i < 20; i++) { P(x + i * 0.3, y - i, c); P(x + 26 - i * 0.3, y - i, c); } R(x + 5, y - 20, 17, 2, c); const sw = occ && !DRY ? Math.round(Math.sin(T * 3) * 3) : 0; if (SNO && !DRY) R(x + 6, y - 21, 15, 1, '#f4f8fa'); return sw; }
function gHouse(st, any, awake) {
  const pl = st.pl, f = pl.fa || facade(pl.b), s = Object.assign({}, pl.shell, { wall: f.wall || pl.shell.wall, roof: f.tiles ? f.tiles[0] : pl.shell.roof }),   // INNEN: Farben wie in der Stadt
  t = pl.t, r = rnd(pl.b.id * 31 + 5), lit = NF > 0.3 && awake > 0, wl = c => (lit && r() < Math.min(0.8, 0.22 * awake + 0.08) ? '#ffe9a0' : NF > 0.5 ? '#1c2444' : SKY[0]);
  const winF = (x, y, w, h, cur) => { R(x - 1, y - 1, w + 2, h + 2, '#f4ecd8'); const c = wl(); R(x, y, w, h, c); if (c === '#ffe9a0') lampAt(x + w / 2, y + h / 2, '#ffd890', 10); R(x + (w >> 1), y, 1, h, '#f4ecd8'); R(x, y + (h >> 1), w, 1, '#f4ecd8'); if (cur) { R(x, y, 2, h, cur); R(x + w - 2, y, 2, h, cur); } R(x - 2, y + h + 1, w + 4, 1, '#d8ccb0'); if (SNO) R(x - 2, y + h, w + 4, 1, '#f4f8fa'); else if (SEAS < 2 && (x & 1)) { R(x - 1, y + h - 1, w + 2, 2, '#8a5a34'); for (let i = x; i < x + w; i += 2) P(i, y + h - 2, ['#e0509a', '#c8302c', '#f0c82c'][i % 3]); } };
  const door = (x, c) => { R(x - 1, GH - 19, 11, 19, '#4a3020'); R(x, GH - 18, 9, 18, c); R(x + 1, GH - 16, 7, 5, lit ? '#ffe9a0' : '#3a4a66'); P(x + 7, GH - 8, '#e8d090'); R(x - 3, GH - 1, 15, 2, '#a8a498'); R(x + 3, GH - 23, 3, 3, lit || NF > 0.3 ? '#fff2b0' : '#d8d2c2'); if (NF > 0.3) lampAt(x + 4, GH - 21, '#ffd890', 16); };
  M = { lamps: st.glamps };
  if (s.kind === 'trailer') { const x0 = 34, x1 = 134, top = GH - 30; R(x0 + 12, GH - 5, 9, 7, '#1e1c22'); R(x1 - 24, GH - 5, 9, 7, '#1e1c22'); R(x0 - 8, GH - 7, 9, 2, '#5a5c64'); R(x0 + 1, top, x1 - x0 - 2, 27, '#f0ece0'); R(x0, top + 2, x1 - x0, 23, '#f0ece0'); R(x0 + 1, top, x1 - x0 - 2, 2, '#d8d2c2'); R(x0, top + 15, x1 - x0, 3, f.stripe || '#3fa8a0'); R(x0, top + 19, x1 - x0, 1, sh(f.stripe || '#3fa8a0', -0.25)); winF(x0 + 10, top + 5, 14, 8, '#e8c060'); winF(x0 + 34, top + 5, 12, 8, '#c8302c'); winF(x1 - 24, top + 5, 14, 8, null); R(x0 + 56, top + 4, 11, 23, '#4a3020'); R(x0 + 57, top + 5, 9, 22, '#d8d2c2'); R(x0 + 59, top + 7, 5, 6, lit ? '#ffe9a0' : '#3a4a66'); R(x0 + 54, GH - 3, 15, 3, '#8a6a44'); R(x0 + 56, GH - 6, 11, 3, '#a8845a'); R(x0 + 70, top - 3, 12, 3, '#c4ccd4');
    if (!DRY) for (let i = x0 + 2, k = 0; i < x1 - 2; i += 6, k++) { P(i, top - 1 + (k & 1), '#5a5c64'); const on = NF > 0.3 && any; P(i + 3, top + (k & 1), on ? ['#ff6a5a', '#ffe070', '#6ae0a0', '#6ab8ff'][(k + blink(1)) % 4] : ['#a84a40', '#a89040', '#4a9070', '#4a78a8'][k % 4]); } if (NF > 0.3 && any) lampAt(84, top + 2, '#ffd0a0', 26);
    if (SNO) R(x0 + 2, top - 1, x1 - x0 - 4, 2, '#f4f8fa'); return; }
  if (s.kind === 'block') { const x0 = 22, x1 = 146, rows = Math.min(4, Math.max(2, Math.ceil((pl.units || 4) / 4))), top = GH - rows * 16 - 4; R(x0, top, x1 - x0, GH - top, s.wall); R(x0, top, 2, GH - top, sh(s.wall, 0.15)); R(x1 - 2, top, 2, GH - top, sh(s.wall, -0.2)); if (f.gable) { const rh = Math.max(6, Math.min(16, top - 3)); tileRoof((x0 + x1) >> 1, ((x1 - x0) >> 1) + 5, top - rh - 1, rh - 1, f.tiles, SNO); antenna(x0 + 26, top - Math.round(rh * 0.5)); } else { R(x0 - 3, top - 4, x1 - x0 + 6, 4, s.roof); R(x0 - 3, top - 4, x1 - x0 + 6, 1, sh(s.roof, 0.2)); R(x0 + 14, top - 10, 1, 6, '#8a8c92'); R(x0 + 10, top - 10, 9, 1, '#8a8c92'); if (SNO) R(x0 - 3, top - 5, x1 - x0 + 6, 1, '#f4f8fa'); } wallTex(f, x0 + 2, top, x1 - x0 - 4, GH - top - 3);
    for (let j = 0; j < rows; j++) for (let i = 0; i < 6; i++) { const wx = x0 + 8 + i * 19, wy = top + 5 + j * 16; if (j === rows - 1 && i === 3) continue; winF(wx, wy, 10, 8, r() < 0.5 ? ['#e8c060', '#c8302c', '#f0e4c6', '#7ab4dc'][(r() * 4) | 0] : null); if (i % 3 === 2) { R(wx - 3, wy + 6, 16, 4, f.balc ? f.balc[(i + j) & 3] : '#a8a8a0'); R(wx - 3, wy + 6, 16, 1, '#5a5c64'); R(wx - 3, wy + 10, 16, 1, '#5a5c64'); for (let k = wx - 3; k < wx + 13; k += 3) R(k, wy + 6, 1, 4, '#5a5c64'); } }
    door(x0 + 8 + 3 * 19, '#5a6a7a'); return; }
  const x0 = 36, x1 = 132, top = 44, w = x1 - x0, cx = (x0 + x1) >> 1, rc = s.roof, rd = sh(rc, -0.22), rl = sh(rc, 0.16);
  if (pl.b.t === 'reihenhaus' && f.nb) for (const [nx, nw, c] of [[0, x0 - 1, f.nb[0]], [x1 + 1, W - x1 - 1, f.nb[1]]]) { wallTex({ wall: c, plaster: 1 }, nx, top + 2, nw, GH - top - 2); R(nx, top - 3, nw, 5, f.tiles[0]); R(nx, top + 1, nw, 1, f.tiles[1]); if (SNO) R(nx, top - 4, nw, 1, '#f4f8fa'); R(nx, GH - 3, nw, 3, '#8a8478'); const wx = nx + (nw >> 1) - 7; winF(wx, top + 8, 13, 10, null); winF(wx, top + 27, 13, 10, c === FP.weiss ? '#c8302c' : null); }   // INNEN: Nachbarhäuser der Reihe
  if (s.kind !== 'modern') { const chx = x1 - 26; R(chx, top - 22, 7, 16, '#8a4630'); R(chx - 1, top - 23, 9, 2, '#6a3424'); if (SNO) R(chx - 1, top - 24, 9, 1, '#f4f8fa'); if (any && !DRY) for (let i = 0; i < 4; i++) { const f = (T * 3 + i * 5) % 20; g.globalAlpha = 0.5 * (1 - f / 20); R(chx + 2 + Math.sin(f * 0.5 + i) * 2 + f * 0.25, top - 25 - f, 3, 2, '#f2efe6'); g.globalAlpha = 1; } }
  wallTex(Object.assign({}, f, { wall: s.wall }), x0, top, w, GH - top); R(x0, top, 2, GH - top, sh(s.wall, 0.18)); R(x1 - 2, top, 2, GH - top, sh(s.wall, -0.22)); R(x0, GH - 3, w, 3, '#8a8478');
  if (!DRY) { if (s.kind === 'cabin') for (let j = top + 3; j < GH - 3; j += 4) R(x0, j, w, 1, sh(s.wall, -0.25)); else if (s.kind === 'house' && !f.plaster) for (let j = top + 3, k = 0; j < GH - 3; j += 4, k++) { R(x0, j, w, 1, sh(s.wall, -0.14)); for (let i = x0 + 4 + (k & 1) * 4; i < x1; i += 8) R(i, j - 3, 1, 3, sh(s.wall, -0.14)); } else if (s.kind === 'farm') { R(x0, top + 20, w, 2, '#6a4428'); for (let i = x0 + 10; i < x1; i += 21) R(i, top, 2, 20, '#6a4428'); } }
  if (s.kind === 'modern') { R(x0 - 8, top - 6, w + 16, 5, '#f4f0e6'); R(x0 - 8, top - 6, w + 16, 1, '#c8c2b2'); R(x0 - 8, top - 2, w + 16, 1, '#a8a292'); R(x1 - 20, top - 20, 1, 14, '#8a8c92'); R(x1 - 24, top - 19, 9, 1, '#8a8c92'); if (SNO) R(x0 - 8, top - 7, w + 16, 1, '#f4f8fa'); }
  else { const rh = 24, hw = Math.round(w / 2 + 6); tileRoof(cx, hw, top - rh, rh - 3, f.tiles || [rc, rd, rl], SNO); if (s.kind !== 'farm') antenna(cx - 22, top - 12); R(cx - 4, top - 13, 9, 8, '#5e4226'); R(cx - 3, top - 12, 7, 6, lit ? '#ffe9a0' : SKY[0]); R(cx, top - 12, 1, 6, '#5e4226'); }
  winF(x0 + 10, top + 6, 13, 10, '#f0e4c6'); winF(x0 + 40, top + 6, 13, 10, null); winF(x1 - 24, top + 6, 13, 10, '#e8c060'); winF(x0 + 10, top + 25, 15, 11, '#c8302c'); winF(x1 - 26, top + 25, 15, 11, null); door(x0 + 44, s.kind === 'modern' ? '#3c7a6a' : s.kind === 'farm' ? '#3e6a3a' : '#7c1c30');
  if (s.kind === 'farm') { R(x1 - 2, top + 8, 26, GH - top - 8, '#a83a2c'); for (let j = 0; j < 9; j++) R(x1 - 4 + j, top + 8 - 9 + j, 30 - j * 2 + (j > 4 ? (j - 4) * 2 : 0), 1, SNO ? '#f4f8fa' : '#6a3a30'); R(x1 + 4, GH - 20, 14, 20, '#7a2a20'); R(x1 + 10, GH - 20, 1, 20, '#f2efe6'); R(x1 + 4, GH - 20, 14, 1, '#f2efe6'); }
}
function gardenFigs(st, inside) {
  // wer ist gerade draußen? Nur wach, zu Hause, tagsüber, kein Regen
  const b = st.pl.b, out = [], ok = HOUR >= 7.5 && HOUR < 20.5 && !RAIN, slots = st.gslots; if (!ok) return out; const used = {};
  const take = (p, roles) => { for (const role of roles) for (let i = 0; i < slots.length; i++) if (!used[i] && slots[i].roles.includes(role)) { used[i] = 1; out.push({ p, gs: slots[i], st: slots[i].st }); return true; } return false; };
  for (const p of inside) { const a = p.act || {}; if (p.home !== b.id || a.type !== 'zuhause' || a.sub === 'krank') continue; const kid = p.age < 13, h = ((p.seed || p.id) >>> 5) % 3;
    if (kid) { if (a.sub !== 'essen') take(p, SNO ? ['snow'] : ['swing', 'sand', 'gplay']); }
    else if (a.sub === 'essen') { if (HOUR >= 17 && SEAS !== 3 && h !== 2) take(p, ['grill', 'gsit']); }
    else if (SEAS !== 3 ? h !== 0 : h === 1) take(p, SEAS === 3 ? ['gwalk'] : h === 1 ? ['gsit', 'gwork', 'gwalk'] : ['gwork', 'gsit', 'gwalk']); }
  return out;
}
function renderGarden(st) {
  const pl = st.pl, b = pl.b, t = pl.t, s = pl.shell, seed = (b.id * 131 + 7) | 0, r = rnd(seed), res = pl.res, tier = tierOf(res, t), kids = res.filter(p => p.age < 13).length, block = s.kind === 'block', trailer = s.kind === 'trailer';
  try { SEAS = G.calendar().season | 0; } catch (e) { SEAS = 1; } RAIN = G.S.rainT > 0 && SEAS !== 3 ? 1 : 0; SNO = (G.S.snow || 0) >= 0.25 ? 1 : 0; SNF = (G.S.snowT || 0) > 0 ? 1 : 0;   /* 28-WINTER: Schnee nur, wenn er liegt / fällt */ st.glamps = [];
  const inside = G.S.people.filter(p => p.loc === b.id && p.st === 'in'), awake = inside.filter(p => !p.act || p.act.type !== 'schlaf').length;
  // Rasen
  const lawn = SNO ? '#e8eef2' : SEAS === 3 ? '#7a8a56' /* 28-WINTER: Winterrasen ohne Schnee */ : SEAS === 2 ? '#84964a' : SEAS === 0 ? '#6aa654' : '#5e9648', l2 = sh(lawn, SNO ? -0.06 : -0.1);
  R(0, GH - 2, W, H - GH + 2, lawn); if (!DRY) { for (let j = GH + 4; j < H; j += 9) R(0, j, W, 4, l2); const q = rnd(seed + 3); for (let i = 0; i < 46; i++) { const x = q() * W, y = GH + q() * (H - GH - 2); if (SNO) P(x, y, '#fff'); else if (SEAS === 2 && i % 2) P(x, y, i % 4 === 1 ? '#d8862c' : '#b8601c'); else { P(x, y, sh(lawn, 0.16)); if (SEAS < 2 && i % 5 === 0) P(x, y - 1, ['#fff', '#f0c82c', '#e0509a'][i % 3]); } } }
  // Zaun hinten, Haus, Weg
  for (let i = 0; i < W; i += 4) { R(i, GH - 9, 3, 8, block ? '#8a8c92' : '#f2efe6'); if (!block) P(i + 1, GH - 10, '#f2efe6'); } R(0, GH - 6, W, 1, block ? '#6a6c74' : '#d8d2c2'); if (SNO && !DRY) for (let i = 0; i < W; i += 4) R(i, GH - 10, 3, 1, '#fff');
  gHouse(st, inside.length > 0, awake);
  const dx = trailer ? 95 : block ? 89 : 84; if (!DRY) for (let j = 0; j < 5; j++) { const y = GH + 2 + j * 9, w = 9 + j * 2; R(dx - (w >> 1) + (j & 1 ? 2 : -1), y, w, 5, SNO ? '#d4dadf' : '#b8b0a0'); R(dx - (w >> 1) + (j & 1 ? 2 : -1), y + 4, w, 1, SNO ? '#b8c0c6' : '#8a8478'); }
  // Dinge im Garten (hinten → vorn sortiert), dazu Plätze für Figuren
  const items = [], slots = st.gslots = [], add = (y, fn) => items.push([y, fn]), sl = (roles, pose, x, y, o) => slots.push(Object.assign({ roles: roles.split('|'), pose, x, y, dir: 0 }, o || {}));
  const occ = role => st.gfigs && st.gfigs.some(f => f.gs.roles[0] === role);
  if (!trailer) add(GH + 1, () => { gFlowers(block ? 26 : 38, GH + 1, block ? 54 : 40, seed); gFlowers(block ? 104 : 100, GH + 1, block ? 40 : 30, seed + 9); });
  add(GH + 12, () => gTree(15, GH + 12, true)); if (block || tier > 0) add(GH + 6, () => gTree(156, GH + 6, false));
  if (!block) { const gx = 102 + ((r() * 20) | 0); add(GH + 7, () => gGnome(gx, GH + 7)); }
  // Wäscheleine mit der Wäsche der Bewohner
  const lx = block ? 112 : 118, ly = GH + 22; add(ly, () => { R(lx, ly - 19, 1, 19, '#8a8c92'); R(lx + 36, ly - 19, 1, 19, '#8a8c92'); R(lx - 2, ly - 19, 5, 1, '#8a8c92'); R(lx + 34, ly - 19, 5, 1, '#8a8c92'); if (DRY) return; for (let i = 1; i < 36; i++) P(lx + i, ly - 18 + Math.round(Math.sin(i / 36 * Math.PI) * 2), '#d8d8d0'); if (SNO || RAIN || NF > 0.7) return; const sw = blink(1.5) & 1; let x = lx + 3; for (const p of res.slice(0, 5)) { const F = figOf(p), yy = ly - 17 + Math.round(Math.sin((x - lx) / 36 * Math.PI) * 2); if (F.kid === 2) { R(x, yy, 4, 4, F.top); P(x - 1, yy, F.top); P(x + 4, yy, F.top); x += 6; } else { R(x, yy, 5, 6 + sw, F.top); P(x - 1, yy, F.top); P(x + 5, yy, F.top); R(x, yy + 5 + sw, 5, 1, sh(F.top, -0.2)); x += 7; } if (x > lx + 30) break; } if (x < lx + 28) { R(x, ly - 16, 5, 5, '#f2efe6'); R(x, ly - 12, 5, 1, '#d8d2c2'); } R(lx + 14, ly - 4, 9, 4, '#b08a54'); R(lx + 15, ly - 5, 7, 1, '#f2efe6'); });
  sl('gwork', 'stand', lx + 12, ly + 3, { st: 'laundry', dir: 1 });
  // Sitzplatz nach Wohlstand
  const sx = block ? 40 : 34, sy = GH + 30;
  if (block) { add(sy, () => { R(sx, sy - 5, 22, 2, '#8a5a34'); R(sx, sy - 11, 22, 2, '#8a5a34'); R(sx + 1, sy - 11, 1, 11, '#4a4c54'); R(sx + 20, sy - 11, 1, 11, '#4a4c54'); R(sx + 30, sy - 16, 1, 16, '#5a5c64'); R(sx + 48, sy - 16, 1, 16, '#5a5c64'); R(sx + 30, sy - 16, 19, 1, '#5a5c64'); R(sx + 34, sy - 15, 11, 7, '#a83a4a'); if (!DRY) for (let i = 0; i < 3; i++) R(sx + 35 + i * 3, sy - 14, 1, 5, '#e8c060'); }); sl('gsit', 'sitF', sx + 6, sy + 1, { st: 'sun' }); sl('gsit', 'sitF', sx + 16, sy + 1, { st: 'sun' }); }
  else if (tier === 0) { add(sy, () => { R(sx, sy - 12, 1, 12, '#c4ccd4'); R(sx, sy - 12, 8, 1, '#c4ccd4'); R(sx, sy - 5, 9, 2, '#3fa8a0'); R(sx + 1, sy - 11, 7, 5, '#3fa8a0'); R(sx + 8, sy - 5, 1, 5, '#c4ccd4'); crate(sx + 13, sy, 9, 7); R(sx + 15, sy - 10, 2, 3, '#7a4e2c'); }); sl('gsit', 'sitF', sx + 5, sy + 1, { st: 'sun' }); }
  else if (tier === 1) { add(sy - 1, () => { chair(sx, sy, 1, '#f2efe6'); chair(sx + 24, sy, -1, '#f2efe6'); R(sx + 12, sy - 27, 1, 27, '#8a8c92'); if (DRY) return; if (SNO) { R(sx + 11, sy - 27, 3, 13, '#e07a2c'); R(sx + 12, sy - 27, 1, 13, '#f2efe6'); P(sx + 12, sy - 28, '#fff'); return; } const ws = [3, 6, 9, 11, 13, 14, 15, 15]; for (let j = 0; j < 8; j++) { const hw = ws[j]; for (let i = -hw; i <= hw; i++) P(sx + 12 + i, sy - 29 + j, (Math.floor((i + 45) / 6) & 1) ? (j > 5 ? '#d8d2c2' : '#f2efe6') : (j > 5 ? '#c8642a' : '#e07a2c')); } for (let i = -15; i <= 15; i += 6) R(sx + 12 + i, sy - 21, 3, 1, (Math.floor((i + 45) / 6) & 1) ? '#f2efe6' : '#e07a2c'); P(sx + 12, sy - 30, '#8a8c92'); }); add(sy + 2, () => { R(sx + 5, sy - 9, 15, 2, '#f2efe6'); R(sx + 5, sy - 7, 15, 1, '#c8c0b0'); R(sx + 7, sy - 6, 1, 6, '#c4ccd4'); R(sx + 17, sy - 6, 1, 6, '#c4ccd4'); if (occ('gsit') && SEAS !== 3) { R(sx + 8, sy - 12, 2, 3, '#f0c82c'); R(sx + 15, sy - 11, 2, 2, '#f2efe6'); } }); sl('gsit', 'sitS', sx, sy, { dir: 1, st: 'sun' }); sl('gsit', 'sitS', sx + 24, sy, { dir: -1, st: 'sun' }); }
  else { add(sy - 1, () => { const c = '#3c8a6a'; R(sx - 2, sy - 28, 1, 28, '#f2efe6'); R(sx + 28, sy - 28, 1, 28, '#f2efe6'); R(sx - 4, sy - 31, 35, 4, c); if (!DRY) for (let i = sx - 4; i < sx + 31; i += 5) { R(i, sy - 31, 2, 4, '#f2efe6'); P(i + 1, sy - 27, c); } R(sx + 1, sy - 16, 25, 9, '#e8c060'); if (!DRY) for (let i = sx + 3; i < sx + 25; i += 4) R(i, sy - 16, 1, 9, '#f2efe6'); R(sx + 1, sy - 6, 25, 3, '#f0d078'); R(sx + 1, sy - 27, 1, 21, '#c4ccd4'); R(sx + 25, sy - 27, 1, 21, '#c4ccd4'); R(sx + 2, sy - 3, 1, 3, '#f2efe6'); R(sx + 24, sy - 3, 1, 3, '#f2efe6'); if (SNO && !DRY) R(sx - 4, sy - 32, 35, 1, '#fff'); }); sl('gsit', 'sitF', sx + 8, sy + 1, { st: 'sun' }); sl('gsit', 'sitF', sx + 19, sy + 1, { st: 'sun' });
    const px = 112, py = GH + 41; add(py - 6, () => { R(px, py - 7, 30, 7, SNO ? '#cfe0ea' : '#6ab8d8'); R(px + 2, py - 9, 26, 2, SNO ? '#cfe0ea' : '#6ab8d8'); R(px - 1, py - 8, 2, 8, '#f2efe6'); R(px + 29, py - 8, 2, 8, '#f2efe6'); R(px, py - 1, 30, 2, '#d8d2c2'); if (!DRY && SEAS !== 3) for (let i = 0; i < 4; i++) R(px + 4 + i * 7 + (blink(1.5) & 1), py - 6 + (i & 1) * 2, 3, 1, '#bfe8f4'); R(px + 26, py - 14, 1, 7, '#c4ccd4'); R(px + 23, py - 14, 4, 1, '#c4ccd4'); }); }
  // Grill
  if (!block) { const gx = trailer ? 122 : 70, gy = GH + 36, on = occ('grill'); add(gy, () => { if (tier === 0) { R(gx, gy - 6, 10, 3, '#3a3c44'); R(gx + 1, gy - 3, 1, 3, '#5a5c64'); R(gx + 8, gy - 3, 1, 3, '#5a5c64'); } else { R(gx, gy - 10, 10, 4, '#2a2a30'); R(gx + 1, gy - 6, 8, 1, '#2a2a30'); R(gx + 2, gy - 12, 6, 2, '#c8302c'); R(gx + 1, gy - 5, 1, 5, '#8a8c92'); R(gx + 8, gy - 5, 1, 5, '#8a8c92'); R(gx + 4, gy - 5, 1, 5, '#8a8c92'); } if (on && !DRY) { R(gx + 2, gy - (tier ? 11 : 7), 6, 1, '#ff8a3c'); R(gx + 3, gy - (tier ? 12 : 8), 2, 1, '#a8402c'); R(gx + 6, gy - (tier ? 12 : 8), 2, 1, '#a8402c'); for (let i = 0; i < 3; i++) { const f = (T * 4 + i * 6) % 16; g.globalAlpha = 0.6 * (1 - f / 16); R(gx + 3 + Math.sin(f * 0.6 + i) * 2, gy - 14 - f, 3, 2, '#e8e4dc'); g.globalAlpha = 1; } } if (SNO && !DRY) R(gx, gy - (tier ? 13 : 7), 10, 1, '#fff'); }); sl('grill', 'stand', gx - 6, gy + 2, { dir: 1, st: 'grill' }); }
  // Kinder: Schaukel, Sandkasten – im Winter ein Schneemann
  const anyKids = block ? res.some(p => p.age < 13) : kids > 0;
  if (anyKids) { const wx = block ? 96 : trailer ? 8 : 82, wy = GH + 20; let sw = 0; add(wy, () => { sw = gSwing(wx, wy, occ('swing')); if (!occ('swing')) { R(wx + 10, wy - 19, 1, 13, '#8a8c92'); R(wx + 16, wy - 19, 1, 13, '#8a8c92'); R(wx + 9, wy - 6, 9, 1, '#f0c82c'); } }); sl('swing', 'sitF', wx + 13, wy - 3, { st: 'swing', swing: 1, rope: [wx + 10, wx + 16, wy - 19] });
    const bx = block ? 130 : trailer ? 60 : 100, by = GH + 35; if (SNO) { add(by, () => { R(bx + 2, by - 7, 8, 7, '#fff'); R(bx + 1, by - 5, 10, 4, '#fff'); R(bx + 3, by - 12, 6, 5, '#fff'); P(bx + 4, by - 10, '#1e1c22'); P(bx + 7, by - 10, '#1e1c22'); R(bx + 5, by - 9, 3, 1, '#e07a2c'); R(bx + 3, by - 14, 6, 2, '#3a3c44'); R(bx + 4, by - 16, 4, 2, '#3a3c44'); R(bx + 3, by - 8, 6, 1, '#c8302c'); P(bx + 6, by - 5, '#1e1c22'); P(bx + 6, by - 3, '#1e1c22'); R(bx - 2, by - 7, 3, 1, '#6a4a2a'); R(bx + 11, by - 8, 3, 1, '#6a4a2a'); }); sl('snow', 'stand', bx + 20, by + 1, { dir: -1, st: 'snow' }); sl('snow', 'stand', bx - 9, by + 2, { dir: 1, st: 'snow' }); }
    else { add(by - 4, () => { R(bx, by - 5, 26, 6, '#b8844a'); R(bx + 1, by - 4, 24, 4, '#f0dca0'); if (!DRY) { R(bx + 4, by - 6, 5, 3, '#f8e8b8'); R(bx + 17, by - 4, 3, 3, '#c8302c'); R(bx + 17, by - 5, 3, 1, '#f2efe6'); R(bx + 12, by - 3, 4, 1, '#3a6ad8'); } }); sl('sand', 'floor', bx + 8, by, { st: 'play' }); sl('sand|gplay', 'floor', bx + 20, by + 1, { st: 'play' }); } }
  else if (!block && !trailer && tier > 0) { const vx = 94, vy = GH + 39; add(vy - 8, () => { R(vx, vy - 9, 34, 10, SNO ? '#dfe6ea' : '#6a4a30'); if (DRY || SEAS === 3) return; for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const k = (i + j * 3) % 4; R(vx + 2 + i * 4, vy - 9 + j * 3, 2, 2, k === 0 ? '#4e9a48' : k === 1 ? '#7ac060' : k === 2 ? '#3e7a3a' : '#5aa850'); if (k === 1 && SEAS > 0) P(vx + 2 + i * 4, vy - 9 + j * 3, j === 1 ? '#c8302c' : '#e07a2c'); } R(vx + 36, vy - 12, 1, 12, '#8a5a34'); R(vx + 34, vy - 12, 5, 1, '#8a5a34'); }); sl('gwork', 'stand', vx - 6, vy - 1, { dir: 1, st: 'gardening' }); }
  // Haustier
  const pet = (seed >> 4) % 3; if (pet === 1 && !block) { add(GH + 9, () => gHut(142, GH + 9)); add(GH + 15, () => { if (NF > 0.7 || RAIN) { R(147, GH + 5, 3, 3, '#b8844a'); P(148, GH + 6, '#1e1c22'); } else gDog(128, GH + 15, seed >> 6); }); } else if (pet === 2 || block) add(GH + 4, () => { if (!RAIN) cat(block ? 76 : 62, GH + 3, seed >> 6); });
  if (t === 'hof') { add(GH + 25, () => { for (const [hx0, c] of [[98, '#f2efe6'], [108, '#b8703c'], [90, '#3a2a20']]) { const bb = !DRY && blink(2, hx0) % 4 === 0 ? 1 : 0, y = GH + 25 + (hx0 % 7); R(hx0, y - 4, 5, 4, c); R(hx0 + 4, y - 6 + bb, 2, 3, c); P(hx0 + 6, y - 5 + bb, '#e0a030'); P(hx0 + 4, y - 7 + bb, '#c8302c'); } R(2, GH + 26, 13, 8, '#e0b850'); R(2, GH + 29, 13, 1, '#b89030'); R(8, GH + 26, 1, 8, '#b89030'); }); }
  if (trailer) add(GH + 16, () => { const fx = 150, y = GH + 16; R(fx, y - 6, 1, 6, '#e0509a'); R(fx - 1, y - 10, 4, 4, '#ff7ab0'); R(fx + 2, y - 13, 1, 4, '#ff7ab0'); R(fx + 2, y - 14, 2, 1, '#ff7ab0'); P(fx + 4, y - 14, '#1e1c22'); R(22, y - 4, 9, 4, '#1e1c22'); R(24, y - 5, 5, 1, '#3e7a3a'); P(25, y - 6, '#e0509a'); P(27, y - 7, '#f0c82c'); });
  // Briefkasten + Zaun vorn
  add(H - 9, () => { R(dx + 14, H - 20, 1, 11, '#6a4a2a'); R(dx + 11, H - 24, 8, 5, '#2c58b0'); R(dx + 11, H - 24, 8, 1, '#4a78d0'); R(dx + 19, H - 24, 1, 3, '#c8302c'); if (SNO) R(dx + 11, H - 25, 8, 1, '#fff'); });
  sl('gwalk', 'stand', dx + 2, GH + 24, { st: 'garden' }); sl('gwalk|gplay', 'stand', 60, GH + 44, { st: 'garden', dir: 1 });
  // Figuren zuordnen (mit den Plätzen dieses Bildes), dann alles von hinten nach vorn zeichnen
  st.gfigs = gardenFigs(st, inside.slice().sort((a, c) => a.id - c.id)); st.hits = [];
  for (const f of st.gfigs) items.push([f.gs.y, () => { const gs = f.gs, F = figOf(f.p); let x = gs.x, y = gs.y; if (gs.swing) { const o = Math.round(Math.sin(T * 3) * 3); x += o; R(gs.rope[0] + o, gs.rope[2], 1, y - 4 - gs.rope[2], '#8a8c92'); R(gs.rope[1] + o, gs.rope[2], 1, y - 4 - gs.rope[2], '#8a8c92'); R(x - 5, y - 3, 10, 1, '#f0c82c'); }
    const mv = f.st === 'grill' || f.st === 'laundry' || f.st === 'gardening' || f.st === 'play' || f.st === 'snow' ? (blink(1.6, f.p.id) % 3 === 0 ? 1 : 0) : 0, hgt = drawFig(F, gs.pose, x, y, gs.dir, mv, ''); st.hits.push({ p: f.p, x: x - 6, y: y - hgt, w: 13, h: hgt, st: f.st }); }]);
  items.sort((a, c) => a[0] - c[0]); for (const it of items) it[1]();
  for (let i = 0; i < W; i += 5) { R(i, H - 7, 3, 7, block ? '#8a8c92' : '#f2efe6'); if (!block) P(i + 1, H - 8, '#f2efe6'); if (dx - 8 < i && i < dx + 6) R(i, H - 7, 3, 7, lawn); } R(0, H - 4, dx - 7, 1, block ? '#6a6c74' : '#d8d2c2'); R(dx + 8, H - 4, W, 1, block ? '#6a6c74' : '#d8d2c2');
  // Wetter und Nacht
  if (!DRY) { if (SNF) { const q = rnd(77); for (let i = 0; i < 40; i++) { const x0 = q() * W, sp = 6 + q() * 8; P((x0 + Math.sin(T + i) * 3 + W) % W, (q() * H + T * sp) % H, '#fff'); } } else if (RAIN) { g.fillStyle = 'rgba(60,80,110,.22)'; g.fillRect(0, 0, W, H); const q = rnd(55); for (let i = 0; i < 60; i++) { const x0 = q() * W, y0 = (q() * H + T * 140) % H; R((x0 + y0 * 0.2) % W, y0, 1, 3, 'rgba(200,220,255,.6)'); } }
    if (NF > 0) { g.fillStyle = 'rgba(14,18,52,' + (0.55 * NF) + ')'; g.fillRect(0, 0, W, H); for (const l of st.glamps) glow(l[0], l[1], l[3], l[2], 0.34 * NF); if (SEAS < 2 && NF > 0.8) for (let i = 0; i < 5; i++) { const fx = 20 + ((i * 37 + Math.sin(T * 0.7 + i) * 12) % 130), fy = GH + 8 + ((i * 13 + Math.cos(T * 0.5 + i * 2) * 6) % 36); if (blink(2, i) % 3) { P(fx, fy, '#e8ff90'); glow(fx, fy, 4, '#d8ff70', 0.5); } } } }
}

// ---------- Fenster (Holz & Papier) ----------
let cur = null;
function css() {
  if (document.getElementById('hv-css')) return; const st = document.createElement('style'); st.id = 'hv-css';
  st.textContent = '#hv{position:fixed;inset:0;z-index:80;background:rgba(26,14,6,.62);display:flex;align-items:center;justify-content:center;touch-action:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}'
    + '#hv-card{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:5px;max-width:calc(100vw - 4px);max-height:calc(100vh - 4px);background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px #4a2a12,inset 0 3px 0 #fffbe9,0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,5,.35);padding:5px 4px 6px;color:var(--ink,#4a2a12);font:17px/1.1 Jx,Px,ui-monospace,monospace}'
    + '#hv-card.land{flex-direction:row;gap:8px;padding:5px 6px}'
    + '#hv-side{display:flex;flex-direction:column;gap:5px;min-width:0;min-height:0;flex:1 1 auto}'
    + '#hv-card.land #hv-side{width:var(--sw,300px);flex:0 0 var(--sw,300px)}'
    + '#hv-head{display:flex;align-items:flex-start;gap:6px;padding:0 2px 0 4px;min-height:40px}#hv-head>div{flex:1;min-width:0}'
    + '#hv-head h2{margin:0;font-size:23px;font-weight:400;color:var(--brass-hi,#7a4a10);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#hv-sub{font-size:16px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '#hv-back{flex:none;width:40px;min-height:38px;padding:0;font-size:22px;line-height:1}#hv-x{flex:none;width:40px;min-height:38px;padding:0;font-size:22px;line-height:1}'
    + '#hv-stage{position:relative;flex:none;align-self:center;border:3px solid #4a2a12;border-radius:6px;box-shadow:inset 0 0 0 1px #b8783e;background:#1a1420;overflow:hidden;line-height:0}'
    + '#hv-cv{display:block;image-rendering:pixelated;image-rendering:crisp-edges;cursor:pointer}'
    + '#hv-tag{position:absolute;transform:translate(-50%,-100%);background:#fffbe9;border:2px solid #4a2a12;border-radius:7px;padding:1px 7px 2px;font-size:17px;line-height:1.05;white-space:nowrap;pointer-events:none;box-shadow:0 2px 0 rgba(45,22,6,.45)}'
    + '#hv-info{display:flex;align-items:center;gap:6px;min-height:40px;padding:0 4px;font-size:17px}#hv-info span{flex:1;min-width:0}#hv-info b{font-weight:400;color:var(--brass-hi,#7a4a10)}#hv-info button{flex:none;min-height:36px;padding:2px 12px}'
    + '#hv-list{display:flex;flex-wrap:wrap;gap:4px;align-content:flex-start;overflow-y:auto;min-height:0;flex:1 1 auto;padding:1px 2px 2px;touch-action:pan-y;-webkit-overflow-scrolling:touch}'
    + '.hv-chip{display:flex;align-items:center;gap:5px;min-height:38px;padding:1px 8px 1px 3px;text-align:left;font-size:16px;line-height:1}.hv-chip canvas{width:30px;height:30px;image-rendering:pixelated;border-radius:6px;background:#e6cd96;flex:none}.hv-chip small{display:block;font-size:14px;opacity:.75}.hv-chip.on{background:linear-gradient(#ffe9a8,#f3cf74);border-color:#7a4a10}'
    + '#hv-more{width:100%;font-size:15px;opacity:.75;padding:0 4px}'
    + '#hv-card.big h2{font-size:32px}#hv-card.big #hv-sub,#hv-card.big #hv-info,#hv-card.big .hv-chip{font-size:23px}#hv-card.big .hv-chip small{font-size:19px}#hv-card.big .hv-chip canvas{width:40px;height:40px}#hv-card.big #hv-tag{font-size:23px}#hv-card.big #hv-more{font-size:20px}'
    + '#hv-tabs{display:flex;gap:4px;padding:0 2px}#hv-tabs button{flex:1;min-height:36px;padding:2px 6px;font-size:17px}#hv-tabs button.on{background:linear-gradient(#ffe9a8,#f3cf74);border-color:#7a4a10}#hv-card.big #hv-tabs button{font-size:23px;min-height:46px}'
    + '#hv-pager{display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px}#hv-pager button{min-height:36px;min-width:44px;padding:0 8px;font-size:20px}';
  document.head.appendChild(st);
}
const el = (tag, id, html) => { const e = document.createElement(tag); if (id) e.id = id; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function layout() {
  const st = cur; if (!st) return; const iw = innerWidth, ih = innerHeight, land = iw > ih, dpr = Math.max(1, Math.min(4, window.devicePixelRatio || 1)), big = Math.min(iw, ih) >= 600;
  st.card.classList.toggle('land', land); st.card.style.fontSize = big && ih >= 900 ? '24px' : ''; st.card.classList.toggle('big', big && ih >= 900);
  let aw, ah, sw = 0;
  if (land) { sw = big && ih >= 900 ? 440 : Math.max(210, Math.min(340, Math.round(iw * 0.34))); aw = iw - sw - 44 - (big ? 60 : 0); ah = ih - 30 - (big ? 80 : 0); }
  else { aw = iw - 22 - (big ? 60 : 0); ah = ih - 230 - (big ? 80 : 0) - (st.pl.pages > 1 ? 42 : 0) - (st.tabs.hidden ? 0 : 42); }
  let sc = Math.floor(Math.min(aw / W, ah / H) * dpr) / dpr; sc = Math.max(1, Math.min(6, sc)); st.sc = sc;
  if (st.cv.width !== W) { st.cv.width = W; st.cv.height = H; } st.cv.style.width = (W * sc) + 'px'; st.cv.style.height = (H * sc) + 'px'; st.tagK = '';
  st.card.style.setProperty('--sw', sw + 'px'); st.card.style.width = land ? '' : Math.min(iw - 4, Math.max(W * sc + 22, big ? 420 : 0)) + 'px';
  st.list.style.maxHeight = land ? '' : Math.max(44, ih - (H * sc) - 190 - (st.pl.pages > 1 ? 42 : 0) - (st.tabs.hidden ? 0 : 42)) + 'px';
}
function person(id) { return G.S.people.find(p => p.id === id); }
function nameOf(p) { try { return PEOPLE.name(p); } catch (e) { return p.first || '?'; } }
const faces = {};
function face(p) { const k = p.id + ':' + (p._lkK || ''); if (faces[k]) return faces[k]; const c = document.createElement('canvas'); c.width = 48; c.height = 48; try { const L = PEOPLE.lookNow ? PEOPLE.lookNow(p) : p.look; c.getContext('2d').drawImage(PEOPLEART.portrait(L, 'neutral', 48, { age: p.age, sex: p.sex }), 0, 0); } catch (e) { /* ohne Bild */ } return faces[k] = c; }
function subline(st) {
  const b = st.pl.b, d = SIM.DB(b); let s = ''; try { s = G.calendar().clock; } catch (e) { /* egal */ }
  const a = []; if (s) a.push(s);
  if (b.closed) a.push(tx('closed')); else if (st.pl.home && !BIZ[b.t]) a.push(st.inside + '/' + st.pl.res.length + ' ' + tx('home')); else { a.push(b.betrieb === 'leer' ? tx('empty') : st.open ? tx('open') : tx('closed')); a.push(tx('inside', { n: st.inside })); }
  try { const k = window.ui && ui.statKurz && ui.statKurz(b); if (k) a.push(k); } catch (e) { /* egal */ }   // STAT
  return a.join(' · ');
}
function refresh() {
  const st = cur; if (!st) return; const b = st.pl.b; if (!G.S.b.includes(b)) return close();
  let op = false; try { op = b.t === 'rathaus' || (SIM.DB(b).open ? SIM.isOpen(b) : !b.closed && b.betrieb !== 'leer' && G.S.people.some(p => p.job === b.id && p.loc === b.id && p.st === 'in')); } catch (e) { /* egal */ } st.open = op;
  // Bauplan neu, wenn sich Bewohner/Stufe ändern
  const sig = b.lv + ':' + st.page + ':' + G.S.people.filter(p => p.home === b.id).map(p => p.id + '.' + (p.unit || 0)).join(',') + ':' + G.S.people.filter(p => p.home === b.id && p.age >= 18).map(p => SIM.wealthOf(p)).join('');
  if (sig !== st.sig) { st.sig = sig; st.pl = plan(b, st.page); st.page = st.pl.page; }
  assign(st); if (st.mode === 'garden') { st.figs = (st.gfigs || []).map(f => ({ p: f.p, st: f.st })); st.more = 0; }
  if (st.sel && !st.figs.some(f => f.p.id === st.sel)) st.sel = 0;
  st.sub.textContent = subline(st);
  const key = st.mode + st.figs.map(f => f.p.id + f.st).join('|') + '#' + st.more + '#' + st.sel + '#' + LG();
  if (key !== st.lkey) { st.lkey = key; st.list.innerHTML = '';
    if (!st.figs.length && !st.more) st.list.appendChild(el('div', 'hv-more', esc(tx(st.mode === 'garden' ? 'gnobody' : 'nobody'))));
    for (const f of st.figs) { const c = el('button'); c.className = 'hv-chip ghost' + (f.p.id === st.sel ? ' on' : ''); c.type = 'button'; c.appendChild(face(f.p)); const d = el('div', null, esc(f.p.first || '?') + '<small>' + esc(tx('st_' + f.st)) + '</small>'); c.appendChild(d); c.onclick = () => select(f.p.id === st.sel ? 0 : f.p.id); st.list.appendChild(c); }
    if (st.more) st.list.appendChild(el('div', 'hv-more', esc(tx('more', { n: st.more })))); info(); }
  if (st.pl.pages > 1 && st.mode !== 'garden') { st.pager.hidden = false; st.pager.querySelector('span').textContent = tx('page', { a: st.pl.first + 1, b: st.pl.last }); } else st.pager.hidden = true;
}
function info() {
  const st = cur, f = st.sel && st.figs.find(q => q.p.id === st.sel);
  if (!f) { st.info.innerHTML = (window.GRUPPEN && GRUPPEN.treffHtml(st.pl.b, 'hv')) || '<span style="opacity:.7">' + esc(st.figs.length ? tx('tap') : '') + '</span>'; return; }   // GRUPPE: „Treffpunkt von …“
  st.info.innerHTML = '<span><b>' + esc(nameOf(f.p)) + '</b> (' + (f.p.age | 0) + ') ' + esc(tx('st_' + f.st)) + '</span><button type="button" class="pri">' + esc(tx('file')) + '</button>';
  st.info.querySelector('button').onclick = () => { const id = f.p.id; close(); try { window.ui && ui.file && ui.file({ id }); } catch (e) { /* egal */ } };
}
function select(id) { const st = cur; if (!st) return; st.sel = id; st.lkey = ''; refresh(); frame(true); try { window.SND && SND.play && SND.play('klick'); } catch (e) { /* egal */ } }
function frame(force) {
  const st = cur; if (!st) return; T = performance.now() / 1000; renderScene(st);
  const h = st.sel && st.hits.find(q => q.p.id === st.sel);
  if (h) { const nm = h.p.first || '?'; if (st.tag.hidden) st.tag.hidden = false; if (st.tagK !== nm) { st.tagK = nm; st.tag.textContent = nm; st.tagW = st.tag.offsetWidth; st.tagH = st.tag.offsetHeight; st.tagP = ''; }
    const w = W * st.sc, x = Math.round(Math.max(st.tagW / 2 + 2, Math.min(w - st.tagW / 2 - 2, (h.x + 6.5) * st.sc))), y = Math.round(Math.max(st.tagH + 2, (h.y - 9) * st.sc)), k = x + ':' + y; if (k !== st.tagP) { st.tagP = k; st.tag.style.left = x + 'px'; st.tag.style.top = y + 'px'; } } else if (!st.tag.hidden) { st.tag.hidden = true; st.tagK = ''; }
}
function loop(t) { const st = cur; if (!st) return; st.raf = requestAnimationFrame(loop); if (document.hidden) return; if (t - st.tR > 450) { st.tR = t; refresh(); } if (t - st.tF > 160) { st.tF = t; frame(); } }
function open(b, o) {
  if (typeof b !== 'object') b = G.S.b.find(q => q.id === +b); if (!b || !can(b)) return false; close(); css();
  const ov = el('div', 'hv'), card = el('div', 'hv-card'), stage = el('div', 'hv-stage'), cv = el('canvas', 'hv-cv'), tag = el('div', 'hv-tag'), side = el('div', 'hv-side');
  const head = el('div', 'hv-head', (o && o.back ? '<button type="button" id="hv-back" class="ghost" aria-label="' + esc(tx('back')) + '">‹</button>' : '') + '<div><h2></h2><div id="hv-sub"></div></div><button type="button" id="hv-x" class="ghost" aria-label="' + esc(tx('close')) + '">×</button>'), inf = el('div', 'hv-info'), list = el('div', 'hv-list'), pager = el('div', 'hv-pager', '<button type="button" class="ghost" data-d="-1">‹</button><span></span><button type="button" class="ghost" data-d="1">›</button>');
  const tabs = el('div', 'hv-tabs', '<button type="button" class="ghost on" data-m="in">' + esc(tx('v_in')) + '</button><button type="button" class="ghost" data-m="garden">' + esc(tx('v_out')) + '</button>'); tabs.hidden = !hasGarden(b);
  tag.hidden = true; stage.appendChild(cv); stage.appendChild(tag); side.appendChild(head); side.appendChild(tabs); side.appendChild(inf); side.appendChild(pager); side.appendChild(list); card.appendChild(stage); card.appendChild(side); ov.appendChild(card); document.body.appendChild(ov);
  cv.width = W; cv.height = H;
  const st = cur = { b, ov, card, cv, tag, info: inf, list, pager, sub: head.querySelector('#hv-sub'), bctx: cv.getContext('2d'), page: (o && o.page) | 0, mode: 'in', tabs, sel: 0, figs: [], hits: [], tR: 0, tF: 0, sig: '', lkey: '-' };
  st.pl = plan(b, st.page); let nm = b.t; try { nm = SIM.bn(b); } catch (e) { /* egal */ } head.querySelector('h2').textContent = nm;
  // Hochformat: Kopf über der Bühne
  st.place = () => { const land = innerWidth > innerHeight; if (land) { if (head.parentNode !== side) side.insertBefore(head, side.firstChild); } else if (head.parentNode !== card || card.firstChild !== head) card.insertBefore(head, card.firstChild); layout(); frame(true); };
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'wheel', 'mousedown', 'dblclick', 'contextmenu']) ov.addEventListener(ev, e => e.stopPropagation());
  ov.addEventListener('click', e => { e.stopPropagation(); if (e.target === ov && performance.now() - st.born > 400) close(); });
  head.querySelector('#hv-x').onclick = close;
  if (o && o.back) head.querySelector('#hv-back').onclick = () => { close(); o.back(); };   // 28-ZURUECK: zurück zur Akte
  const setMode = m => { if (m === 'garden' && !hasGarden(b)) m = 'in'; st.mode = m; st.sel = 0; st.lkey = ''; st.err = 0; for (const q of tabs.querySelectorAll('button')) q.classList.toggle('on', q.dataset.m === m); frame(true); refresh(); layout(); frame(true); }; st.setMode = setMode;
  for (const tb of tabs.querySelectorAll('button')) tb.onclick = () => setMode(tb.dataset.m);
  for (const pb of pager.querySelectorAll('button')) pb.onclick = () => { const n = st.pl.pages; st.page = (st.page + (+pb.dataset.d) + n) % n; st.sel = 0; st.sig = ''; st.lkey = ''; refresh(); layout(); frame(true); };
  cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; let hit = null, bd = 1e9; for (const h of st.hits) { if (x < h.x - 4 || x > h.x + h.w + 4 || y < h.y - 5 || y > h.y + h.h + 4) continue; const dd = Math.abs(x - (h.x + h.w / 2)) + Math.abs(y - (h.y + h.h / 2)) * 0.5; if (dd < bd) { bd = dd; hit = h; } } select(hit ? (hit.p.id === st.sel ? 0 : hit.p.id) : 0); });
  st.born = performance.now(); st.onR = () => st.place(); st.onK = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
  addEventListener('resize', st.onR); addEventListener('orientationchange', st.onR); addEventListener('keydown', st.onK, true);
  refresh(); st.place(); if (o && o.mode === 'garden') setMode('garden'); st.raf = requestAnimationFrame(loop); return true;
}
function close() { const st = cur; if (!st) return; cur = null; cancelAnimationFrame(st.raf); removeEventListener('resize', st.onR); removeEventListener('orientationchange', st.onR); removeEventListener('keydown', st.onK, true); st.ov.remove(); }
// Knopf im Gebäude-Fenster (data-haus="Gebäude-ID")
addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('[data-haus]'); if (!t) return; if (e.isTrusted && window.ui && performance.now() - (ui._bt0 || 0) < 450) return; e.preventDefault(); e.stopPropagation(); open(+t.dataset.haus); }, true);
// NAH: dieselben Garten-Regeln wie renderGarden (Wohlstand, Kinder, Haustier, Wäsche in den Farben der Bewohner, Jahreszeit) als Daten – für die feine Nahansicht der Welt (js/nahdetail.js)
function gartenInfo(b) {
  if (!hasGarden(b)) return null; const t = b.t, res = G.S.people.filter(p => p.home === b.id), seed = (b.id * 131 + 7) | 0, kids = res.filter(p => p.age < 13).length, block = !(t === 'wohnwagen' || HOUSE[t]), trailer = t === 'wohnwagen';
  let seas = 1; try { seas = G.calendar().season | 0; } catch (e) { /* Sommer */ } const pet = (seed >> 4) % 3;
  return { id: b.id, t, seed, tier: tierOf(res, t), kids, n: res.length, block, trailer, hof: t === 'hof', season: seas, rain: G.S.rainT > 0 && seas !== 3 ? 1 : 0, pet: block ? 2 : pet, petSeed: seed >> 6, tops: res.slice(0, 5).map(p => { const F = figOf(p); return [F.top, F.kid === 2 ? 1 : 0]; }),
    home: G.S.people.filter(p => p.loc === b.id && p.st === 'in' && !(p.act && p.act.type === 'schlaf')).length, kidsHome: G.S.people.filter(p => p.loc === b.id && p.st === 'in' && p.age < 13 && !(p.act && p.act.type === 'schlaf')).length };
}
window.HAUS = { open, close, can, hasGarden, gartenInfo, /* NAH */ dirty: () => { if (cur) { cur.sig = ''; cur.ck = ''; cur.dirtyN = (cur.dirtyN || 0) + 1; cur.lkey = ''; } }, /* DINGE: Besitz geändert → neu zeichnen */ setMode: m => cur && cur.setMode(m), _frame: () => frame(true), _forget: p => figC.delete(p), label: () => tx('look'), get isOpen() { return !!cur; }, get state() { return cur; }, kinds: () => Object.keys(BIZ).concat(Object.keys(HOUSE), ['wohnwagen', 'siedlung', 'studentenheim', 'seniorenheim']) };
})();
