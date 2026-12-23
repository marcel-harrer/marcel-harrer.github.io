// AUTOKARTE (0.26): Autos antippen – kleine Karte mit Besitzer, Automarke (erfundene 80er-Namen), Farbe, Zustand, bei Lieferwagen/Taxi/Bus Firma bzw. Linie.
// Treffer-Test läuft NUR beim Tipp (render.js hitsAt → AUTOKARTE.hits), nie im Bild-Takt. Die Karte nutzt das Fensterchen von ui.js (TIPP.show → placeBox),
// verdeckt also nie Lupe/Glocke/Pause/Tempo. Mehrere Treffer (Person/Gebäude/Auto) → vorhandene „Was meinst du?“-Auswahl.
(() => {
'use strict';
const en = () => window.LANG === 'en', L = (d, e) => en() ? e : d;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Eigene Marken (keine echten): je Autoklasse 3 Namen, fest je Auto (aus Besitzer-Nummer)
const MARKE = [
  ['Tamura Kiwi', 'Pemberton Pip', 'Rosko Minnow'],          // 0 kleiner Schrägheck
  ['Halden Regent', 'Brookline Monarch', 'Corvane Esquire'],  // 1 Limousine mit Chromleiste
  ['Oakridge Homestead', 'Bellmont Caravel', 'Larkin Prairie'] // 2 Kombi mit Holzdekor
];
const KLASSE = [L.bind(null, 'Kleinwagen', 'Hatchback'), L.bind(null, 'Limousine', 'Sedan'), L.bind(null, 'Kombi', 'Station wagon')];
const VAN_MARKE = ['Kessler Cargo 300', 'Dunmore Hauler'], BUS_MARKE = 'Graybrook Coach';
const FARBE = [['Rot', 'Red'], ['Blau', 'Blue'], ['Senfgelb', 'Mustard'], ['Mintgrün', 'Mint green'], ['Weiß', 'White'], ['Anthrazit', 'Charcoal'], ['Grün', 'Green'], ['Flieder', 'Lilac']];
const VAN_FARBE = [['Gelb', 'Yellow'], ['Weiß', 'White'], ['Türkis', 'Turquoise'], ['Orange', 'Orange']];
const fa = a => a ? (en() ? a[1] : a[0]) : '';
const hash = n => { let h = (n | 0) * 2654435761 >>> 0; h ^= h >>> 15; return h >>> 0; };
const SIMx = () => window.SIM, Gx = () => window.G;
const bName = b => { try { return SIMx().bn(b) + (b.firma && b.firma.name ? ' \u201e' + b.firma.name + '\u201c' : ''); } catch (e) { return '?'; } };
const bOf = id => { try { return id ? SIMx().bOf(id) : null; } catch (e) { return null; } };
const pOf = id => { try { return id ? SIMx().personById(id) : null; } catch (e) { return null; } };
const pName = p => { try { return window.PEOPLE ? PEOPLE.name(p) : p.first; } catch (e) { return p.first || '?'; } };
// Fahrzeug-Beschreibung (Art, Marke, Farbe, Besitzer, Firma, Zustand)
function info(h) {
  const r = h.ref, o = { art: h.art, img: null };
  if (h.art === 'pkw') { const v = r.v | 0, k = (v >> 4) & 3, c = (v >> 1) & 7, taxi = !!r.taxi;
    o.p = taxi ? null : pOf(r.pid); o.marke = MARKE[Math.min(2, k)][hash(taxi ? r.taxi : r.pid || 7) % 3] + (taxi ? ' Taxi' : '');
    o.farbe = taxi ? L('Taxigelb', 'Taxi yellow') : fa(FARBE[c]); o.klasse = KLASSE[Math.min(2, k)]();
    if (taxi) { const tb = bOf(r.taxi); o.art = 'taxi'; o.firma = tb ? bName(tb) : ''; o.p = tb && (pOf(tb.firma && tb.firma.owner) || (tb.betrieb === 'pacht' && pOf(tb.paechter))) || null; o.stadt = !o.p; }
  } else if (h.art === 'van') { const sp = bOf(r.s); o.marke = VAN_MARKE[(r.s | 0) % 2]; o.farbe = fa(VAN_FARBE[r.col & 3]); o.klasse = L('Lieferwagen', 'Delivery van');
    o.firma = sp ? bName(sp) : ''; o.p = sp && (pOf(sp.firma && sp.firma.owner) || (sp.betrieb === 'pacht' && pOf(sp.paechter))) || null; o.stadt = !o.p;
  } else if (h.art === 'bus') { o.marke = BUS_MARKE; o.farbe = L('Creme & Blau', 'Cream & blue'); o.klasse = L('Linienbus', 'Coach'); o.firma = L('Nebeltal-Linie \u00b7 Bus der Zuzügler', 'Mist Valley Line \u00b7 newcomers\u2019 bus'); o.stadt = 1; }
  o.zust = zustand(h); return o; }
function zustand(h) { const r = h.ref;
  try {
    if (h.art === 'bus') return r.ph === 'halt' ? L('Hält an der Bushaltestelle', 'Stopped at the bus stop') : r.ph === 'out' ? L('Fährt aus Fogwick hinaus', 'Leaving Fogwick') : L('Fährt zur Bushaltestelle', 'Heading for the bus stop');
    if (h.art === 'van') { const g = r.g ? t('s_gut_' + r.g) : '', z = bOf(r.zb), hb = bOf(r.halt);
      if (r.wait > 0 && hb) return L('Lädt bei: ', 'Loading at: ') + bName(hb);
      if (hb && r.halt !== r.zb) return L('Holt ' + g + ' bei: ', 'Picking up ' + g + ' at: ') + bName(hb);
      if (z && (r.halt === r.zb || !r.legs || r.legs.length > 1)) return L('Bringt ' + g + ' zu: ', 'Taking ' + g + ' to: ') + bName(z);
      return L('Fährt zurück zum Betrieb', 'Driving back to the yard'); }
    if (r.taxi) return L('Fährt Fahrgäste durch Fogwick', 'Driving passengers around Fogwick');
    const p = pOf(r.pid), home = p && p.home;
    if (r.pts) { const z = bOf(r.to); return z ? (z.id === home ? L('Unterwegs nach Hause', 'On the way home') : L('Unterwegs nach: ', 'On the way to: ') + bName(z)) : L('Unterwegs', 'On the road'); }
    const a = bOf(r.at); return a ? (a.id === home ? L('Parkt zu Hause', 'Parked at home') : L('Parkt bei: ', 'Parked at: ') + bName(a)) : L('Parkt', 'Parked');
  } catch (e) { return ''; } }
// Bildchen des Fahrzeugs (aus den Spielmodellen, einmal je Art/Farbe/Klasse)
const thumbs = {};
function thumb(h) { const r = h.ref; let id, v;
  if (h.art === 'pkw') { id = 'st_auto'; try { v = window.STRASSENART && STRASSENART.autoV ? (STRASSENART.autoV({ v: r.v, r: 0 }) & ~3) | 0 : 0; } catch (e) { v = 0; } }
  else if (h.art === 'van') { id = 'van'; v = (r.col & 3) << 1; } else { id = 'bus'; v = 0; }
  const k = id + ':' + v; if (thumbs[k] !== undefined) return thumbs[k];
  let c = null; try { if (window.ART2 && ART2.thumb) c = ART2.thumb(id, v); } catch (e) { c = null; } return (thumbs[k] = c); }
function bild(h) { const c = thumb(h); if (c && c.toDataURL) { const im = document.createElement('img'); im.alt = ''; try { im.src = c.toDataURL(); return im; } catch (e) { /* weiter */ } }
  const s = document.createElement('span'); s.className = 'ak-ph'; return s; }
// Treffer-Test (nur beim Tipp): Fahrzeuge in der Nähe des Fingers, Fläche mind. 44×44 Bildschirmpunkte
function hits(cx, cy, out) { const G = Gx(), S = SIMx(); if (!G || !G.clientOf || !S) return; let a, b;
  try { a = G.clientOf(0, 0, 0); b = G.clientOf(16, 0, 0); } catch (e) { return; } const k = Math.max(6, Math.hypot(b[0] - a[0], b[1] - a[1]));
  const test = (ref, art, gr) => { const p = G.clientOf(ref.x, ref.y, 3 * gr), hw = Math.max(22, k * 0.8 * gr), hh = Math.max(22, k * 0.55 * gr), dx = cx - p[0], dy = cy - (p[1] - k * 0.12 * gr);
    if (!(Math.abs(dx) < hw && Math.abs(dy) < hh)) return;
    if (pers && !(Math.abs(dx) < k * 0.6 * gr && Math.abs(dy) < k * 0.4 * gr)) return;   // steht eine Person unter dem Finger, zählt nur ein Tipp direkt aufs Auto (sonst nervt die Auswahl)
    out.push({ k: 'c', art, ref, z: -5e5 - (dx * dx + dy * dy) }); };
  const pers = out.some(x => x.k === 'p');
  try { for (const c of S.cars || []) test(c, 'pkw', 1); for (const v of S.vans || []) test(v, 'van', 1.05); if (S.bus) test(S.bus, 'bus', 1.8); } catch (e) { /* egal */ } }
// Karte (Inhalt) – das Fensterchen selbst stellt ui.js (TIPP.show)
let tim = 0;
function karte(h, cx, cy) { const T = window.TIPP; if (!T || !T.show) return false; const o = info(h);
  const box = document.createElement('div'); box.id = 'tippwahl'; box.className = 'akarte'; box.dataset.pass = '1';
  const kopf = document.createElement('div'); kopf.className = 'ak-k'; kopf.appendChild(bild(h)); const kt = document.createElement('div'); kt.innerHTML = '<b>' + esc(o.marke) + '</b><i>' + esc(o.klasse + ' \u00b7 ' + o.farbe) + '</i>'; kopf.appendChild(kt); box.appendChild(kopf);
  const pz = document.createElement('p'); pz.className = 'tw-p ak-z'; pz.textContent = o.zust; box.appendChild(pz);
  if (o.firma) { const pf = document.createElement('p'); pf.className = 'tw-p'; pf.textContent = (h.art === 'bus' ? L('Linie: ', 'Line: ') : L('Firma: ', 'Company: ')) + o.firma; box.appendChild(pf); }
  if (o.p) { const bt = document.createElement('button'); bt.className = 'ak-own'; try { bt.appendChild(T.icon({ k: 'p', ref: o.p })); } catch (e) { /* egal */ }
    const sp = document.createElement('span'); sp.innerHTML = esc(pName(o.p)) + '<i>' + esc(h.art === 'pkw' ? L('Besitzer \u00b7 Akte öffnen', 'Owner \u00b7 open file') : L('Inhaber \u00b7 Akte öffnen', 'Owner \u00b7 open file')) + '</i>'; bt.appendChild(sp);
    bt.onclick = ev => { ev.stopPropagation(); T.close(); zuPerson(o.p); }; box.appendChild(bt); }
  else if (o.stadt) { const ps = document.createElement('p'); ps.className = 'tw-p'; ps.textContent = h.art === 'bus' ? L('Fährt im Auftrag der Gemeinde.', 'Runs on behalf of the town.') : L('Gehört der Stadt (Stadtbetrieb).', 'Owned by the town (town business).'); box.appendChild(ps); }
  T.show(box, cx, cy);
  clearInterval(tim); tim = setInterval(() => { if (!box.isConnected) { clearInterval(tim); return; } const z = zustand(h); if (z && z !== pz.textContent) pz.textContent = z; }, 1000);   // Zustand läuft mit (1×/s, nur solange offen)
  try { const S = Gx().S; S.stat.autoKarte = (S.stat.autoKarte || 0) + 1; } catch (e) { /* egal */ }
  return true; }
function zuPerson(p) { const G = Gx(); try { if (p.st !== 'in' && p.st !== 'away' && G.focus) G.focus(p.x, p.y); } catch (e) { /* egal */ }
  try { if (window.STORY && STORY.openFile) STORY.openFile(p); else if (window.ui && ui.file) ui.file(G.person(p)); } catch (e) { /* egal */ } }
const label = h => { try { return info(h).marke; } catch (e) { return L('Auto', 'Car'); } };
const sub = h => { const r = h.ref; if (h.art === 'bus') return L('Bus', 'Bus'); if (h.art === 'van') return L('Lieferwagen', 'Delivery van'); if (r.taxi) return L('Taxi', 'Taxi');
  const p = pOf(r.pid); return p ? L('Auto von ', 'Car of ') + p.first : L('Auto', 'Car'); };
// Aussehen (passt zum Fensterchen #tippwahl)
const st = document.createElement('style'); st.id = 'akarte-css';
st.textContent = '#tippwahl.akarte{max-width:min(280px,calc(100vw - 16px))}#tippwahl .ak-k{display:flex;align-items:center;gap:8px;margin:0 2px 6px}#tippwahl .ak-k img,#tippwahl .ak-ph{width:44px;height:44px;flex:none;object-fit:contain;image-rendering:pixelated;background:#8a8f86;border:2px solid #4a2a12;border-radius:6px;display:block}' +
  '#tippwahl .ak-k b{display:block;font-size:15px;line-height:1.15;color:#4a2a12}#tippwahl .ak-k i{display:block;font-style:normal;font-size:12px;opacity:.75}#tippwahl .ak-z{font-weight:bold}#tippwahl.akarte .tw-p{margin:0 4px 5px}';
document.head.appendChild(st);
window.AUTOKARTE = { hits, karte, label, sub, bild, info };
})();
