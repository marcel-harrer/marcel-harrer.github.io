// Fogwick 1985 – Viertel-Schild (js/viertel-art.js). Nur Zeichnen, keine Logik (die liegt in js/viertel.js).   // VIERTEL
// Ganz kleines Namens-Schild auf genau 1 Feld: ein Pfosten mit einer Tafel, die zum Betrachter zeigt (entlang der Feld-Diagonale) und deshalb
// nie über die Grundfläche ihres Feldes hinausragt – nichts steht über Straße, Haus oder Baum. Lange Namen werden mehrzeilig (bis 4 Zeilen,
// lange Wörter mit Trennstrich) statt breiter. Schrift waagrecht und unverzerrt, nachts mit kleiner Laterne.
// 4 Stufen (wächst mit dem Viertel): 1 Holzpfosten mit handgemaltem Brett → 2 gestrichener Pfosten, Emaille-Tafel in der Farbe der Viertel-Art
// → 3 Messingrahmen, Kopf-Laterne, Steinsockel → 4 Gusseisen-Pfosten mit Blumenbeet, Tafel leuchtet sanft.
// Normale Modelle des Bau-Werkzeugs WART.K2 (Licht, Nacht, Nah-Detail 2× fein kommen von selbst). Schnittstelle: window.VIERTELART.
(() => {
'use strict';
const WA = window.WART, K = WA && WA.K2; if (!K) { console.warn('viertel-art: WART.K2 fehlt'); return; }
const { def: def0, P, E, lin, mulc, mixc, hash } = K;
const def = (id, fw, fh, top, fn) => def0(id, fw, fh, top, (m, v) => { if (m.rec) return; fn(m, v); });   // alle Seiten selbst gezeichnet
const TAU = Math.PI * 2;
const HOLZ = lin('#bb8c52'), HOLZ2 = lin('#a47844'), HOLZD = lin('#7c5c3e'), HOLZA = lin('#684a30'), EISEN = lin('#2e3238'), EISEN2 = lin('#444a52'), MESSING = lin('#c8a046'), CREME = lin('#f6ecd0'), WEISS = lin('#ece6d6');
// Tafel-Farbe je Viertel-Art (Emaille) – hilft beim Wiedererkennen
const CATS = ['wohnen', 'laeden', 'freizeit', 'industrie', 'hoefe', 'oeffentlich'];
const FARBE = { wohnen: lin('#2f6a4a'), laeden: lin('#2c5c9c'), freizeit: lin('#9a3a80'), industrie: lin('#4a4e5a'), hoefe: lin('#8a5a2c'), oeffentlich: lin('#9a3a30') };
const BLUMEN = [P.rot, P.gelb, P.weiss, P.rosa, P.koralle, P.flieder];

// ---------- Schrift 3×5 (Großbuchstaben, wie auf echten Straßenschildern) ----------
const F3 = { A: '010,101,111,101,101', B: '110,101,110,101,110', C: '011,100,100,100,011', D: '110,101,101,101,110', E: '111,100,110,100,111', F: '111,100,110,100,100', G: '011,100,101,101,011', H: '101,101,111,101,101', I: '111,010,010,010,111', J: '001,001,001,101,010', K: '101,101,110,101,101', L: '100,100,100,100,111', M: '101,111,111,101,101', N: '110,101,101,101,101', O: '010,101,101,101,010', P: '110,101,110,100,100', Q: '010,101,101,111,011', R: '110,101,110,101,101', S: '011,100,010,001,110', T: '111,010,010,010,010', U: '101,101,101,101,111', V: '101,101,101,101,010', W: '101,101,111,111,101', X: '101,101,010,101,101', Y: '101,101,010,010,010', Z: '111,001,010,100,111',
  0: '111,101,101,101,111', 1: '010,110,010,010,111', 2: '111,001,111,100,111', 3: '111,001,111,001,111', 4: '101,101,111,001,001', 5: '111,100,111,001,111', 6: '111,100,111,101,111', 7: '111,001,001,010,010', 8: '111,101,111,101,111', 9: '111,101,111,001,111',
  '.': '0,0,0,0,1', ' ': '0,0,0,0,0', '-': '00,00,11,00,00', "'": '1,1,0,0,0', '&': '010,101,010,101,011', '!': '1,1,1,0,1', '?': '110,001,010,000,010', ',': '0,0,0,1,1', ':': '0,1,0,1,0' };
const norm = s => String(s == null ? '' : s).replace(/[’`´]/g, "'").replace(/ß/g, 'ss').replace(/[äÄ]/g, 'ae').replace(/[öÖ]/g, 'oe').replace(/[üÜ]/g, 'ue').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 .\-'&!?,:]/g, '').replace(/\s+/g, ' ').trim();
function schrift(str) {
  const cols = [], mid = []; for (const ch of str) { const g = (F3[ch] || F3[' ']).split(','), w = g[0].length, c0 = cols.length; for (let i = 0; i < w; i++) { let bits = 0; for (let j = 0; j < 5; j++) if (g[j][i] === '1') bits |= 1 << (4 - j); cols.push(bits); mid.push(c0 + w / 2); } cols.push(0); mid.push(c0 + w / 2); }
  while (cols.length && !cols[cols.length - 1]) cols.pop();
  // dir: +1 = Fläche fällt im Bild nach rechts ab, −1 = steigt an. Jeder Buchstabe steht aufrecht (Treppe je Buchstabe statt je Spalte – sonst zerfällt die Schrift)
  return { w: cols.length, at: (u, v, dir) => { const i = Math.floor(u); if (i < 0 || i >= cols.length) return false; const j = Math.floor(v - (dir || 0) * (u - mid[i]) / 2); return j >= 0 && j < 5 && !!(cols[i] >> j & 1); } };
}
/* 74-REST: fein (HD) mit runden Ecken: am Eck eines Buchstabens (eine waagrechte und eine senkrechte Nachbarzelle voll, die anderen zwei leer) fällt das äußere Viertel der Zelle weg */
function tinte(t, u, v, fein) { if (!t.at(u, v, 0)) return false; if (!fein) return true; const a = Math.floor(u), b = Math.floor(v), l = t.at(a - 1, b, 0), r = t.at(a + 1, b, 0), d = t.at(a, b - 1, 0), h = t.at(a, b + 1, 0); return !(l !== r && d !== h && (u - a < 0.5) !== l && (v - b < 0.5) !== d); }
const BREIT = 29, MAXL = 4;   // Schrift höchstens 29 Punkte breit (Tafel 31 = ein Feld im Bild), höchstens 4 Zeilen
const TRENN = { ROSEWOOD: 4, PRIMROSE: 4, MOONLIGHT: 4, PROMENADE: 5, STARLIGHT: 4, FAIRGROUND: 4, IRONWORKS: 4, COPPERFIELD: 6, SMOKESTACK: 5, BRICKYARD: 5, STEAMGATE: 5, CLOCKTOWER: 5, MILLSTONE: 4, COGWHEEL: 3, HAYSTACK: 3, BARNYARD: 4, WHEATFIELD: 5, "SHOPKEEPER'S": 4, "MERCHANT'S": 3, BOULEVARD: 5, CAROUSEL: 5, HERITAGE: 4, DISTRICT: 3, SHOPKEEPERS: 4, MERCHANTS: 3 };
const tw = z => schrift(z).w;
// Name → Zeilen: Wörter füllen die Zeile, zu lange Wörter werden getrennt (bekannte an der Wortfuge, sonst in der Mitte)
function zeilen(name) {
  const W = []; for (let w of (norm(name) || 'FOGWICK').split(' ')) { let g = 0; while (tw(w) > BREIT && g++ < 6) { let k = TRENN[w] || Math.ceil(w.length / 2); while (k > 1 && tw(w.slice(0, k) + '-') > BREIT) k--; W.push(w.slice(0, k) + '-'); w = w.slice(k); } if (w) W.push(w); }
  // möglichst wenige, möglichst gleich breite Zeilen: kleinste Breite suchen, bei der die wenigsten Zeilen reichen
  const pack = lim => { const L = []; let cur = ''; for (const w of W) { const t = cur && !cur.endsWith('-') ? cur + ' ' + w : null; if (t && tw(t) <= lim) cur = t; else { if (cur) L.push(cur); cur = w; } } if (cur) L.push(cur); return L; };
  let best = pack(BREIT); for (let lim = BREIT - 1; lim >= 11; lim--) { const L = pack(lim); if (L.length > best.length) break; best = L; }
  if (best.length > MAXL) { best = best.slice(0, MAXL); let z = best[MAXL - 1].replace(/-$/, ''); while (z.length > 1 && tw(z + '.') > BREIT) z = z.slice(0, -1); best[MAXL - 1] = z + '.'; }
  return best;
}

// ---------- Bau-Helfer (wie js/art-moment.js) ----------
function B(m, x0, y0, z0, x1, y1, z1, side, top) {   // Kasten mit allen Seiten – so stimmt jede Drehung
  for (let X = x0; X <= x1 + 1e-6; X += 0.5) for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { let o = m.reset(); side(o, X - x0, Z - z0, X, y1, Z, 'y', 0, 1); m.put(X, y1, Z, 0, 1, 0); o = m.reset(); side(o, x1 - X, Z - z0, X, y0, Z, 'y', 0, -1); m.put(X, y0, Z, 0, -1, 0); }
  for (let Y = y0; Y <= y1 + 1e-6; Y += 0.5) for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { let o = m.reset(); side(o, y1 - Y, Z - z0, x1, Y, Z, 'x', 1, 0); m.put(x1, Y, Z, 1, 0, 0); o = m.reset(); side(o, Y - y0, Z - z0, x0, Y, Z, 'x', -1, 0); m.put(x0, Y, Z, -1, 0, 0); }
  for (let Y = y0; Y <= y1 + 1e-6; Y += 0.5) for (let X = x0; X <= x1 + 1e-6; X += 0.5) { const o = m.reset(); (top || side)(o, X - x0, Y - y0, X, Y, z1, 'z'); m.put(X, Y, z1, 0, 0, 1); }
}
function zyl(m, cx, cy, r, z0, z1, mat, cap) { const nt = Math.ceil(TAU * r / 0.45) + 4;
  for (let b = 0; b < nt; b++) { const t = b / nt * TAU, c = Math.cos(t), s = Math.sin(t); for (let Z = z0; Z <= z1 + 1e-6; Z += 0.5) { const o = m.reset(); mat(o, t * r, Z - z0, cx + c * r, cy + s * r, Z); m.put(cx + c * r, cy + s * r, Z, c, s, 0); } }
  if (cap) for (let Y = -r; Y <= r; Y += 0.5) for (let X = -r; X <= r; X += 0.5) if (X * X + Y * Y <= r * r) { const o = m.reset(); cap(o, X, Y, cx + X, cy + Y, z1); m.put(cx + X, cy + Y, z1, 0, 0, 1); } }
const flach = (c, sp) => o => { o.c = c; if (sp) { o.sp = sp; o.sh = 28; } };
function blume(m, x, y, z, c, r) { r = r || 0.6; m.ell(x, y, z, r, r, r * 0.9, (o, t, p) => { o.c = p < 1.25 ? c : P.laub; o.sp = 0.12; }); }
function gras(m, x, y, s) { for (let k = 0; k < 5; k++) { const a = k * 1.3 + s, r = 0.3 + (k % 3) * 0.3; m.rod([x + Math.cos(a) * r, y + Math.sin(a) * r, 0], [x + Math.cos(a) * r * 2.2, y + Math.sin(a) * r * 2.2, 1.3 + (k % 2) * 0.7], 0.22, o => { o.c = k % 2 ? P.laub2 : P.laubH; }); } }

// v = Namens-Nummer (0–4095) | Viertel-Art << 12
const NAMEN = [], NIDX = new Map();
function schild(m, v, st) {
  const name = NAMEN[v & 4095] || 'FOGWICK', cat = CATS[(v >> 12) & 7] || 'wohnen', farbe = FARBE[cat], Z = zeilen(name), T = Z.map(schrift), n = Z.length, sd = 900 + (v & 4095) * 7, dreh = m.rot | 0;
  const px = 7, py = 7, z0 = 6, bh = n * 6 + 3, zt = z0 + bh, emaille = st >= 2, rahmen = st >= 3 ? MESSING : WEISS;   // Pfosten knapp hinter der Tafel
  const r0 = m.rot; m.rot = 0;   // die Tafel zeigt immer zum Betrachter; die Drehung versetzt nur Laterne und Blumen
  try {
    // Fuß
    if (st >= 4) {
      zyl(m, px, py, 4.2, 0, 1.3, (o, u, vv) => { o.c = mulc(P.stein, 0.85 + hash(Math.floor(u * 0.6), Math.floor(vv * 1.5), sd + 5) * 0.28); }, (o, X, Y) => { o.c = Math.hypot(X, Y) > 3.4 ? P.stein : P.erde; });
      for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.3 + dreh, r = 2.1 + (k % 2) * 0.8, hh = hash(k, 7, sd + 6); m.ell(px + Math.cos(a) * r, py + Math.sin(a) * r, 1.6, 0.9, 0.9, 0.6, o => { o.c = k & 1 ? P.laub : P.laub2; }); blume(m, px + Math.cos(a) * r, py + Math.sin(a) * r, 2.5 + hh * 0.5, BLUMEN[(k + (v & 7)) % 6], 0.62); }
    } else {
      zyl(m, px, py, 1.9, 0, 0.3, flach(P.erde), (o, X, Y) => { o.c = mulc(P.erde2, 0.85 + KORN(X * 2, Y * 2, sd + 5) * 0.3); o.noH = true; });
      const sg = dreh & 1 ? -1 : 1; gras(m, px - 2.2 * sg, py + 1.5 * sg, sd); gras(m, px + 2 * sg, py - 1.7 * sg, sd + 3);
      if (st >= 2) { for (const [dx, dy, r] of [[2.2, 1.6, 0.95], [-1.9, 2.3, 0.7]]) m.ell(px + dx * sg, py + dy, 0.2, r, r, r * 0.75, (o, t, p) => { o.c = mulc(P.stein, 0.9 + KORN(t * 3, p * 3, sd + 8) * 0.2); }); blume(m, px + 3 * sg, py + 0.2, 1.5, BLUMEN[(v + 1) % 6], 0.55); blume(m, px - 0.2, py + 3 * sg, 1.4, BLUMEN[(v + 4) % 6], 0.55); }
      if (st >= 3) B(m, px - 1.5, py - 1.5, 0, px + 1.5, py + 1.5, 1.5, (o, u, vv) => { o.c = mulc(P.stein, 0.85 + hash(Math.floor(u * 0.9), Math.floor(vv * 1.4), sd + 9) * 0.25); }, o => { o.c = P.stein; });
    }
    // Pfosten (reicht hinter der Tafel bis knapp über ihre Oberkante)
    const ph = zt + 1;
    if (st === 1) { m.tube([px, py, 0], [px, py, ph], 0.6, (o, t, k, X, Y, Zz) => { const q = hash(Math.floor(Zz * 1.4 + t), Math.floor(t * 2), sd + 10); o.c = mulc(mixc(HOLZD, HOLZA, q), 0.9 + q * 0.2); }); zyl(m, px, py, 0.6, ph, ph, flach(HOLZD), o => { o.c = mulc(HOLZ2, 0.95); }); }
    else if (st <= 3) { zyl(m, px, py, 0.55, st >= 3 ? 1.5 : 0, ph, (o, u, vv) => { o.c = mulc(WEISS, 0.9 + hash(Math.floor(vv * 0.6), 1, sd + 11) * 0.1); o.sp = 0.15; }, flach(WEISS)); zyl(m, px, py, 0.85, ph, ph + 0.6, flach(farbe, 0.3), flach(mulc(farbe, 1.15), 0.3)); }
    else { zyl(m, px, py, 0.95, 1.3, 4, flach(EISEN2, 0.45), flach(EISEN2, 0.45)); zyl(m, px, py, 0.55, 4, ph, flach(EISEN, 0.5), flach(EISEN, 0.5)); zyl(m, px, py, 0.9, ph, ph + 0.6, flach(EISEN2, 0.5), flach(EISEN2, 0.5)); }
    // Tafel: senkrechte Ebene über der Feld-Diagonale (X + Y = 16), 31 Punkte breit = genau die Breite des Feldes im Bild. u von links, w von unten.
    const BW = 31, K = 0.7071;
    for (let u = 0; u <= BW - 0.5 + 1e-6; u += 0.5) { const s = u - (BW - 1) / 2, X = 8 + s / 2, Y = 8 - s / 2;
      for (let w = 0; w <= bh - 0.5 + 1e-6; w += 0.5) {
        const o = m.reset(), rand = u < 1 || u >= BW - 1 || w < 1 || w >= bh - 1, band = Math.floor((w - 1) / 6), t = T[n - 1 - band], ink = !rand && !!t && tinte(t, u - Math.floor((BW - t.w) / 2), (w - 1) - band * 6 - 1, m.K > 1);
        if (!emaille) {   // rohe Bretter (eines je Zeile), Schrift von Hand in Cremeweiß, Farbtupfer der Viertel-Art an den Enden
          const row = Math.floor((w - 1) / 6), q = hash(Math.floor(u / 9 + row * 3), row, sd + 20); let c = mulc(mixc(HOLZ, HOLZ2, q), 0.9 + 0.18 * hash(Math.floor(u * 1.3), Math.floor(w * 0.8), sd + 21));
          if (!rand && (w - 1) % 6 < 0.5 && row > 0) c = mulc(HOLZD, 0.7); if (rand) c = u < 1 || u >= BW - 1 ? mulc(farbe, 1.05) : mulc(HOLZD, 0.95);
          if (ink && hash(Math.floor(u), Math.floor(w), sd + 22) > 0.04) { c = mulc(CREME, 0.94 + 0.08 * hash(Math.floor(u), Math.floor(w), sd + 23)); o.e = E(CREME, 0.12); }
          o.c = c;
        } else {
          let c = mulc(farbe, 0.96 + 0.08 * hash(Math.floor(u * 0.5), Math.floor(w * 0.5), sd + 20)); if (w >= bh - 2) c = mulc(farbe, 1.15); if (rand) c = rahmen; if (ink) c = CREME;
          o.c = c; o.sp = rand && st >= 3 ? 0.7 : 0.3; o.sh = 34; if (ink) o.e = E(CREME, st >= 4 ? 0.3 : 0.14); else if (st >= 4 && !rand) o.e = E(c, 0.1);
        }
        m.put(X, Y, z0 + w, K, K, 0);
      }
      const o = m.reset(); o.c = emaille ? rahmen : mulc(HOLZ2, 1.05); m.put(X - 0.2, Y - 0.2, zt, 0, 0, 1);   // Oberkante
    }
    // Licht: Stufe 1–2 ein kleines Windlicht unter der Tafel-Ecke, ab Stufe 3 eine Kopf-Laterne auf dem Pfosten
    if (st <= 2) { const sg = dreh & 1 ? -1 : 1, lx = 8 + sg * 5.5, ly = 8 - sg * 5.5;
      m.tube([lx, ly, z0], [lx, ly, z0 - 1], 0.2, flach(EISEN, 0.4)); zyl(m, lx, ly, 0.6, z0 - 2.6, z0 - 1, o => { o.c = lin('#ffe9b0'); o.e = E(P.warm, st === 1 ? 1.5 : 2); o.sp = 0.5; }, flach(st === 1 ? HOLZA : farbe, 0.3)); zyl(m, lx, ly, 0.7, z0 - 2.9, z0 - 2.6, flach(EISEN, 0.4), flach(EISEN, 0.4));
      m.light(lx + 1, ly + 1, z0 - 1, st === 1 ? 38 : 44, P.warm, st === 1 ? 0.8 : 0.95, 'lamp');
    } else { const zl = ph + 0.6;
      B(m, px - 0.95, py - 0.95, zl, px + 0.95, py + 0.95, zl + 2.3, (o, u, vv) => { const steg = u < 0.3 || u > 1.6; o.c = steg ? (st >= 4 ? EISEN : MESSING) : lin('#fff0c8'); if (!steg) o.e = E(P.warm, 2.6); else { o.sp = 0.6; o.sh = 30; } }, flach(st >= 4 ? EISEN : MESSING, 0.6));
      m.cone(px, py, 1.6, 0.15, zl + 2.3, 1.5, flach(st >= 4 ? EISEN2 : farbe, 0.4)); m.ell(px, py, zl + 4.1, 0.42, 0.42, 0.42, o => { o.c = MESSING; o.sp = 0.85; o.sh = 40; });
      m.light(10, 10, zt - 2, st >= 4 ? 62 : 50, P.warm, st >= 4 ? 1.1 : 0.9, 'lamp'); }
  } finally { m.rot = r0; }
}
for (let st = 1; st <= 4; st++) def('vschild' + st, 1, 1, 62, (m, v) => schild(m, v, st));

const clampSt = s => Math.max(1, Math.min(4, s | 0));
window.VIERTELART = {
  zeilen, CATS,
  v(name, cat) { const k = zeilen(name).join('\n'); let i = NIDX.get(k); if (i == null) { i = NAMEN.length % 4096; NAMEN[i] = zeilen(name).join(' '); NIDX.set(k, i); } return i | (Math.max(0, CATS.indexOf(cat)) << 12); },
  arme() { return []; },   // nichts ragt über das eigene Feld hinaus
  // fertiges Modell (im großen Modell-Speicher: nur so behält das feine Nah-Bild sein Leuchten)
  modell(stufe, name, cat, dreh) { return WA.model('vschild' + clampSt(stufe), this.v(name, cat), dreh & 3); },
  bereit(stufe, name, cat, dreh) { return !WA.cached || WA.cached('vschild' + clampSt(stufe), this.v(name, cat), dreh & 3); },
  bild(stufe, name, cat, dreh, nacht) { return window.ART2.lit(this.modell(stufe, name, cat, dreh), nacht ? 1 : 0); },
};
})();
