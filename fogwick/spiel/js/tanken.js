// Fogwick 1985 – Tanken mit Logik (// 29-TANK). Konzept: Warteschlange.md „Stadtbus echt“ → „Ergänzung Marcel 12:59“.
// p.auto.tank (0–100) sinkt mit gefahrenen Feldern. Entscheidung NUR beim Losfahren (VERKEHR.los wird umhüllt):
//   < 20 %  + offene Tankstelle → Umweg: Auto hält an der Zapfsäule (Schlange sichtbar), Fahrer steigt aus und zahlt (SIM.sell → Stadt bzw. Pächter).
//   < 20 %  + keine Tankstelle im Ort → Fahrt aus dem Ort „über den Pass“ (Auto fährt zum Kartenrand, Zeit vergeht unsichtbar),
//            etwas Murren (Warum?-Zeile, Erinnerung) und ab der 2. Passfahrt Wunsch nach einer Tankstelle.
// Unsichtbare Autos (über 48 / ohne Wagen) werden alle 2 s grob mitgerechnet (Ortswechsel → Verbrauch → still tanken).
// Taxi: eigene Flotten-Tankfüllung, hält sichtbar an der Säule. Spedition: tankt still als Firmenkunde. Bus tankt im Depot (nicht hier).
// Gespeichert: S.tank { v, st: { id: Tageszahlen }, f: { firmenId: Tank }, pass } + p.auto.tank. Alte Stände: Tank zufällig 40–100 %.
(function () {
'use strict';
const T = 16, LOW = 20, RATE = 0.32, PUMP_H = 10 / 60, PASS_H = 0.75, PREIS_PASS = 1.3;
const en = () => window.LANG === 'en', L = (d, e) => en() ? e : d;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let VK = null, oLos = null, oSchritt = null, oTick = null, sRef = null, scanT = 0, edges = null, edgeT = 0;
const RES = new Map();            // Stations-Id → Array der Plätze (Auto oder null): erst Zapfsäulen, dann Schlange
const LASTLOC = new WeakMap();    // Person → letzter Ort (für unsichtbare Autos)
const S = () => window.SIM && SIM.S;
const sek = h => h * ((window.SIM && SIM.DAY_SEC) || 300) / 24;

// ---------- Speicher + Migration ----------
function st() { const s = S(); if (!s) return null; if (sRef !== s) { sRef = s; RES.clear(); edges = null; mig(s); } return s.tank; }
function mig(s) { const neu = !s.tank || typeof s.tank !== 'object'; if (neu) s.tank = { v: 1, st: {}, f: {}, pass: 0 };
  for (const p of s.people || []) if (p.auto && typeof p.auto.tank !== 'number') p.auto.tank = neu ? 40 + Math.random() * 60 : 100; }
function tankOf(p) { if (typeof p.auto.tank !== 'number' || !(p.auto.tank >= 0)) p.auto.tank = 100; return p.auto.tank; }   // neu gekauftes Auto: voll
function firmTank(id) { const f = st().f; if (typeof f[id] !== 'number') f[id] = 40 + Math.random() * 60; return f[id]; }
function stat(b) { const T0 = st(), s = S(); let o = T0.st[b.id]; if (!o) o = T0.st[b.id] = { d: s.day, n: 0, g: 0, f: 0, nY: 0, gY: 0 };
  if (o.d !== s.day) { const gestern = o.d === s.day - 1; o.nY = gestern ? o.n : 0; o.gY = gestern ? o.g : 0; o.d = s.day; o.n = 0; o.g = 0; o.f = 0; } return o; }

// ---------- Tankstellen ----------
const stationen = () => (S().b || []).filter(b => b.t === 'tankstelle' && !b.closed);
function naechste(x, y) { let best = null, bd = 1e9; for (const b of stationen()) { if (!SIM.isOpen(b)) continue; const d = Math.abs(b.x - x) + Math.abs(b.y - y); if (d < bd) { bd = d; best = b; } } return best; }
const pumpen = b => (b.lv | 0) >= 3 ? 3 : 2;
function lage(b) { const d = SIM.DB(b) || { w: 2, h: 2 }, dr = SIM.doorOf(b); let vx = b.x + d.w / 2 - (dr[0] + 0.5), vy = b.y + d.h / 2 - (dr[1] + 0.5);
  if (Math.abs(vx) >= Math.abs(vy)) { vx = Math.sign(vx) || 1; vy = 0; } else { vy = Math.sign(vy); vx = 0; } return { cx: dr[0] * T + 8, cy: dr[1] * T + 8, vx, vy }; }
function platz(b, k) { const G = lage(b), px = -G.vy, py = G.vx, n = pumpen(b);
  if (k < n) { const o = (k - (n - 1) / 2) * 11; return [G.cx + G.vx * 15 + px * o, G.cy + G.vy * 15 + py * o]; }   // Zapfinsel auf dem Vorplatz
  const j = k - n + 1; return [G.cx + px * (n * 5.5 + j * 14) - G.vx * 2, G.cy + py * (n * 5.5 + j * 14) - G.vy * 2]; }   // Schlange am Straßenrand
function reserv(b) { let a = RES.get(b.id); if (!a) RES.set(b.id, a = []); return a; }
function nimm(b, c) { const a = reserv(b); let k = a.indexOf(null); if (k < 0 || k >= pumpen(b) + 4) k = a.length; if (k >= pumpen(b) + 4) return -1; a[k] = c; return k; }
function gib(bid, c) { const a = RES.get(bid); if (!a) return; const k = a.indexOf(c); if (k >= 0) a[k] = null; while (a.length && a[a.length - 1] === null) a.pop(); }
const schlange = b => { const a = RES.get(b.id) || []; let q = 0, z = 0; a.forEach((c, k) => { if (c && c._tk && c._tk.ph === 'tank') { if (k < pumpen(b)) z++; else q++; } });   /* nur wer schon dort steht */ return { z, q }; };

// ---------- Kartenrand („über den Pass“) ----------
function randPunkte() { const now = performance.now(); if (edges && now - edgeT < 30000) return edges; edgeT = now; edges = [];
  const W = SIM.MW, H = SIM.MH, str = (x, y) => { const k = SIM.ter(x, y); return k === 4 || k === 5 || k === 6; };
  for (let x = 0; x < W; x++) { if (str(x, 0)) edges.push([x, 0, 0, -1]); if (str(x, H - 1)) edges.push([x, H - 1, 0, 1]); }
  for (let y = 0; y < H; y++) { if (str(0, y)) edges.push([0, y, -1, 0]); if (str(W - 1, y)) edges.push([W - 1, y, 1, 0]); }
  return edges; }
function rand(x, y) { let best = null, bd = 1e9; for (const e of randPunkte()) { const d = Math.abs(e[0] - x) + Math.abs(e[1] - y); if (d < bd) { bd = d; best = e; } } return best; }

// ---------- Bezahlen, Murren, Wunsch ----------
function kasse(b, p, mult, firma) { const g0 = p ? p.geld : 0; try { SIM.sell(b, p, mult); } catch (e) { /* egal */ }
  const o = stat(b), pay = ((SIM.DB(b) || {}).price || 1) * 2.2 * mult; o.n++; if (firma) o.f++; o.g += p ? (g0 - p.geld > 0 ? g0 - p.geld : pay) : pay; }
const menge = t => Math.max(1, Math.min(3, Math.round((100 - t) / 30)));
function voll(p, b) { const m = menge(tankOf(p)); kasse(b, p, m, false); p.auto.tank = 100; try { PEOPLE.mem(p, 'tanken', {}); } catch (e) { /* egal */ } }
function pass(p) { const T0 = st(), m = menge(tankOf(p)); p.auto.tank = 100; p.auto.pass = (p.auto.pass | 0) + 1; T0.pass++;
  p.geld -= m * 2.2 * PREIS_PASS;   // Geld bleibt nicht im Ort, etwas teurer
  try { PEOPLE.hit(p, 1 + Math.min(3, p.auto.pass * 0.4), 'pass'); PEOPLE.mem(p, 'pass', {}); } catch (e) { /* egal */ }
  wunsch(p); }
function wunsch(p) { const s = S(); if ((p.auto.pass | 0) < 2 || !s.wishes) return; const d = SIM.DB({ t: 'tankstelle' }); if (d && d.tier > (s.stage || 0) || window.LEITER && LEITER.zu('tankstelle') /* 69-LEITER */) return;
  if (stationen().length || s.wishes.some(w => w.t === 'tankstelle' || w.pid === p.id) || s.wishes.length >= 4) return;
  const w = { id: s.nextId++, pid: p.id, t: 'tankstelle', day: s.day }; s.wishes.push(w); p.wish = w.t;
  try { PEOPLE.bubble(p, 'idee', true); } catch (e) { /* egal */ } try { SIM.emit && SIM.emit('event', { type: 'wish', w, p }); } catch (e) { /* egal */ } }

// ---------- Verbrauch ----------
function besitzer(c) { if (c.pid != null && !c.taxi) { const p = SIM.personById(c.pid); return p && p.auto ? { p } : null; } if (c.taxi) return { f: c.taxi }; if (c.zb !== undefined && c.s) return { f: c.s, van: 1 }; return null; }
function verbrauch(c, ok) { if (!ok || !c.vk || !c.vk.r) return; const o = besitzer(c); if (!o) return; const a = c.vk.r.length * RATE * (0.85 + Math.random() * 0.3);
  if (o.p) o.p.auto.tank = Math.max(0, tankOf(o.p) - a); else { const f = st().f; f[o.f] = Math.max(0, firmTank(o.f) - a); } }

// ---------- Entscheidung beim Losfahren ----------
const fest = o => Object.assign({}, o || {}, { fest: 1 });   // 31-PARK: Halt an Säule/Rand ist kein Parkplatz-Wunsch
function planen(c, von, nach, pA, pB, opt) {
  const o = besitzer(c); if (!o) return null;
  const t = o.p ? tankOf(o.p) : firmTank(o.f); if (t >= LOW) return null;
  if (o.van) { const b = naechste(von[0], von[1]); if (b) kasse(b, null, 4, true); st().f[o.f] = 100; return null; }   // Spedition: still als Firmenkunde
  const b = naechste(von[0], von[1]);
  if (b) { const k = nimm(b, c); if (k < 0) return null; const dr = SIM.doorOf(b), pos = platz(b, k);
    if (!oLos.call(VK, c, von, dr, pA, pos, fest(opt))) { gib(b.id, c); return null; }
    c._tk = { b: b.id, k, ph: 'hin', park: pB, t: 0 }; c.legs = c.legs || []; c.legs.unshift([dr, nach]); verbrauch(c, true); return true; }
  if (o.f) { st().f[o.f] = 100; return null; }            // Taxi ohne Tankstelle: tankt unterwegs, ohne Folgen
  if (stationen().length) return null;                     // Tankstelle da, aber zu → später
  const e = rand(von[0], von[1]); if (!e) { pass(o.p); return null; }
  const out = [e[0] * T + 8 + e[2] * 48, e[1] * T + 8 + e[3] * 48];
  if (!oLos.call(VK, c, von, [e[0], e[1]], pA, out, fest(opt))) { pass(o.p); return null; }
  c._tk = { ph: 'pass', park: pB, out, t: 0 }; c.legs = c.legs || []; c.legs.unshift([[e[0], e[1]], nach]); verbrauch(c, true); return true;
}
function los(c, von, nach, pA, pB, opt) {
  if (!c || !st()) return oLos.apply(VK, arguments);
  try {
    const k = c._tk;
    if (k && k.ph === 'weiter') { c._tk = null; const ok = oLos.call(VK, c, von, nach, k.out || pA, k.park, opt); verbrauch(c, ok); return ok; }
    if (k) { if (k.b) gib(k.b, c); c._tk = null; }        // alte Fahrt abgebrochen
    const r = planen(c, von, nach, pA, pB, opt); if (r) return true;
  } catch (e) { /* nie die Fahrt stören */ }
  const ok = oLos.apply(VK, arguments); try { verbrauch(c, ok); } catch (e) { /* egal */ } return ok;
}
function schritt(c, dt) {
  const k = c && c._tk; if (!k || k.ph === 'weiter') return oSchritt.call(VK, c, dt);
  try {
    if (k.ph === 'hin' || k.ph === 'pass') { if (!oSchritt.call(VK, c, dt)) return false;
      if (k.ph === 'hin') { k.ph = 'tank'; k.t = 0; } else { k.ph = 'passW'; k.t = 0; c.x = c.y = -9999; } return false; }
    if (k.ph === 'passW') { k.t += dt; if (k.t < sek(PASS_H)) return false; c.x = k.out[0]; c.y = k.out[1]; const p = c.pid != null ? SIM.personById(c.pid) : null; if (p && p.auto) pass(p); k.ph = 'weiter'; return true; }
    if (k.ph === 'tank') { const b = SIM.bOf(k.b); if (!b) { k.ph = 'weiter'; return true; }
      const n = pumpen(b), a = reserv(b);
      if (k.k >= n) { const fr = a.findIndex((x, i) => i < n && !x); if (fr < 0) return false; a[k.k] = null; a[fr] = c; k.k = fr; }   // Säule frei → vorrücken
      const z = platz(b, k.k), dx = z[0] - c.x, dy = z[1] - c.y, d = Math.hypot(dx, dy);
      if (d > 0.5) { const s = 26 * dt; if (d <= s) { c.x = z[0]; c.y = z[1]; } else { c.x += dx / d * s; c.y += dy / d * s; } return false; }
      k.t += dt; if (k.t < sek(PUMP_H)) return false;
      const p = c.pid != null && !c.taxi ? SIM.personById(c.pid) : null;
      if (p && p.auto) voll(p, b); else if (c.taxi) { kasse(b, null, 3, true); st().f[c.taxi] = 100; }
      gib(b.id, c); k.ph = 'weiter'; return true; }
  } catch (e) { c._tk = null; }
  return oSchritt.call(VK, c, dt);
}

// ---------- Unsichtbar mitgerechnet (alle 2 s) ----------
function scan() {
  const s = S(), sicht = new Set(); for (const c of SIM.cars || []) if (c.pid != null) sicht.add(c.pid);
  for (const [bid, a] of RES) for (let i = 0; i < a.length; i++) { const c = a[i]; if (c && (!c._tk || c._tk.b !== bid)) a[i] = null; }   // gelöschte Autos geben ihren Platz frei
  for (const p of s.people) { if (!p.auto) continue; tankOf(p); if (sicht.has(p.id)) { LASTLOC.delete(p); continue; }
    const loc = p.st === 'in' ? p.loc : null; if (!loc) continue; const last = LASTLOC.get(p); LASTLOC.set(p, loc); if (last == null || last === loc) continue;
    const b1 = SIM.bOf(last), b2 = SIM.bOf(loc); if (!b1 || !b2) continue; const dist = Math.abs(b1.x - b2.x) + Math.abs(b1.y - b2.y); if (dist <= 6) continue;
    p.auto.tank = Math.max(0, p.auto.tank - dist * RATE * 1.4); if (p.auto.tank >= LOW) continue;
    const b = naechste(b2.x, b2.y); if (b) voll(p, b); else if (!stationen().length) pass(p); }
}
function tick(dt) { const r = oTick.apply(VK, arguments); try { if (st()) { scanT -= dt > 0 ? Math.min(dt, 1) : 0; if (scanT <= 0) { scanT = 2; scan(); } } } catch (e) { /* egal */ } return r; }

// ---------- Fahrer an der Säule (render.js // 29-TANK figuren) ----------
const ENT = new Map();
function figuren(list) { try { if (!sRef) return; for (const c of SIM.cars || []) { const k = c._tk; if (!k || k.ph !== 'tank' || c.pid == null || c.taxi) continue;
  const b = SIM.bOf(k.b); if (!b || k.k >= pumpen(b)) continue; const f = k.t / sek(PUMP_H); if (f < 0.12 || f > 0.9) continue;
  const p = SIM.personById(c.pid); if (!p) continue; let e = ENT.get(p.id);
  if (!e) { e = { kind: 'tankfig', id: 'tank_' + p.id, st: 'out', talkT: 0, anim: 0, moving: false, age: p.age, sex: p.sex, seed: p.seed, look: p.look, markeAn: 0 }; ENT.set(p.id, e); if (ENT.size > 200) ENT.delete(ENT.keys().next().value); }
  const G = lage(b), px = -G.vy, py = G.vx, side = k.k % 2 ? 1 : -1;   // neben der Fahrertür, Blick zur Säule/Kasse
  e.look = p.look; e.x = c.x + px * 7 * side; e.y = c.y + py * 7 * side + 3; e._px = e.x; e._py = e.y; e._dir = G.vx ? (G.vx > 0 ? 0 : 3) : (G.vy > 0 ? 1 : 2); e.moving = false; e.anim = 0; list.push(e); } } catch (e) { /* egal */ } }

// ---------- Karte der Tankstelle (ui.js // 29-TANK cardHtml) ----------
function cardHtml(id) { try { const b = SIM.bOf(id); if (!b || b.t !== 'tankstelle' || !st()) return '';
  const o = stat(b), q = schlange(b), autos = S().people.filter(p => p.auto), avg = autos.length ? Math.round(autos.reduce((a, p) => a + tankOf(p), 0) / autos.length) : 0, low = autos.filter(p => p.auto.tank < LOW).length;
  const a1 = L('Tankkunden heute ' + o.n + ' (gestern ' + o.nY + ') · Umsatz ' + Math.round(o.g) + ' G (gestern ' + Math.round(o.gY) + ' G)', 'Fuel customers today ' + o.n + ' (yesterday ' + o.nY + ') · Sales ' + Math.round(o.g) + ' G (yesterday ' + Math.round(o.gY) + ' G)');
  const a2 = [L('Zapfsäulen ' + q.z + '/' + pumpen(b), 'Pumps ' + q.z + '/' + pumpen(b))]; if (q.q) a2.push(L(q.q + ' in der Schlange', q.q + ' waiting in line')); if (o.f) a2.push(L('davon Firmen ' + o.f, 'business ' + o.f));
  a2.push(L('Autos im Ort ' + autos.length + ', Ø Tank ' + avg + ' %', 'Cars in town ' + autos.length + ', avg. tank ' + avg + ' %')); if (low) a2.push(L(low + ' fast leer', low + ' nearly empty'));
  return '<p class="kst-s">' + esc(a1) + '</p><p class="kst-s">' + esc(a2.join(' · ')) + '</p>'; } catch (e) { return ''; } }

// ---------- Texte + Anschluss ----------
if (window.I18N) { Object.assign(I18N.de, { s_m_tanken: 'hat an der Tankstelle vollgetankt', s_m_pass: 'musste zum Tanken über den Pass fahren' }); Object.assign(I18N.en, { s_m_tanken: 'filled up at the gas station', s_m_pass: 'had to drive over the pass for gas' }); }
function an() { const V = window.VERKEHR; if (!V || V._tank) return !!V; VK = V; oLos = V.los; oSchritt = V.schritt; oTick = V.tick; V.los = los; V.schritt = schritt; V.tick = tick; V._tank = 1; return true; }
if (!an()) { const iv = setInterval(() => { if (an()) clearInterval(iv); }, 200); }
window.TANKEN = { LOW, RATE, figuren, cardHtml, stat: b => (st() ? stat(b) : null), tankOf, schlange, get res() { return RES; }, scan };
})();
