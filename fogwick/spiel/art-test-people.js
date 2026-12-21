// Test-Seite Teil 2: Leute, Porträts, Blasen (Agent KUNST)
(() => {
const P = window.PEOPLEART; if (!P || !P.make) return;
const Q = new URLSearchParams(location.search), SEC = Q.get('s'), on = k => !SEC || SEC === k, out = document.getElementById('out'), Z = +(Q.get('z') || 3);
const H2 = t => { const h = document.createElement('h2'); h.textContent = t; out.appendChild(h); }, H3 = t => { const h = document.createElement('h3'); h.textContent = t; out.appendChild(h); };
const ROW = () => { const r = document.createElement('div'); r.className = 'row'; out.appendChild(r); return r; };
const cell = (r, c, label) => { const d = document.createElement('div'); d.className = 'cell'; d.appendChild(c); if (label) d.append(label); r.appendChild(d); return d; };
function strip(sprites, s, bg, opt) { const w = sprites[0].w, h = sprites[0].h, c = document.createElement('canvas'); c.width = sprites.length * w * s; c.height = h * s; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); sprites.forEach((sp, i) => P.shade(sp, opt, c, i * w * s, 0, s)); return c; }
const DAYBG = '#5f7a48', NBG = '#10151f';
if (on('people')) {
  H2('Leute – Vorlagen: 4 Richtungen × 4 Laufbilder, dann Stehen und Reden (Tag)');
  for (const id of P.presets) { const f = P.make(P.preset(id)); const r = ROW(); const all = []; for (let d = 0; d < 4; d++) for (let k = 0; k < 4; k++) all.push(f.walk[d][k]); for (let d = 0; d < 4; d++) all.push(f.idle[d]); for (let d = 0; d < 4; d++) all.push(f.talk[d]); cell(r, strip(all, Z, DAYBG), id); }
  H2('24 zufällige Leute – alle 4 Richtungen (Stehen), Laufbild, Reden · Tag');
  let r = ROW(); for (let i = 0; i < 24; i++) { const f = P.make(P.random(i + 1, { sun: true })); cell(r, strip([f.idle[0], f.idle[1], f.idle[2], f.idle[3], f.walk[0][1], f.talk[0]], Z, DAYBG), '#' + (i + 1)); }
  H2('dieselben 24 bei Nacht mit Laternenlicht');
  r = ROW(); for (let i = 0; i < 24; i++) { const f = P.make(P.random(i + 1, { sun: true })); cell(r, strip([f.idle[0], f.idle[1], f.idle[2], f.idle[3], f.walk[0][1], f.talk[0]], Z, NBG, P.NIGHT)); }
  H2('Baukasten: Frisuren');
  r = ROW(); P.parts.hair.forEach((h, i) => { const f = P.make({ skin: 's2', hair: { style: h, color: ['braun', 'blond', 'schwarz', 'rot', 'pink', 'grau'][i % 6] }, top: 'tshirt:creme', bottom: 'jeans', shoes: 'turnschuhe' }); cell(r, strip([f.idle[0], f.idle[1], f.idle[2]], Z + 1, DAYBG), h); });
  H2('Baukasten: Kopfbedeckungen, Brillen, Jacken, Oberteile, Hosen/Röcke, Markenzeichen, Statur');
  const base = { skin: 's2', hair: { style: 'kurz', color: 'braun' }, top: 'tshirt:weiss', bottom: 'jeans', shoes: 'turnschuhe' };
  const show = (title, key, list, extra) => { H3(title); const rr = ROW(); for (const v of list) { const f = P.make(Object.assign({}, base, extra || {}, { [key]: v })); cell(rr, strip([f.idle[0], f.idle[2]], Z + 1, DAYBG), String(v).split(':')[0]); } };
  show('Kopfbedeckungen', 'head', P.parts.head, { hair: { style: 'lang', color: 'blond' } });
  show('Brillen', 'glasses', P.parts.glasses); show('Sonnenbrillen', 'sunglasses', P.parts.sunglasses);
  show('Jacken', 'jacket', P.parts.jacket); show('Oberteile', 'top', P.parts.top.map(t => t)); show('Hosen und Röcke', 'bottom', P.parts.bottom);
  show('Schuhe', 'shoes', P.parts.shoes, { bottom: 'shorts' }); show('Markenzeichen', 'accessory', P.parts.accessory); show('Statur', 'body', P.parts.body); show('Haut', 'skin', P.parts.skin, { top: null, bottom: null, shoes: null });
}
if (on('portraits')) {
  H2('Porträts 48×48 (×3) – Stimmungen: neutral, froh, traurig, überrascht, wütend');
  for (const id of P.presets) { const r = ROW(); for (const m of P.moods) { const c = P.portrait(P.preset(id), m); c.style.width = '144px'; c.style.background = 'radial-gradient(#4a3420,#24160c)'; c.style.border = '2px solid #c9973f'; r.appendChild(c.cloneNode ? (() => { const b = document.createElement('canvas'); b.width = 48; b.height = 48; b.getContext('2d').drawImage(c, 0, 0); b.style.cssText = c.style.cssText; return b; })() : c); } const l = document.createElement('span'); l.textContent = id; r.appendChild(l); }
  H2('Porträts der 24 Zufalls-Leute (froh)');
  const r = ROW(); for (let i = 0; i < 24; i++) { const c = P.portrait(P.random(i + 1), i % 4 === 3 ? 'neutral' : 'froh'); const b = document.createElement('canvas'); b.width = 48; b.height = 48; b.getContext('2d').drawImage(c, 0, 0); b.style.cssText = 'width:96px;background:radial-gradient(#4a3420,#24160c);border:2px solid #c9973f'; r.appendChild(b); }
}
if (on('bubbles')) {
  H2('Gefühlsblasen (13×16, hier ×5)');
  const r = ROW(); for (const id of P.bubbles) { const c = P.bubble(id), b = document.createElement('canvas'); b.width = 13; b.height = 16; b.getContext('2d').drawImage(c, 0, 0); b.style.width = '65px'; cell(r, b, id); }
}
})();
