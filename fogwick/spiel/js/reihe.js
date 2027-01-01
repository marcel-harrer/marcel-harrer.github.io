// Fogwick 1985 – eine Reihenfolge für alles, was sich bewegt (js/reihe.js) · 46-REIHE
// Regel: Was vorne steht, wird nie von etwas dahinter überdeckt – Autos, Busse, Wagen, Requisiten, Boote, Leute, Tiere.
// render.js sammelt ein Bild lang alle Zeichen-Aufrufe (statt sie sofort auszuführen) und führt sie hier sortiert aus. Die feine Ebene
// (nahdetail.js, auch mit nahgl.js, auch im Foto) übernimmt genau diese Reihenfolge – alle Wege sind damit gleich.
// x + y als Schlüssel reicht nicht: A(100,10) und B(90,16) auf Nachbarspuren – B ist vorne, hat aber die kleinere Summe. Darum werden die
// Grundflächen je Paar verglichen (Trennachse x, y oder Höhe z). Verglichen wird nur, was sich im Bild überlappt.
(() => {
'use strict';
// ---------- Form eines Modells: Grundfläche und Höhe, einmal je Bild aus seinen Tiefen-Punkten (dep = X + Y + Z, Spalte = X − Y, Zeile = (X + Y) / 2 − Z) ----------
const FORM = new WeakMap(), KERN = 0.3;   // KERN: verglichen wird der Kern – ein breiter Bus und ein Auto auf der Nachbarspur (Spurmitten 5 Punkte auseinander) greifen sonst mit den Außenkanten ineinander
function form(sp) {
  let f = FORM.get(sp); if (f) return f;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, platt = true; const w = sp.w, h = sp.h, dep = sp.dep;
  if (dep) for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const d = dep[py * w + px]; if (d < -1e8) continue; if (d !== 0) platt = false;
    const a = px - sp.ax, S = (py - sp.ay + d) / 1.5, X = (S + a) / 2, Y = (S - a) / 2, Z = d - S;
    if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; }
  if (platt || x1 < x0) f = { platt: true, flach: false, x0: -2, x1: 2, y0: -2, y1: 2, z0: 0, z1: sp.h };   // reines Bild ohne Tiefe (Regenschirm, Schattenriss, Paar im Riesenrad)
  else { const r = Math.max(0.4, Math.min(x1 - x0, y1 - y0) * KERN), q = r; f = { platt: false, flach: z1 < 1.5, x0: x0 + r, x1: x1 - r, y0: y0 + q, y1: y1 - q, z0, z1 }; const lx = f.x1 - f.x0, ly = f.y1 - f.y0; f.lang = f.flach || Math.max(lx, ly) > 40 ? 0 : lx > ly * 1.3 ? 1 : ly > lx * 1.3 ? 2 : 0; } FORM.set(sp, f); return f;
}
// Kasten in Welt-Punkten für ein Modell an der Bild-Stelle (a = Spalte, b = Zeile des Ankers, ohne OX/OY); hub = Höhe über dem Boden
function kasten(o, sp, a, b, occ, hub) {
  const f = form(sp), S = f.platt && occ != null && occ < 1e6 ? occ : 2 * (b + (hub || 0)), X = (S + a) / 2, Y = (S - a) / 2, z = f.platt ? S / 2 - b : hub || 0;
  o.x0 = X + f.x0; o.x1 = X + f.x1; o.y0 = Y + f.y0; o.y1 = Y + f.y1; o.z0 = z + f.z0; o.z1 = z + f.z1; o.s = (o.x0 + o.x1 + o.y0 + o.y1) / 2; o.lang = f.lang | 0; return f;
}
// Zwei längliche Dinge in gleicher Richtung auf verschiedenen Spuren (Fahrzeuge beim Vorbeifahren): immer die Spur entscheidet, vom ersten bis zum letzten gemeinsamen Punkt – kein Wechsel mittendrin
const SPURB = 3;
// > 0: a steht vor b · < 0: a steht hinter b. Es zählt die Achse, auf der die beiden am klarsten getrennt sind (bei Überschneidung: am wenigsten ineinander)
function vor(a, b) {
  if (a.l !== b.l) return a.l - b.l;   // 0 = liegt flach am Boden, 1 = steht, 2 = hoch in der Luft
  if (a.f && b.f) return a.s - b.s || a.id - b.id || a.n - b.n;   // zwei Figuren (fast ohne Grundfläche): Summe genügt
  if (a.lang && a.lang === b.lang) { const d = a.lang === 1 ? a.y0 + a.y1 - b.y0 - b.y1 : a.x0 + a.x1 - b.x0 - b.x1; if ((d >= 2 * SPURB || d <= -2 * SPURB) && a.z0 < b.z1 && b.z0 < a.z1) return d; }
  let m = a.x0 - b.x1, r = 1, q = b.x0 - a.x1; if (q > m) { m = q; r = -1; }
  q = a.y0 - b.y1; if (q > m) { m = q; r = 1; } q = b.y0 - a.y1; if (q > m) { m = q; r = -1; }
  q = a.z0 - b.z1; if (q > m) { m = q; r = 1; } q = b.z0 - a.z1; if (q > m) { m = q; r = -1; }
  if (m < 0 && Math.abs(a.s - b.s) < 1e-6 && Math.abs(a.x0 - b.x0) < 1e-6) return a.n - b.n;   // genau aufeinander: feste Folge
  return r;
}
// ---------- ordnen: hinten → vorne. L = [{ l, s, x0…z1 (Kasten), u0, u1, v0, v1 (Bild-Rechteck), f, id, n }] ----------
let paare = 0;
function ordne(L) {
  const n = L.length; paare = 0; if (n < 2) return L;
  L.sort((a, b) => a.l - b.l || a.s - b.s || a.id - b.id || a.n - b.n);
  for (let i = 0; i < n; i++) { L[i].h = null; L[i].t = 0; }
  const U = L.slice().sort((a, b) => a.u0 - b.u0 || a.n - b.n);
  for (let i = 0; i < n; i++) { const a = U[i]; for (let j = i + 1; j < n; j++) { const b = U[j]; if (b.u0 > a.u1) break; if (b.v0 > a.v1 || a.v0 > b.v1) continue; paare++; if (vor(a, b) > 0) (a.h || (a.h = [])).push(b); else (b.h || (b.h = [])).push(a); } }
  const out = [], geh = a => { a.t = 1; const h = a.h; if (h) { if (h.length > 1) h.sort((p, q) => p.l - q.l || p.s - q.s || p.id - q.id || p.n - q.n); for (let i = 0; i < h.length; i++) if (!h[i].t) geh(h[i]); } out.push(a); };   // erst alles dahinter, dann das Ding selbst
  for (let i = 0; i < n; i++) if (!L[i].t) geh(L[i]);
  return out;
}
// ---------- Sammler für ein Bild ----------
// C = { OX, OY, cx, cy }. h (freiwillig) = { an: Figur, u: −1 dahinter / 1 davor } gehört fest zu dieser Figur (Boot, Schirm, Laterne) · { hub: Höhe } · { l: Ebene }
function Sammler(C) { this.C = C; this.L = []; this.F = new Map(); this.an = []; this.boden = false; }
Sammler.prototype = {
  neu(o) { o.n = this.L.length + this.an.length; return o; },
  bild(art, sp, bx, by, alpha, occ, h) { const C = this.C, o = this.neu({ art, sp, bx, by, alpha, occ, f: false, id: 0, l: 1, u0: bx - C.cx - 1, u1: bx + sp.w - C.cx + 1, v0: by - C.cy - 1, v1: by + sp.h - C.cy + 1 });
    const f = kasten(o, sp, bx + sp.ax - C.OX, by + sp.ay - C.OY, occ, h && h.hub); if (h && h.l != null) o.l = h.l; else if (occ != null && occ >= 1e6) o.l = 2; else if (f.flach && !(h && h.hub > 1) || (this.boden && art === 1)) o.l = 0;
    if (h && h.an) { o.zu = h.an; o.seite = h.u; this.an.push(o); } else this.L.push(o); },
  figur(e) { const C = this.C, X = e.x, Y = e.y - 3, z = e.lift || 0, sx = C.OX + X - Y - C.cx, sy = C.OY + (X + Y) / 2 - z - C.cy, sp = e._spr, w = (sp ? sp.w : 32) / 2 + 9, hh = (sp ? sp.h : 48) + 8;
    const o = this.neu({ art: 2, e, f: true, lang: 0, id: typeof e.id === 'number' ? e.id : 0, l: 1, s: X + Y, x0: X - 2, x1: X + 2, y0: Y - 2, y1: Y + 2, z0: z, z1: z + 18, u0: sx - w, u1: sx + w, v0: sy - hh, v1: sy + 10 }); this.L.push(o); this.F.set(e, o); },
  welt(fn, tx, ty, w, h, z) { const C = this.C, x0 = tx * 16, y0 = ty * 16, x1 = x0 + w * 16, y1 = y0 + h * 16; this.L.push(this.neu({ art: 3, fn, f: false, lang: 0, id: 0, l: 1, s: (x0 + x1 + y0 + y1) / 2, x0: x0 + 2, x1: x1 - 2, y0: y0 + 2, y1: y1 - 2, z0: 0, z1: z, u0: C.OX + x0 - y1 - C.cx - 8, u1: C.OX + x1 - y0 - C.cx + 8, v0: C.OY + (x0 + y0) / 2 - z - C.cy - 30, v1: C.OY + (x1 + y1) / 2 - C.cy + 8 })); },
  fertig() {
    for (const o of this.an) { const w = this.F.get(o.zu); if (!w) { this.L.push(o); continue; }
      if (o.seite < 0) { (w.hinten || (w.hinten = [])).push(o); w.f = false; w.lang = 0; w.x0 = Math.min(w.x0, o.x0); w.x1 = Math.max(w.x1, o.x1); w.y0 = Math.min(w.y0, o.y0); w.y1 = Math.max(w.y1, o.y1); } else (w.vorn || (w.vorn = [])).push(o);
      w.u0 = Math.min(w.u0, o.u0); w.u1 = Math.max(w.u1, o.u1); w.v0 = Math.min(w.v0, o.v0); w.v1 = Math.max(w.v1, o.v1); }
    const R = ordne(this.L), out = []; for (const o of R) { if (o.hinten) out.push(...o.hinten); out.push(o); if (o.vorn) out.push(...o.vorn); } return out; },
};
window.REIHE = { form, kasten, vor, ordne, Sammler, get paare() { return paare; } };
})();
