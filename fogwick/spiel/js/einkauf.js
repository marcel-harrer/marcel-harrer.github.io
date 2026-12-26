// einkauf.js – Bewohner wünschen sich Dinge, sparen darauf und kaufen sie wirklich im passenden Laden; Wohnung gestalten über den Baumarkt // 27B-DINGE
// Spielstand (alte Stände: fehlt alles, wird still angelegt; Start-Besitz und Start-Aussehen bleiben):
//   G.S.eink = { v: 1, w: { [Person-ID]: Wunsch }, q: [Person-IDs, heute noch zu bedenken], heute: [Person-IDs mit Kauf-Termin], st: { n, g, reno } }
//   Wunsch = { i: Ding-ID oder 'reno', d: seit Tag, r: Raum-Art (reno), sw: Wand [Grund, Stil, Muster, Akzent], sf: Boden [Farbe, Art] | null, b: Laden-ID, h: Uhrzeit, tag: Termin-Tag, go: unterwegs, fehlt: Laden-Typ, den es nicht gibt }
//   G.S.wohn = { [Haushalt]: { [Raum-Art]: { w, f, z } } } – nur was im Baumarkt gekauft wurde (hausansicht.js fragt EINKAUF.stil)
// Leistung: Kauf-Gedanken 1×/Tag, in Häppchen zu 6 Personen je Takt; Wege nur für Leute mit Termin (EINKAUF.tick ist sonst fast leer).
(() => {
'use strict';
const L = (de, en) => ({ de, en }), LG = () => (window.LANG === 'en' ? 'en' : 'de'), tx = (o, v) => { let s = o[LG()]; if (v) for (const k in v) s = s.split('{' + k + '}').join(v[k]); return s; };
const beide = f => { const o = window.LANG; try { window.LANG = 'de'; const de = f(); window.LANG = 'en'; return { de, en: f() }; } finally { window.LANG = o; } };   /* LW3-9: Text in beiden Sprachen bauen (Stapel folgt dem Sprachwechsel) */
const TX = {
  spart: L('Spart auf: {d} ({p} %)', 'Saving up for: {d} ({p}%)'),
  kauft: L('Geht heute einkaufen: {d} ({b})', 'Going shopping today: {d} ({b})'),
  fehlt: L('Hätte gern: {d} – gibt es hier nicht', 'Would love: {d} – not sold in town'),
  neu: L('Neu bei {n}: {d} (aus: {b})', 'New at {n}’s: {d} (from {b})'),
  reno: L('{n} hat das {r} neu gemacht: {d}', '{n} redid the {r}: {d}'),
  bun: L('{n} neue Anschaffungen', '{n} new purchases'),
  brett: L('Möchten kaufen: {d}', 'Want to buy: {d}'),
  tapez: L('Neu tapezieren', 'New wallpaper'), streich: L('Wände streichen', 'Paint the walls'), boden: L(' und neuer Boden', ' and a new floor'),
};
const ROOMN = { living: L('Wohnzimmer', 'living room'), bedroom: L('Schlafzimmer', 'bedroom'), kidroom: L('Kinderzimmer', 'kids’ room'), study: L('Arbeitszimmer', 'study'), kitchen: L('Küche', 'kitchen'), flat: L('Wohnung', 'flat'), trailer: L('Wohnwagen', 'trailer') };
const STYN = { w_paint: L('frisch gestrichen', 'fresh paint'), w_streifen: L('Streifentapete', 'striped wallpaper'), w_blumen: L('Blümchentapete', 'floral wallpaper'), w_karo: L('Karotapete', 'plaid wallpaper'), w_geo: L('Tapete im 80er-Muster', '80s pattern wallpaper'),
  t_musik: L('Musik-Tapete', 'music wallpaper'), t_sport: L('Sport-Tapete', 'sports wallpaper'), t_natur: L('Natur-Tapete', 'nature wallpaper'), t_kinder: L('Kinder-Tapete', 'kids’ wallpaper') };
const FLN = { teppich: L('Teppichboden', 'carpet'), parkett: L('Parkett', 'parquet'), fliese: L('Fliesen', 'tiles'), lino2: L('Linoleum', 'linoleum') };

// ---------- Farben: Lieblingsfarbe → Wand ----------
const FAV = { rosa: '#e9a8b6', mint: '#8fd0b0', tuerkis: '#46b4ac', koralle: '#ea7f68', senf: '#d8a430', creme: '#e8d4a8', orange: '#e07a2c', weiss: '#c8c4b8', rot: '#c84038', blau: '#3e68a4', himmel: '#8fc0dc', gruen: '#5a9a4a', gelb: '#e8c840', lila: '#7a4ab0', flieder: '#b8a2d8', pink: '#e0509a', schwarz: '#3a3a42', grau: '#8a8c92', weinrot: '#7a2a3a', oliv: '#7a7a3a', navy: '#2a3a6a', violett: '#6a4a90' };
const ACC = { rosa: 'mint', mint: 'rosa', tuerkis: 'koralle', koralle: 'tuerkis', senf: 'navy', creme: 'weinrot', orange: 'navy', weiss: 'rot', rot: 'navy', blau: 'senf', himmel: 'gelb', gruen: 'senf', gelb: 'blau', lila: 'gelb', flieder: 'mint', pink: 'tuerkis', schwarz: 'pink', grau: 'pink', weinrot: 'senf', oliv: 'orange', navy: 'koralle', violett: 'gelb' };
const DUNKEL = { schwarz: 1, navy: 1, weinrot: 1, violett: 1, lila: 1, oliv: 1, blau: 1 };
const hx = c => { c = c.replace('#', ''); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
const mix = (a, b, k) => { const x = hx(a), y = hx(b); return '#' + x.map((q, i) => Math.round(q + (y[i] - q) * k).toString(16).padStart(2, '0')).join(''); };
const PAPER = '#f2ead6';
function hsl(c) { const [r, g, b] = hx(c).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l]; }
function hslHex(h, s, l) { const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return '#' + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); }
function favOf(p) { const L0 = (p && p.look) || {}, c = L0.fav || String(L0.top || '').split(':')[1] || L0.color || ''; return FAV[c] ? c : 'creme'; }
function wandFuer(fav, stil) {   // [Grund, Stil, Muster, Akzent]
  const f = FAV[fav] || FAV.creme, a = FAV[ACC[fav] || 'senf'], d = DUNKEL[fav] ? 1 : 0;
  if (d) { const [hh, ss] = hsl(f); return stil === 'w_paint' ? [hslHex(hh, clamp(ss * 0.7, 0.12, 0.5), 0.74), stil, hslHex(hh, ss, 0.6), a] : [hslHex(hh, clamp(ss * 0.6, 0.1, 0.42), 0.84), stil, mix(f, PAPER, 0.08), mix(a, PAPER, 0.12)]; }   // dunkle Farben: Farbton behalten, hell machen (nicht grau)
  if (stil === 'w_paint') return [mix(f, PAPER, d ? 0.5 : 0.42), stil, mix(f, PAPER, 0.2), a];
  return [mix(f, PAPER, d ? 0.7 : 0.62), stil, mix(f, PAPER, d ? 0.1 : 0.04), mix(a, PAPER, 0.12)];
}
function bodenFuer(art, fav, rnd) {
  if (art === 'teppich') return [mix(FAV[fav] || FAV.senf, '#6a5444', 0.42), 'teppich'];
  if (art === 'parkett') return [['#b07a4a', '#9a5a2c', '#c49a5c'][(rnd() * 3) | 0], 'parkett'];
  if (art === 'fliese') return [['#d8d0c0', '#c8d8d0', '#e0c8a8'][(rnd() * 3) | 0], 'fliese'];
  return [['#c8b890', '#b8c4a0', '#d0b8a0'][(rnd() * 3) | 0], 'lino2'];
}

// ---------- Hilfen ----------
const S = () => (window.G && G.S) || null;
const hour = () => { const s = S(); return s ? ((s.time || 0) * 24) % 24 : 12; };
const PE = () => window.PEOPLE || {};
const byId = id => { try { return SIM.personById(id); } catch (e) { return null; } };
const bOf = id => { try { return SIM.bOf(id); } catch (e) { return null; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = Math.random, pick = a => a[(R() * a.length) | 0];
function ens() { const s = S(); if (!s) return null; let E = s.eink; if (!E || typeof E !== 'object' || !E.w) E = s.eink = { v: 1, w: {}, q: [], heute: [], st: { n: 0, g: 0, reno: 0 } }; if (!Array.isArray(E.q)) E.q = []; if (!Array.isArray(E.heute)) E.heute = []; if (!E.st) E.st = { n: 0, g: 0, reno: 0 }; return E; }
const members = hh => { const s = S(); return s ? s.people.filter(p => p.hh === hh) : []; };
const kaeufer = p => p && p.hh && p.age >= 16 && p.role !== 'schueler' && !p.main && !p.key && p.home;

// Preise (G): Dinge nach Katalog-Stufe, Wände/Boden je Art – bezahlt vom eigenen Konto (WOHL), gebucht als Konsum
const PREIS = [0, 120, 260, 480, 800];
const RENO_P = { w_paint: 160, tapete: 280, thema: 320, boden: 240 };
function preis(w) { if (w.i === 'reno') { const st = w.sw ? w.sw[1] : 'w_paint'; return (st === 'w_paint' ? RENO_P.w_paint : st.charCodeAt(0) === 116 ? RENO_P.thema : RENO_P.tapete) + (w.sf ? RENO_P.boden : 0); } const k = window.DINGE && DINGE.get(w.i); return k ? PREIS[clamp(k.preis | 0, 1, 4)] : 200; }
const bedarf = w => Math.round(preis(w) * 1.2 + 150);   // eiserne Reserve: niemand kauft sich arm
const laeden = w => w.i === 'reno' ? ['baumarkt'] : ((window.DINGE && DINGE.get(w.i)) || {}).laden || [];
function wName(w) { if (w.i !== 'reno') return window.DINGE ? DINGE.name(w.i) : w.i; return tx(w.sw && w.sw[1] === 'w_paint' ? TX.streich : TX.tapez) + (w.sf ? tx(TX.boden) : ''); }

// Läden: gibt es einen passenden (offen geführt, nicht geschlossen)? Großmarkt hat keine Kunden-Öffnungszeit → 8–18 mit Personal
function nutzbar(b) { return b && !b.closed && b.betrieb !== 'leer' && !b.ohneWeg; }
function offen(b) { if (!nutzbar(b)) return false; try { if (SIM.isOpen(b)) return true; } catch (e) { /* egal */ } const h = hour(); return b.t === 'grossmarkt' && h >= 8 && h < 18 && (b.staff || 0) > 0; }
function ladenFuer(w, p) {
  const s = S(), ts = laeden(w), home = bOf(p.home), ab = b => home ? Math.abs(b.x - home.x) + Math.abs(b.y - home.y) : 0; let best = null, bs = 1e9, kh = null, ks = 1e9;
  for (const b of s.b) { const i = ts.indexOf(b.t); if (i >= 0) { if (!nutzbar(b)) continue; const sc = i * 12 + ab(b); if (sc < bs) { bs = sc; best = b; } }
    else if (b.t === 'kaufhaus' && window.KRAFT34) { const j = KRAFT34.rang(b, ts, w.i); if (j >= 0 && nutzbar(b)) { kh = b; ks = j * 12 + ab(b); } } }
  return kh && (!best || (ks < bs && (best.t === 'grossmarkt' || best.t === 'supermarkt'))) ? kh : best;   /* 34-KRAFT: eine Abteilung nimmt nie einem kleinen Laden Kundschaft, nur Groß- und Supermarkt */
}
const zu = b => { try { const d = SIM.DB(b); return d.open ? d.open[1] : 18; } catch (e) { return 18; } };   // Ladenschluss
function fehltTyp(w) { const B = (window.SIM && SIM.BDEF) || {}; return laeden(w).find(t => B[t] && !B[t].hidden && B[t].cost) || null; }

// ---------- Wohnung gestalten: welcher Raum, welche Tapete ----------
const HOUSE_R = { huette: 1, reihenhaus: 1, bungalow: 1 };
function raeume(hh) {
  const ps = members(hh), p0 = ps.find(p => p.home) || ps[0], b = p0 && bOf(p0.home); if (!b) return [];
  const d = (SIM.DB && SIM.DB(b)) || {}, kids = ps.some(p => p.age < 13);
  if (b.t === 'wohnwagen') return ['trailer']; if (d.units) return ['flat'];
  if (b.t === 'hof') return ['bedroom', kids ? 'kidroom' : null, 'kitchen'].filter(Boolean);
  if (HOUSE_R[b.t]) return ['living', 'bedroom', kids ? 'kidroom' : 'study', 'kitchen'];
  return [];
}
const THEMA = { musik: 't_musik', tanz: 't_musik', sport: 't_sport', natur: 't_natur', tiere: 't_natur', angeln: 't_natur' };
function renoPlan(p) {
  const s = S(), hh = p.hh, rs = raeume(hh); if (!rs.length) return null;
  const done = (s.wohn && s.wohn[hh]) || {}, age = r => done[r] ? s.day - done[r].z : 1e6;
  const r = rs.slice().sort((a, b) => age(b) - age(a))[0]; if (age(r) < 90) return null;   // jeder Raum höchstens alle 90 Tage
  const kid = r === 'kidroom' ? members(hh).filter(q => q.age < 13).sort((a, b) => a.age - b.age)[0] : null, wer = kid || p, I = wer.interests || [];
  const th = I.map(i => THEMA[i]).find(Boolean); let st;
  if (r === 'kitchen') st = pick(['w_paint', 'w_karo', 'w_paint']);
  else if (kid) st = R() < 0.55 ? 't_kinder' : th || pick(['w_streifen', 'w_geo']);
  else if (th && R() < 0.45) st = th;
  else if (p.age >= 55) st = pick(['w_blumen', 'w_blumen', 'w_streifen', 'w_paint', 'w_karo']);
  else if (p.age < 35) st = pick(['w_geo', 'w_geo', 'w_streifen', 'w_karo', 'w_paint']);
  else st = pick(['w_paint', 'w_streifen', 'w_blumen', 'w_karo', 'w_geo']);
  const fav = favOf(wer), tier = window.DINGE ? DINGE.tier(hh) : 1;
  let sf = null; if (R() < 0.5) { const art = r === 'kitchen' ? pick(['fliese', 'lino2']) : r === 'kidroom' ? pick(['teppich', 'lino2']) : tier >= 2 ? pick(['parkett', 'parkett', 'teppich']) : tier >= 1 ? pick(['teppich', 'parkett', 'lino2']) : pick(['lino2', 'teppich']); sf = bodenFuer(art, fav, R); }
  return { i: 'reno', r, sw: wandFuer(fav, st), sf };
}

// ---------- Wünsche ----------
const HOBBY = { musik: ['gitarre', 'keyboard'], sport: ['hantelbank', 'sporttasche'], angeln: ['angel'], kunst: ['staffelei'], lesen: ['buecherregal'], arcade: ['spielkonsole'], tiere: ['aquarium', 'vogelkaefig'], basteln: ['werkzeugwand'], tanz: ['diskokugel', 'kassettenrekorder'] };
// Hobby-Dinge nur bei Besitz: wer ein Hobby hat und das Ding dafür nicht, wünscht es sich zuerst (Gitarre für Musik …)
function hobbyWunsch(p) { if (!window.DINGE) return null; const I = p.interests || []; for (const i in HOBBY) { if (!I.includes(i)) continue; const L0 = HOBBY[i]; if (L0.some(id => DINGE.has(p.hh, id))) continue; return L0[0]; } return null; }   // Reihenfolge von HOBBY: Musik zuerst
function neuerWunsch(p, E) {
  const s = S(); let w = null; const hb = hobbyWunsch(p);
  if (hb && R() < 0.75) w = { i: hb };
  else if (R() < 0.2) w = renoPlan(p);
  if (!w && window.DINGE) { const L0 = DINGE.wuensche(p, 3); if (L0.length) w = { i: L0[R() < 0.6 ? 0 : Math.min(L0.length - 1, 1)] }; }
  if (!w && hb) w = { i: hb };
  if (!w) return;
  w.d = s.day; E.w[p.id] = w;
}
function hhHatWunsch(p, E) { for (const q of members(p.hh)) if (q !== p && E.w[q.id]) return true; return false; }
function bedenken(p, E) {
  const s = S(); if (!kaeufer(p)) { delete E.w[p.id]; return; }
  let w = E.w[p.id];
  if (!w) { if (R() < 0.14 && !hhHatWunsch(p, E)) neuerWunsch(p, E); w = E.w[p.id]; if (!w) return; }
  if (w.i !== 'reno' && window.DINGE && DINGE.has(p.hh, w.i)) { delete E.w[p.id]; return; }   // hat schon jemand im Haushalt gekauft
  const b = ladenFuer(w, p);
  if (!b) { w.fehlt = fehltTyp(w); w.b = 0; return; }   // bleibt offen (Wunschbrett)
  w.fehlt = null;
  const need = bedarf(w);
  if (s.day - w.d > 45 && (p.geld || 0) < need * 0.5) { delete E.w[p.id]; return; }   // zu teuer – aufgegeben
  if ((p.geld || 0) < need) { w.b = 0; return; }   // spart weiter
  let h0 = 9 + R() * 7.5; try { const sh = SIM.shiftOf(p); if (sh && sh[1] > sh[0] && SIM.workDay(p)) h0 = Math.max(h0, sh[1] + 0.1); } catch (e) { /* egal */ }   // Berufstätige: nach der Schicht
  if (h0 > zu(b) - 0.3) { w.b = 0; return; }   // heute keine Zeit (Schicht bis Ladenschluss) – ein andermal
  w.b = b.id; w.tag = s.day; w.go = 0; w.h = h0; if (!E.heute.includes(p.id)) E.heute.push(p.id);
}

// ---------- Tag (sim.js dayParts) und Takt (sim.js stepRest) ----------
let OFF = false;
function tag() {
  if (OFF) return; const s = S(), E = ens(); if (!s || !E) return;
  for (const id in E.w) { const p = byId(+id), w = E.w[id]; if (!p || !kaeufer(p)) { delete E.w[id]; continue; } if (w.tag !== s.day) { w.go = 0; w.tag = -1; } }
  E.heute = []; E.q = s.people.filter(kaeufer).map(p => p.id);
}
function frei(p) {
  const a = p.act || {}; if (p.queue || p.st === 'away' || p.verletzt > 0 || a.ev) return false;
  if (a.type !== 'zuhause' && a.type !== 'warten' && a.type !== 'freizeit' && a.type !== 'arbeit') return false;   // nach Feierabend direkt von der Arbeit if (a.sub === 'krank' || a.sub === 'dinge' || a.sub === 'helfen') return false;
  const P0 = PE(); try { if (P0.shouldWork && P0.shouldWork(p)) return false; if (P0.inWin && P0.inWin(hour(), p.bed, p.wake)) return false; } catch (e) { return false; }
  if (window.REGIE && REGIE.busy) return false; return true;
}
function tick() {
  if (OFF) return; const s = S(); if (!s || !s.eink) return; const E = s.eink;
  if (E.q.length) for (let k = 0; k < 6 && E.q.length; k++) { const p = byId(E.q.shift()); if (p) try { bedenken(p, E); } catch (e) { console.warn('EINKAUF', e); } }
  if (!E.heute.length) return; const h = hour();
  for (let k = E.heute.length - 1; k >= 0; k--) {
    const pid = E.heute[k], w = E.w[pid], p = byId(pid); if (!w || !p || w.tag !== s.day || !w.b) { E.heute.splice(k, 1); continue; }
    const b = bOf(w.b); if (!nutzbar(b)) { w.b = 0; w.go = 0; E.heute.splice(k, 1); continue; }
    if (w.go) { const a = p.act || {};
      if (a.sub === 'dinge' && a.bid === b.id && p.st === 'in' && p.loc === b.id) { kaufen(p, w, b, E); E.heute.splice(k, 1); }
      else if (a.sub !== 'dinge' && !(a.type === 'weg' && a.then && a.then.sub === 'dinge')) { w.go = 0; w.h = h + 1; }   // unterwegs abgelenkt → später noch einmal
      continue; }
    if (h >= zu(b) - 0.25) { w.tag = -1; E.heute.splice(k, 1); continue; }   // heute nicht mehr – morgen neu
    if (h < w.h || !offen(b) || !frei(p)) continue;
    try { PE().go(p, b, { type: 'freizeit', sub: 'dinge', dur: 3 }); w.go = 1; } catch (e) { w.tag = -1; E.heute.splice(k, 1); }
  }
}
function kaufen(p, w, b, E) {
  const s = S(), pr = preis(w);
  if ((p.geld || 0) < pr || !nutzbar(b) || hour() > zu(b) + 0.75) { w.go = 0; w.tag = -1; return false; }   // wer vor Ladenschluss losging, wird noch bedient
  const mult = Math.max(1, Math.round(pr / 60));
  if (!SIM.sell(b, null, mult)) { w.go = 0; w.tag = -1; return false; }   // ausverkauft: ein andermal
  p.geld -= pr; if (window.WOHL && WOHL.ausgabe) WOHL.ausgabe(p, pr);
  b.dU = Math.round((b.dU || 0) + pr); b.dN = (b.dN || 0) + 1;   // Umsatz mit Dingen (Statistik am Laden)
  const nb = (() => { try { return SIM.bn ? SIM.bn(b) : SIM.nm(b.t); } catch (e) { return b.t; } })();
  let news;
  if (w.i === 'reno') { const H = s.wohn || (s.wohn = {}), o = H[p.hh] || (H[p.hh] = {}), alt = o[w.r]; o[w.r] = { w: w.sw, f: w.sf || (alt && alt.f) || null, z: s.day }; E.st.reno++; try { window.HAUS && HAUS.dirty && HAUS.dirty(); } catch (e) { /* egal */ }
    news = beide(() => tx(TX.reno, { n: p.first, r: tx(ROOMN[w.r] || ROOMN.living), d: tx(STYN[w.sw[1]] || STYN.w_paint) + (w.sf ? ', ' + tx(FLN[w.sf[1]] || FLN.teppich) : '') })); }   /* LW3-9: Stapel-Zeile zweisprachig */
  else { if (window.DINGE) DINGE.add(p.hh, w.i); news = beide(() => tx(TX.neu, { n: p.first, d: wName(w), b: (() => { try { return SIM.bn ? SIM.bn(b) : SIM.nm(b.t); } catch (e) { return nb; } })() })); }   /* LW3-9: zweisprachig */
  if (b.t === 'kaufhaus' && window.KRAFT34) KRAFT34.zaehl();   /* 34-KRAFT */
  E.st.n++; E.st.g = Math.round(E.st.g + pr); delete E.w[p.id];
  p.mood = clamp((p.mood || 0) + 1.2, -10, 10); const P0 = PE();
  try { P0.mem && P0.mem(p, 'goennen', { t: b.t }); P0.bubble && P0.bubble(p, 'herz'); } catch (e) { /* egal */ }
  try { window.NEWS && NEWS.add({ k: 'dinge', cat: 'szene', ic: w.i === 'reno' ? 'leiter' : w.i === 'gitarre' || w.i === 'keyboard' ? 'musik' : 'tuete', col: 'gruen', t: news, who: p.id, bun: { de: TX.bun.de, en: TX.bun.en } }); } catch (e) { /* egal */ }
  return true;
}

// ---------- für andere Dateien ----------
function stil(hh, kind, sty) { const s = S(), o = s && s.wohn && s.wohn[hh], e = o && o[kind]; if (!e || !e.w) return null; return Object.assign({}, sty, { w: e.w, f: e.f || sty.f }); }
function text(p) {   // Akte: Wunsch-Zeile
  const s = S(), E = s && s.eink, w = E && E.w[p.id]; if (!w) return '';
  if (w.fehlt) return tx(TX.fehlt, { d: wName(w) });
  if (w.tag === s.day && w.b) { const b = bOf(w.b); return tx(TX.kauft, { d: wName(w), b: b ? (SIM.bn ? SIM.bn(b) : SIM.nm(b.t)) : '' }); }
  if (!w.b && !ladenFuer(w, p)) return tx(TX.fehlt, { d: wName(w) });
  return tx(TX.spart, { d: wName(w), p: Math.min(99, Math.round(100 * Math.max(0, p.geld || 0) / bedarf(w))) });
}
function brett(add, built) {   // Wunschbrett: offene Wünsche ohne Laden → Zeile beim fehlenden Laden-Typ
  const s = S(), E = s && s.eink; if (!E) return; const seen = {};
  for (const id in E.w) { const w = E.w[id]; if (!w.fehlt || (built && built[w.fehlt])) continue; const p = byId(+id); if (!p) continue; const r = add(w.fehlt, p, null, 0); if (!r) continue; const n = wName(w), k = w.fehlt + '|' + n; r.dg = r.dg || []; if (!seen[k] && r.dg.length < 3) { seen[k] = 1; r.dg.push(n); } }
}
const brettZeile = dg => dg && dg.length ? tx(TX.brett, { d: dg.join(', ') }) : '';
function stats() { const s = S(), E = s && s.eink; if (!E) return null; const w = Object.values(E.w); return { kauf: E.st.n, g: E.st.g, reno: E.st.reno, offen: w.length, fehlt: w.filter(x => x.fehlt).length, heute: E.heute.length }; }

window.EINKAUF = { tag, tick, stil, text, brett, brettZeile, stats, preis, bedarf, renoPlan, wandFuer, bodenFuer, FAV,
  _bedenken: p => bedenken(p, ens()), _kaufen: (p, b) => { const E = ens(), w = E.w[p.id]; return !!(w && kaufen(p, w, b, E)); },
  get off() { return OFF; }, set off(v) { OFF = !!v; } };
})();
