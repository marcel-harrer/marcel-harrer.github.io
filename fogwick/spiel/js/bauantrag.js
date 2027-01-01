// Fogwick 1985 – Bauanträge mit Platz-Vorschlag, Prio A (window.BAUANTRAG). Grundkonzept Punkt 49, Spez. „Bauantraege Konzept.md“.
// Ein Bewohner möchte bauen (Laden der Stufe 0, Betrieb der Kette, Investor-Bau, Eigenheim ab 40 Einwohnern), sucht selbst einen Platz
// auf gekauftem Land mit Straßenanschluss und steckt ihn ab (Pflöcke, Band, Schild, er selbst mit Plan). Brief im Rathaus-Postfach.
// „Platz ansehen“ → Kamera fährt hin (nur auf Tipp), Bau-Geist → Leiste Ja / Verschieben / Später / Nein.
// Wer beantragt, zahlt: mind. 40 % Erspartes (höchstens 80 % des Kontos), Rest Sparkassen-Kredit (ohne Sparkasse: 70 % selbst, Rest freiwilliger
// Zuschuss der Stadt). Das Gebäude gehört ihm (b.eigen), die Stadt bekommt Steuer. Nein ohne Strafe: fragt frühestens nach 20 Tagen wieder, höchstens 2×.
// Leerstand zuerst: steht ein passender Laden leer, wird daraus ein Pacht-Antrag (kein Neubau).
// Nie unterbrechen: Brief nur ins Postfach + eine Stapel-Zeile; nichts öffnet sich von selbst. Leiste nie, solange ein anderer Bau-Modus offen ist.
// Leistung: Platzsuche in VIEW.idle-Häppchen (≤ 3 ms je Bild), Bauland-Liste gecacht, höchstens 12 Kandidaten werden genau bewertet.
// Deckel: 1 offener Antrag, frühestens 6 Tage nach dem letzten (Kapitel 1/Demo: 8), nie am Tag eines Entscheidungs-Briefs, nie bei geschlossenem Rathaus.
// Speicher: S.bauA (still angelegt, 6 Tage Schonzeit). Alte offene Gründungs-Briefe werden übernommen (gleicher Brief, neuer Platz-Vorschlag).
// Kern ohne DOM-Pflicht: Platzregeln/Geld/Auswahl sind reine Funktionen (Node-Tests: test/bauantrag_test.js).
(function (root) {
'use strict';

// ---------- Feste Werte ----------
const CFG = {
  abstand: 6, abstandK1: 8, schon: 6, geduld: 10, wieder: 20, neinMax: 2,
  eigenMin: 0.4, kontoMax: 0.8, kreditMax: 0.6, ohneBank: 0.7, zuschussMax: 0.3,
  popHaus: 40, gebietMax: 3, gebietTage: 30, ausbauAbstand: 2, autoRest: 1000,   /* 32-AUTO: so viel bleibt mindestens in der Stadtkasse */
  kandMax: 12, gueltigMax: 40, rollen: 60, chance: 0.55, ms: 3, sparMax: 30,
  ladenSteuer: 0.4,   // Gewerbesteuer = 40 % dessen, was der Laden als Stadtbetrieb brächte
  hausSteuer: 0.5,    // Grundsteuer = 50 % der Miete gleicher Stufe
};
const KETTE = ['muehle', 'molkerei', 'metzgerei', 'spedition', 'supermarkt', 'schreinerei', 'werkstatt'];
const LADEN_CAT = ['shops', 'food', 'services', 'fun', 'farm', 'industry'];
const HAUS = ['bungalow', 'huette', 'wohnwagen'];   // teuerstes zuerst

// ---------- Texte (DE / US-EN; Schilder immer englisch) ----------
const L = (de, en) => ({ de, en });
const TXT = {
  titelLaden: L('{n} möchte bauen: {b}', '{n} would like to build: {b}'),
  titelHaus: L('{n} möchte ein eigenes Zuhause bauen', '{n} would like to build a home'),
  titelPacht: L('{n} möchte den leeren Laden übernehmen', '{n} would like to take over the empty shop'),
  wer: L('{name}, ich möchte gern ein eigenes Geschäft eröffnen: {a} – mit meinem eigenen Geld.', '{name}, I would love to open a place of my own: {a} – with my own money.'),
  werHaus: L('{name}, wir möchten uns {a} bauen – und zahlen selbst.', '{name}, we would like to build {a} – and we will pay for it ourselves.'),
  werPacht: L('{name}, der Laden {b} steht leer. Ich würde ihn gern übernehmen.', '{name}, {b} is standing empty. I would love to take it over.'),
  werInv: L('{name}, ich habe das Kapital und baue es selbst: {a}.', '{name}, I have the capital and will build it myself: {a}.'),
  warum: L('Warum: ', 'Why: '),
  hier: L('Der Platz: ', 'The spot: '),
  kosten: L('Zahlt selbst: {e} G · Kredit: {k} G · Stadt: {z} G · Steuer: ca. {s} G/Tag', 'Pays: {e} G · Loan: {k} G · Town: {z} G · Tax: about {s} G/day'),
  kostenPacht: L('Pacht übernimmt {n} · Stadt: 0 G', '{n} takes over the lease · Town: 0 G'),
  // Gründe
  gTraum: L('es ist mein Lebenstraum', 'it has always been my dream'), gZiel: L('ich will auf eigenen Beinen stehen', 'I want to stand on my own two feet'),
  gInt: L('ich liebe {i}', 'I love {i}'), gFach: L('ich kenne das Handwerk', 'I know the trade'), gFehlt: L('so etwas fehlt in Fogwick noch', 'Fogwick does not have one yet'),
  gSelten: L('es gibt viel zu wenige davon', 'there are far too few of them'), gHaus: L('wir wollen etwas Eigenes', 'we want a place of our own'), gEng: L('es ist zu eng geworden', 'it has gotten too cramped'),
  gGeld: L('wir haben lange gespart', 'we have been saving for a long time'), gKapital: L('ich habe das Kapital', 'I have the capital'), gLeer: L('der Laden steht schon leer', 'the shop is already empty'),
  // Platz-Gründe
  pNah: L('nah an meinem Zuhause', 'close to home'), pKunden: L('viel Kundschaft in der Nähe', 'plenty of customers nearby'), pRuhig: L('eine schöne, ruhige Lage', 'a lovely, quiet spot'),
  pWagen: L('gleich neben den anderen Wohnwagen', 'right next to the other trailers'), pFrei: L('ein freies Stück an der Straße', 'a free lot by the road'),
  // Knöpfe
  ansehen: L('Platz ansehen', 'View the spot'), spaeter: L('Später', 'Later'), ja: L('Ja ({g} G)', 'Yes ({g} G)'), jaZ: L('Ja + {g} G Zuschuss', 'Yes + {g} G grant'),
  schieben: L('Platzieren', 'Place'), /* 31-WUNSCH2 */ nein: L('Nein', 'No'), jaPacht: L('Ja, gern', 'Yes, gladly'),
  leiste: L('Vorschlag von {n}', 'Proposed by {n}'),
  // Antworten
  neinSatz: L('Schade. Vielleicht nächstes Jahr.', 'Too bad. Maybe next year.'), neinSatz2: L('Na gut. Ich überlege mir etwas anderes.', 'All right. I will think of something else.'),
  jaSatz: L('Danke! Ich hole gleich den Spaten.', 'Thank you! I will go get my shovel.'), jaPachtSatz: L('Danke! Ich schließe morgen früh auf.', 'Thank you! I will open up first thing tomorrow.'),
  keinGeld: L('Dafür fehlen der Stadt noch {g} G.', 'The town is still {g} G short.'), weg: L('Der Platz ist nicht mehr frei – {n} sucht einen neuen.', 'The spot is no longer free – {n} is looking for a new one.'),
  // Stapel-Zeilen
  newsNeu: L('Bauantrag im Rathaus: {n} – {b}', 'Building request at the town hall: {n} – {b}'),
  newsSucht: L('{n} sucht einen Platz für {a}.', '{n} is looking for a spot for {a}.'),
  newsPackt: L('{n} hat die Pflöcke wieder eingepackt.', '{n} packed up the stakes again.'),
  newsUm: L('{n} hat den Platz neu abgesteckt.', '{n} staked out a new spot.'),
  // Gegenangebot / Sparen (Marcel 22.12.)
  angebot0: L('Ohne Zuschuss (0 G)', 'No grant (0 G)'), angebotH: L('Höchstens {g} G', 'At most {g} G'),
  angebotSatz: L('{name}, das ist das Höchste, was die Stadt anbieten kann.', '{name}, that is the most the town can offer.'),
  abgemacht: L('Abgemacht! Das reicht mir – ich fange an.', 'Deal! That is enough for me – I will get started.'),
  sparen: L('Gut, dann spare ich noch. In etwa {n} Tagen melde ich mich wieder.', 'All right, then I will keep saving. I will get back to you in about {n} days.'),
  sparenZuLang: L('Das würde zu lange dauern. Ich lege den Plan erst mal weg und frage später noch einmal.', 'That would take too long. I will put the plan aside for now and ask again later.'),
  sparTitel: L('{n} spart für: {b} (noch ca. {t} Tage)', '{n} is saving up for: {b} (about {t} days left)'),
  sparZeile: L('Angebot der Stadt: {g} G. Gespart: {s} G von {z} G.', 'Town offer: {g} G. Saved: {s} G of {z} G.'),
  sparFertig: L('{name}, ich habe genug gespart! Mit deinem Angebot von {g} G kann ich jetzt bauen.', '{name}, I have saved enough! With your offer of {g} G I can build now.'),
  sparTitelF: L('{n} hat genug gespart: {b}', '{n} has saved enough: {b}'),
  sparAuf: L('{n} hat den Sparplan freundlich aufgegeben und fragt später neu.', '{n} gave up the savings plan for now and will ask again later.'),
  zurueck: L('Antrag ablehnen', 'Decline request'),
  // MILO: Kapitel 2 „Milos Mut“ – die Video Corner bekommt ein eigenes Haus
  miloTitel: L('Milo steckt seine Video Corner ab', 'Milo stakes out his Video Corner'),
  miloL1: L('{name}, ich habe unterschrieben! Die Video Corner soll nicht im Hinterzimmer bleiben – sie bekommt ein eigenes Haus.', '{name}, I signed! The Video Corner is not staying in a back room – it is getting a building of its own.'),
  miloL2: L('Ich habe einen Platz abgesteckt. Die Bank gibt mir den Rest als Kredit, die Stadt zahlt nichts.', 'I staked out a spot. The bank is lending me the rest, the town pays nothing.'),
  miloNein: L('Schon gut. Dann bleibt es erst mal beim Regal im Hinterzimmer. Frag mich, wenn du es dir anders überlegst.', 'That is fine. The shelf in the back room will do for now. Ask me if you change your mind.'),
  miloJa: L('Wirklich? Die erste Kassette leihst du gratis!', 'Really? Your first tape rental is on the house!'),
  miloAlbum: L('Milo’s Video Corner hat eröffnet', 'Milo’s Video Corner is open'),
  // GRUENDER: „Gründer suchen“ aus der Lieferketten-Ansicht
  grSuchen: L('Gründer suchen', 'Find a founder'), grGesucht: L('Gründer gesucht …', 'Looking for a founder …'),
  grJa: L('{n} überlegt, {b} als eigene Firma zu gründen – der Antrag kommt in den nächsten Tagen ins Postfach.', '{n} is thinking about starting {b} as their own business – the request will arrive in the mailbox in the next few days.'),
  grNiemand: L('Gerade niemand – du kannst selbst bauen.', 'Nobody right now – you can build it yourself.'),
  grOffen: L('Für {b} wird schon ein Gründer gesucht.', 'A founder for {b} is already being found.'),
  grL1: L('{name}, unseren Läden fehlt ein Lieferant. Ich würde {b} gern als meine eigene Firma gründen.', '{name}, our shops are missing a supplier. I would love to start {b} as my own business.'),
  // Kurzformen „ein Café“
  art: L('{b}', '{b}'), wo: L('ein Eigenheim', 'a home'),
};
const INT = { de: { essen: 'gutes Essen', musik: 'Musik', autos: 'Autos', basteln: 'Basteln', natur: 'die Natur', tiere: 'Tiere', lesen: 'Bücher', kunst: 'Kunst', film: 'Filme', klatsch: 'einen Plausch', shopping: 'Einkaufen', sport: 'Sport', tanz: 'Tanzen', trinken: 'gesellige Abende', kegeln: 'Kegeln', ruhe: 'Ruhe' },
  en: { essen: 'good food', musik: 'music', autos: 'cars', basteln: 'tinkering', natur: 'nature', tiere: 'animals', lesen: 'books', kunst: 'art', film: 'movies', klatsch: 'a good chat', shopping: 'shopping', sport: 'sports', tanz: 'dancing', trinken: 'nights out', kegeln: 'bowling', ruhe: 'peace and quiet' } };

const lang = () => (root.LANG === 'en' ? 'en' : 'de');
const tx = o => (o ? o[lang()] || o.de : '');
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const i18n = (k, l) => { const I = root.I18N; const L2 = l || lang(); return (I && I[L2] && I[L2][k]) || (I && I.de && I.de[k]) || k; };

// =====================================================================================================================
// A) Reine Regeln (Node-testbar). E = { MW, MH, road(x,y), frei(x,y)?, blocked(x,y)? }
// =====================================================================================================================
const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
function roadN(E, x, y) { return (E.road(x + 1, y) ? 1 : 0) + (E.road(x - 1, y) ? 1 : 0) + (E.road(x, y + 1) ? 1 : 0) + (E.road(x, y - 1) ? 1 : 0); }
// Feld (X,Y) liegt in der Verlängerung eines Straßen-Stumpfs (bis 3 Felder geradeaus) oder in einer Lücke zwischen zwei Straßenstücken auf einer Linie (≤ 3)
function strassenFeld(E, X, Y) {
  for (let q = 0; q < 4; q++) { const dx = DX[q], dy = DY[q];
    for (let k = 1; k <= 3; k++) { const rx = X - dx * k, ry = Y - dy * k; if (!E.road(rx, ry)) continue;
      if (E.road(rx - dx, ry - dy) && roadN(E, rx, ry) === 1) return 'stumpf';   // Stumpf zeigt auf uns
      break; } }
  for (let q = 0; q < 4; q += 2) { const dx = DX[q], dy = DY[q];
    let a = 0, b = 0; for (let k = 1; k <= 3; k++) if (E.road(X - dx * k, Y - dy * k)) { a = k; break; } if (!a) continue;
    for (let k = 1; k <= 4 - a; k++) if (E.road(X + dx * k, Y + dy * k)) { b = k; break; } if (!b) continue;
    if (E.road(X - dx * (a + 1), Y - dy * (a + 1)) && E.road(X + dx * (b + 1), Y + dy * (b + 1))) return 'luecke'; }
  return '';
}
// Grundstück (x,y,w,h) darf der Bewohner vorschlagen? (canPlace prüft das Spiel extra: frei, gekauft, Anschluss, Türen, Besonderheiten)
function verboten(E, x, y, w, h) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y + j;
    if (E.blocked && E.blocked(X, Y)) return 'gesperrt';
    const s = strassenFeld(E, X, Y); if (s) return s; }
  return '';
}
// Bauland: freie Felder mit Straße daneben (Ausgangspunkte der Suche)
function bauland(E, y0, y1, out) { for (let y = y0; y < y1; y++) for (let x = 0; x < E.MW; x++) { if (E.road(x, y) || (E.frei && !E.frei(x, y))) continue; if (roadN(E, x, y)) out.push(x + y * E.MW); } return out; }
// Kandidaten-Lagen eines Bauland-Felds f: alle (x,y,r), bei denen f im Grundstück liegt (ohne Doppel über seen)
function lagenVon(MW, f, w, h, seen, out) { const fx = f % MW, fy = (f / MW) | 0;
  for (let r = 0; r < 4; r++) { const W = r & 1 ? h : w, H = r & 1 ? w : h; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = fx - i, y = fy - j, k = (x + y * MW) * 4 + r; if (x < 0 || y < 0 || seen.has(k)) continue; seen.add(k); out.push([x, y, r]); } }
  return out; }
// Bauland nach Abstand zum Zuhause in Eimer sortieren (O(n), in Häppchen möglich)
function eimer(MW, land, i0, i1, hx, hy, B) { for (let i = i0; i < i1 && i < land.length; i++) { const f = land[i], d = Math.abs(f % MW - hx) + Math.abs(((f / MW) | 0) - hy); (B[d] || (B[d] = [])).push(f); } return B; }
// alle Lagen, nahe am Zuhause zuerst (nur für Tests/Werkzeuge – das Spiel geht die Eimer in Häppchen durch)
function lagen(E, land, w, h, hx, hy) { const B = eimer(E.MW, land, 0, land.length, hx, hy, []), seen = new Set(), out = []; for (const b of B) if (b) for (const f of b) lagenVon(E.MW, f, w, h, seen, out); return out; }
// Geld: wer zahlt was. bank = Sparkasse steht. Ergebnis null = kein Antrag möglich
function geld(konto, kosten, bank, voll) {
  konto = Math.max(0, konto || 0); if (voll) return konto >= kosten ? { eigen: kosten, kredit: 0, zusch: 0 } : null;
  const eig = Math.floor(Math.min(konto * CFG.kontoMax, kosten) / 10) * 10;
  if (bank) { if (eig < kosten * CFG.eigenMin) return null; const kr = kosten - eig; if (kr > kosten * CFG.kreditMax) return null; return { eigen: eig, kredit: kr, zusch: 0 }; }
  if (eig < kosten * CFG.ohneBank) return null; return { eigen: eig, kredit: 0, zusch: kosten - eig };
}
// Abstand zwischen zwei Anträgen und andere Sperren. o = { day, last, schon, k1, demo, tutorial, offen, zu, entHeute, busy, ausbauD }
function sperre(o) {
  if (o.tutorial) return 'tutorial'; if (o.day < o.schon) return 'schonzeit'; if (o.offen) return 'offen'; if (o.zu) return 'zu';
  if (o.day - o.last < (o.k1 || o.demo ? CFG.abstandK1 : o.abst || CFG.abstand)) return 'abstand';   /* 32-WIRT: Abstand nach Bedarf */ if (o.entHeute) return 'entscheidung';
  if (o.ausbauD != null && o.day - o.ausbauD < CFG.ausbauAbstand) return 'ausbau';
  return '';
}

// =====================================================================================================================
// B) Spiel-Anbindung
// =====================================================================================================================
const W = root, G = () => W.G, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE;
const st = () => { const s = S(); if (!s) return null; if (!s.bauA) s.bauA = { v: 1, last: -99, schon: (s.day || 0) + CFG.schon, offen: null, log: [], nein: {}, sperre: {}, cur: 0, ausbauD: -99 }; return s.bauA; };
const pById = id => { try { return SIM().personById(id) || qPerson(id); } catch (e) { return null; } };   // ZUZUGBAU: auch angenommene Zuzügler in der Warteschlange
const qPerson = id => { const s = S(); if (!s || !s.queue) return null; for (const q of s.queue) for (const m of q.members) if (m.id === id) return m; return null; };   // ZUZUGBAU
const bById = id => { try { return SIM().bOf(id); } catch (e) { return null; } };
const BD = t => SIM().BDEF[t];
const day = () => (S() ? S().day | 0 : 0);
const nameB = (t, l) => i18n('s_b_' + t, l);
const pname = p => { try { return PE().name(p); } catch (e) { return p.first; } };
const pn = s => (W.pName ? W.pName(s) : String(s).split('{name}, ').join('').split('{name}').join(''));
const ivals = p => p.interests || [];
const bankOn = () => { try { return !!SIM().bankOn(); } catch (e) { return false; } };
const zinsR = () => { try { return SIM().BANK_R[SIM().bankRate || 'mittel'].loan; } catch (e) { return 0.1; } };
const news = (k, t, col) => { try { W.NEWS && W.NEWS.add({ k, cat: 'antrag', ic: 'brief', col: col || 'gelb', t }); } catch (e) { /* egal */ } };
const ton = k => { try { W.SND && W.SND.play(k); } catch (e) { /* egal */ } };
const toast = s => { try { W.ui && W.ui.toast ? W.ui.toast(s) : null; } catch (e) { /* egal */ } };
const kapitel = () => { const s = S(); return +(s && s.flags && s.flags.kapitel) || 1; };
const tutorial = () => { const s = S(); return !!((W.STORY && W.STORY.tutorial) || (s && s.flags && s.flags.arrival)); };
const busy = () => { try { return !!(W.ui && W.ui.open) || !!G().ghost || !!G().tool || !!(W.STORY && W.STORY.showing) || !!(W.REGIE && W.REGIE.busy) || !!G().dialogOpen || !!(SIM().relocating); } catch (e) { return true; } };
const selbst = () => !!(W.KREATIV && W.KREATIV.an && W.KREATIV.selbst);   // 50: Kreativmodus, Schalter „Leute bauen selbst“ – kein Warten, keine Kosten, keine Briefe
const anzahl = t => S().b.filter(b => b.t === t).length;
const dims = (t, r) => { const d = BD(t); return r & 1 ? [d.h, d.w] : [d.w, d.h]; };
// Spiel-Umgebung für die Regeln (Straße, frei, gesperrte Felder)
let sperrSet = null, sperrK = '';
function spielE() {
  const Sm = SIM(), s = S(), MW = Sm.MW, MH = Sm.MH;
  const k = Sm.occVer + ':' + s.b.length + ':' + s.ring + ':' + (W.VIERTEL ? 1 : 0); if (k !== sperrK) { sperrK = k; sperrSet = new Set();
    try { if (W.VIERTEL) for (const v of W.VIERTEL.list()) if (v.sign) sperrSet.add(v.sign[0] + v.sign[1] * MW); } catch (e) { /* egal */ }
    try { if (W.GEBIET && W.GEBIET.AREAS) for (const a of W.GEBIET.AREAS) if (a.sign) sperrSet.add(a.sign[0] + a.sign[1] * MW); } catch (e) { /* egal */ } }
  const B = st();
  return { MW, MH, road: (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && Sm.isRoad(x, y),
    frei: (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && Sm.unlocked(x, y) && !(Sm.occ[y * MW + x] > 0) && !Sm.terrain[y * MW + x] && !(Sm.flAt && Sm.flAt(x, y)),
    blocked: (x, y) => { if (sperrSet.has(x + y * MW)) return true; if (W.PARKEN && W.PARKEN.belegt && W.PARKEN.belegt(x, y)) return true; if (W.FUND && W.FUND.at && W.FUND.at(x, y)) return true;
      const a = gebiet(x, y); return !!(a && B.sperre[a]); } };
}
const gebiet = (x, y) => { try { const a = W.GEBIET && W.GEBIET.areaAt(x, y); return a ? a.id : null; } catch (e) { return null; } };

// ---------- Wer will was? ----------
function questT() { try { const q = W.STORY && W.STORY.current; if (!q) return []; return Object.values(q).filter(v => typeof v === 'string'); } catch (e) { return []; } }
function ladenTypen() {
  const Sm = SIM(), s = S(), qt = questT(), pop = s.people.length, out = [];
  for (const t in Sm.BDEF) { const d = Sm.BDEF[t]; if (!d.lease || (d.tierA || d.tier || 0) /* 69-LEITER: frühere Stufe-1-Läden */ > (W.WIRT ? W.WIRT.tierMax() : 0) /* 32-WIRT2: viele ohne Arbeit → auch Stufe-1-Läden */ || !LADEN_CAT.includes(d.cat) || d.decor || d.flat || d.fl || d.paint || d.cap || d.rights || d.fixed || d.hidden) continue;
    if (Sm.reqLock(t) || (d.tier || 0) > (s.stage || 0) || qt.includes(t)) continue; const n = anzahl(t); if (n && n >= Math.max(1, Math.floor(pop / (W.WIRT ? W.WIRT.ladenJe() : 40)))) continue;   /* 32-WIRT: Deckel lockern, wenn viele Arbeit suchen */ out.push(t); }
  return out;
}
function arch(p) { try { return PE().ARCH[p.arch] || {}; } catch (e) { return {}; } }
function idee(p, typen, bank) {   // passendster Laden für p (mit Gründen) oder null
  let best = null, bs = 0; const jobs = arch(p).jobs || [];
  for (const t of typen) { const d = BD(t), g = geld(p.geld, d.cost, bank, false); if (!g) continue; const it = (d.tags || []).filter(x => ivals(p).includes(x)), fach = jobs.includes(t) || (p.job && bById(p.job) && bById(p.job).t === t);
    if (KETTE.includes(t) && !fach && !it.length) continue;
    const sc = it.length * 2 + (fach ? 3 : 0) + (anzahl(t) ? 0 : 1.2) + Math.random() * 1.5 + (W.WIRT ? W.WIRT.jobBonus(d) : 0) /* 32-WIRT2: viele Stellen zuerst */; if (sc > bs) { bs = sc; best = { t, art: 'laden', g, it, fach }; } }
  return best;
}
function haushalt(p) { const h = bById(p.home); if (!h) return [p]; return S().people.filter(o => o.home === h.id && (o.unit || 0) === (p.unit || 0) && (o.hh === p.hh || o === p)); }
function hausIdee(p, bank) {
  const s = S(), h = bById(p.home); if (!h) return null; const dh = SIM().DB(h); if (h.eigen || h.t === 'hof') return null; const ws = wohnLage(p);
  if (s.people.length < CFG.popHaus && !(p.ziel === 'haus' && ws.eng)) return null;   // unter 40 Einwohnern nur, wer eng wohnt und ein eigenes Haus will (Marcel 22.12.)   // Mieter der Stadt (auch in Hütte/Wohnwagen: die gehören der Stadt)
  const rang = t => (HAUS.length - HAUS.indexOf(t)) % (HAUS.length + 1), r0 = HAUS.includes(h.t) ? rang(h.t) : 0;   // nie schlechter wohnen als jetzt
  const hh = haushalt(p); if (hh.some(o => o !== p && o.role === 'erwachsen' && o.age > p.age)) return null; const eng = ws.eng || hh.length >= (dh.cap || 2) / Math.max(1, dh.units || 1);
  if (p.ziel !== 'haus' && !eng && !(W.ZL && W.ZL.hausAlter(p))) return null;   /* 32-ZIEL: Haus fürs Alter ab 50 */ if (W.ZL && W.ZL.kaufStatt(p)) return null;   /* 32-ZIEL: erst kaufen, dann bauen */
  for (const t of HAUS) { const d = BD(t); if (!d || rang(t) < r0 || (d.tier || 0) > (s.stage || 0) || SIM().reqLock(t) || hh.length > (d.cap || 2)) continue; const g = geld(p.geld, d.cost, bank, false); if (g && W.WIRT && !W.WIRT.rueckOk(p, g.eigen)) continue; /* 32-WIRT: Eigenheim nur mit Rücklage */ if (g) return { t, art: 'haus', g, eng }; }
  return null;
}
// Wohnlage einer Person (sim.js wohnSit): eng/schlecht → Grund für einen Eigenheim-Antrag
function wohnLage(p) { let w = null; try { w = SIM().wohnSit(p); } catch (e) { w = null; } return { id: w ? w.id : '', eng: !!w && (w.id === 'eng' || (w.id === 'not' && w.why === 's_ws_wagen')) }; }
const HW = { plant: L('plant ein eigenes Haus (Bauantrag im Postfach)', 'is planning a home of their own (request in the mailbox)'), spart: L('spart für ein eigenes Haus (Bauantrag im Postfach)', 'is saving up for a home of their own (request in the mailbox)'),
  sucht: L('möchte umziehen – kein freies Haus mit Platz', 'wants to move – no free home with room'), wartet: L('möchte ein eigenes Haus bauen – fragt bald im Rathaus', 'wants to build a home – will ask at the town hall soon') };
// Personen-Karte (sim.js personInfo // BAUANTRAG): Grund, warum jemand trotz enger Wohnung (noch) nicht umzieht
function wohnHinweis(p) {
  const B = st(); if (!B) return ''; const r = B.offen; if (r && r.pid === p.id && (r.art === 'haus')) return tx(r.spart ? HW.spart : HW.plant);
  if (p.ziel !== 'haus' && !wohnLage(p).eng) return ''; if (!wohnLage(p).eng) return '';
  const hh = haushalt(p), frei = S().b.some(b => { const d = SIM().DB(b); return d.cap && !b.closed && b.id !== p.home && (d.cap || 0) / Math.max(1, d.units || 1) >= hh.length && !S().people.some(o => o.home === b.id); });
  if (frei) return ''; return tx(p.ziel === 'haus' && geld(p.geld, BD('huette') ? BD('huette').cost : 300, bankOn(), false) ? HW.wartet : HW.sucht);
}
function leerFuer(t, p) {   // Leerstand zuerst: gleicher Typ oder ein leerer Laden, der zu den Interessen passt
  const L2 = S().b.filter(b => SIM().DB(b).lease && b.betrieb === 'leer' && !b.closed && !b.ohneWeg); if (!L2.length) return null;
  return L2.find(b => b.t === t) || L2.find(b => (BD(b.t).tags || []).some(x => ivals(p).includes(x))) || null;
}
// 51: Kreativmodus „Leute bauen selbst“ – Stadt im Gleichgewicht: Wohnungen, sobald sie knapp sind oder Stellen leer bleiben, sonst Läden. Mit der Größe des Ortes immer mehr Reihenhäuser, Siedlungen und Wohnblöcke
const MIET = { reihenhaus: 1, siedlung: 1, apartments: 1, studentenheim: 1, seniorenheim: 1 }, SELBST_MAX = 1000;
function stadtLage() { const s = S(), Sm = SIM(); let frei = 0, offen = 0, ohne = 0; for (const f of Sm.freieWohnungen() || []) if (f.b.t !== 'wohnwagen' && !Sm.DB(f.b).zg) frei++;
  for (const b of s.b) { const d = Sm.DB(b); if (d.jobs && !b.closed && !b.ohneWeg) offen += Math.max(0, d.jobs - (b.staff || 0)); } for (const p of s.people) if (p.role === 'erwachsen' && !p.job && !p.main) ohne++; return { pop: s.people.length, frei, offen, ohne }; }
function stadtHaus(l) { const pop = l.pop, g = [['bungalow', pop < 60 ? 3 : 1.5], ['huette', pop < 40 ? 1.5 : 0], ['reihenhaus', 4], ['siedlung', pop < 60 ? 0 : 3], ['apartments', pop < 80 ? 0 : 2 + Math.min(4, pop / 100)], ['villa', pop < 200 ? 0 : 0.8], ['studentenheim', pop < 150 ? 0 : 0.4], ['seniorenheim', pop < 150 ? 0 : 0.4]];
  let sum = 0; const n = Math.max(1, S().b.filter(b => SIM().DB(b).cap).length); for (const e of g) { if (!BD(e[0]) || SIM().reqLock(e[0])) e[1] = 0; e[1] /= 0.3 + 3 * anzahl(e[0]) / n; sum += e[1]; } let r = Math.random() * sum; for (const e of g) if ((r -= e[1]) < 0 && e[1]) return e[0]; return 'reihenhaus'; }
// Arbeit: erst fehlende öffentliche Häuser und große Häuser (je Einwohnerzahl), sonst ein Laden; Hof und Industrie höchstens jeder sechste Betrieb
const EINMAL = { friedhof: 1, chapel: 1, sternwarte: 1, jahrmarkt: 1, wildpark: 1, tvsender: 1 }, AMT = { spielplatz: 70, chapel: 100, friedhof: 120, square: 180, sternwarte: 500, jahrmarkt: 500, wildpark: 600, arzt: 60, sparkasse: 80, kindergarten: 90, schule: 110, polizei: 150, feuerwehr: 150, postoffice: 120, library: 200, hauptschule: 350, kino: 160, motel: 250, lido: 300, theater: 400, kaufhaus: 260, hotel: 350, tvsender: 550, grossmarkt: 450 };
const eigner = t => { const d = BD(t); return !!d && !MIET[t] && !!(d.lease || d.cap); };   // gehört einer Person (sonst Mietshaus oder Haus der Stadt)
function stadtArbeit(l, wahl, erw) { const Sm = SIM(), fehlt = Object.keys(AMT).filter(t => BD(t) && !Sm.reqLock(t) && l.pop >= AMT[t] && anzahl(t) < (EINMAL[t] ? 1 : Math.floor(l.pop / Math.max(AMT[t], 200)) + (AMT[t] < 200 ? 1 : 0)) && !(plNie['s' + t] > day()));
  if (fehlt.length && Math.random() < 0.6) { const t = wahl(fehlt); return { p: wahl(erw), t, art: 'haus', g: { eigen: 0, kredit: 0, zusch: 0 }, mitte: 1 }; }
  let ind = 0, ges = 0; for (const b of S().b) { const d = BD(b.t); if (d.lease) { ges++; if (d.cat === 'industry' || d.cat === 'farm') ind++; } }
  const L2 = []; for (const t in Sm.BDEF) { const d = Sm.BDEF[t]; if (!d.lease || !LADEN_CAT.includes(d.cat) || d.decor || d.flat || d.fl || d.paint || d.cap || d.rights || d.fixed || d.hidden || Sm.reqLock(t)) continue; const iF = d.cat === 'industry' || d.cat === 'farm'; if (iF && ind >= ges / 6) continue; const n = anzahl(t); if (n < 1 + Math.floor(l.pop / 70)) L2.push([t, (d.jobs || 1) / (0.4 + n)]); }
  if (!L2.length) return null; let r = Math.random() * L2.reduce((a, x) => a + x[1], 0), t = L2[0][0]; for (const x of L2) if ((r -= x[1]) < 0) { t = x[0]; break; }
  const f = erw.filter(p => !p.pacht), pas = f.filter(p => (BD(t).tags || []).some(x => ivals(p).includes(x)) || (arch(p).jobs || []).includes(t)); if (!f.length) return null; const p = wahl(pas.length ? pas : f); return { p, t, art: 'laden', g: { eigen: 0, kredit: 0, zusch: 0 }, it: (BD(t).tags || []).filter(x => ivals(p).includes(x)), fach: (arch(p).jobs || []).includes(t), mitte: Math.random() < 0.6 ? 1 : 0 }; }
// Hauptplatz (einer), Stadion, Eisfläche und Parks: freies Rechteck an einer Straße, möglichst nah am Rathaus; wachsen mit dem Ort
function flaecheBau(typ, w, h, lv, ab) { const Sm = SIM(), F = W.FLAECHE, s = S(), cx = s.b[0].x, cy = s.b[0].y; let hit = null, bd = 1e9;
  for (let y = 2; y < Sm.MH - h - 2; y++) for (let x = 2; x < Sm.MW - w - 2; x++) { const dd = Math.abs(x + w / 2 - cx) + Math.abs(y + h / 2 - cy); if (dd >= bd || dd < (ab || 0)) continue; let ok = true, str = 0; for (let j = 0; j < h && ok; j++) for (let i = 0; i < w; i++) if (!Sm.flFrei(x + i, y + j)) { ok = false; break; } if (!ok) continue;
    for (let i = 0; i < w; i++) str += (Sm.isRoad(x + i, y - 1) ? 1 : 0) + (Sm.isRoad(x + i, y + h) ? 1 : 0); for (let j = 0; j < h; j++) str += (Sm.isRoad(x - 1, y + j) ? 1 : 0) + (Sm.isRoad(x + w, y + j) ? 1 : 0); if (str < 2) continue; hit = [x, y]; bd = dd; }
  if (!hit) return false; const r = Sm.flMalen(typ, hit[0], hit[1], hit[0] + Math.min(3, w) - 1, hit[1] + Math.min(3, h) - 1), id = r && r.ids && r.ids[0]; if (!id) return false; for (let i = 1; i < lv; i++) Sm.flAusbau(id); Sm.flMalen(typ, hit[0], hit[1], hit[0] + w - 1, hit[1] + h - 1); return true; }
let exT = -1, ortT = -1, busT = -1;
function stadtExtra(l) { const F = W.FLAECHE, d = day(); if (!F || exT === d) return false; exT = d; const li = t => F.liste(t) || [], stufe = Math.min(4, 1 + (l.pop >= 120 ? 1 : 0) + (l.pop >= 300 ? 1 : 0) + (l.pop >= 600 ? 1 : 0));
  if (l.pop >= 30 && !li('markt').length && flaecheBau('markt', 4, 4, Math.max(2, stufe), 0)) return true;
  if (l.pop >= 250 && !li('sport').length && flaecheBau('sport', 8, 6, 4, 10)) return true;
  if (l.pop >= 400 && !li('eis').length && flaecheBau('eis', 5, 4, 2, 8)) return true;
  if (li('park').length < Math.min(8, 1 + Math.floor(l.pop / 140)) && l.pop >= 40 && flaecheBau('park', 3 + Math.floor(Math.random() * 3), 3 + Math.floor(Math.random() * 2), stufe, Math.random() * 14)) return true;
  for (const t of ['markt', 'park']) for (const id of li(t)) if (F.get(id).lv < stufe && Math.random() < 0.3) { SIM().flAusbau(id); return true; }
  return false; }
// 55: Besitzer bauen dazu, was ihren Betrieben fehlt (Nachbar, Lieferant, Abnehmer); höchstens 2 je Tag und nur, solange es genug Arbeiter gibt
let kzT = -1, kzN = 0;
function konzernIdee(l) { if (kzT !== day()) { kzT = day(); kzN = 0; } if (kzN >= 2 || l.offen > l.ohne + l.pop * 0.05 || Math.random() < 0.4) return null; const w = SIM().konzernWunsch(t => { const d = BD(t); return !!d.lease && LADEN_CAT.includes(d.cat) && !d.hidden && !d.rights && !(plNie['s' + t] > day()); }); if (!w || !bById(w.p.home)) return null; kzN++; return { p: w.p, t: w.t, art: 'laden', g: { eigen: 0, kredit: 0, zusch: 0 }, it: [], fach: true, ort: [w.b.x, w.b.y] }; }
function stadtIdee() { const s = S(), l = stadtLage(), erw = s.people.filter(p => p.role === 'erwachsen' && !p.main && bById(p.home)); if (!erw.length) return null; try { if (stadtExtra(l)) return null; } catch (e) { console.warn('51 flaeche', e); } const wahl = a => a[Math.floor(Math.random() * a.length)];
  if (l.pop >= 40 && busT !== day() && anzahl('stadtbus') < Math.min(12, 1 + Math.floor(l.pop / 70))) { busT = day(); const H = s.b.filter(b => b.t === 'stadtbus' || b.t === 'bushalt'); let w = null, wd = 7;   // Haltestelle dorthin, wo es zur nächsten am weitesten ist
    for (const b of s.b) { if (!SIM().DB(b).cap) continue; let m = 99; for (const h of H) m = Math.min(m, Math.abs(h.x - b.x) + Math.abs(h.y - b.y)); if (m > wd) { wd = m; w = b; } } if (w) return { p: wahl(erw), t: 'stadtbus', art: 'haus', g: { eigen: 0, kredit: 0, zusch: 0 }, ort: [w.x, w.y] }; }
  { const kz = konzernIdee(l); if (kz) return kz; }
  const arm = l.ohne - l.offen, wohnen = l.frei < Math.max(3, l.pop * 0.05) && (l.pop < 40 || arm < l.pop * 0.08);
  if (!wohnen && arm > 0) return stadtArbeit(l, wahl, erw);
  if (!wohnen || l.pop >= SELBST_MAX) return null; const t = stadtHaus(l); let ort = null; if (l.pop >= 12 && Math.random() < (MIET[t] ? 0.12 : 0.5) && ortT !== day()) { ortT = day(); ort = SIM().selbstOrt(); }   // eigener Platz abseits: Straße wird dorthin gebaut, höchstens eine am Tag
  if (MIET[t]) return { p: wahl(erw), t, art: 'haus', g: { eigen: 0, kredit: 0, zusch: 0 }, mitte: 1, ort };
  const kl = erw.filter(p => !bById(p.home).eigen && haushalt(p).length <= (BD(t).cap || 2)); return { p: wahl(kl.length ? kl : erw), t, art: 'haus', g: { eigen: 0, kredit: 0, zusch: 0 }, mitte: kl.length ? 0 : 1, ort }; }
function kandidat() {   if (selbst()) return stadtIdee(); /* 51 */   // eine Person + Idee (rollierend höchstens 60 Personen je Tag)
  const s = S(), B = st(), bank = bankOn(), d = day();
  for (const p of s.people) if (p.invest && !p.pacht && bById(p.home) && BD(p.invest) && !anzahl(p.invest)) return { p, t: p.invest, art: 'invest', g: { eigen: BD(p.invest).cost, kredit: 0, zusch: 0 } };
  const typen = ladenTypen(), L2 = s.people, n = L2.length; if (!n) return null;
  if (Math.random() < 0.2 && SIM().konzernWunsch && (+s.flags.kapitel || 1) >= 2) { const w = SIM().konzernWunsch(t => typen.includes(t)); if (w && bById(w.p.home) && !(B.nein[w.p.id] && d < B.nein[w.p.id].nach)) { const g = geld(w.p.geld, BD(w.t).cost, bank, false); if (g) return { p: w.p, t: w.t, art: 'laden', g, it: [], fach: true }; } }   /* 55: Besitzer fragt per Brief nach einem weiteren Betrieb */ let best = null, bs = -1;
  for (let k = 0; k < Math.min(CFG.rollen, n); k++) { const p = L2[(B.cur + k) % n];
    if (p.role !== 'erwachsen' || p.main || p.pacht || p.age < 22 || p.invest || !bById(p.home)) continue; const nz = B.nein[p.id]; if (nz && d < nz.nach) continue;
    const sc0 = (p.ziel === 'laden' ? 3 : 0) + (W.ZL && W.ZL.bauWill && W.ZL.bauWill(p) ? 3 : 0) /* 32-LEBFIX */ + (p.ziel === 'haus' ? 2 : 0) + (p.stats ? p.stats.fleiss * 0.2 : 0) + Math.random();
    let id = null; const wl = p.ziel === 'laden' || (arch(p).jobs || []).some(j => typen.includes(j)) || !!(W.WIRT && W.WIRT.willLaden(p)) || !!(W.ZL && W.ZL.bauWill && W.ZL.bauWill(p));   /* 32-WIRT · 32-LEBFIX: lange Pacht-Warter */
    if (p.ziel === 'haus') { id = hausIdee(p, bank); if (id && id.eng) id.sc = 4; }   // Ziel „eigenes Haus“ zuerst – wer eng wohnt, ganz vorne
    if (!id && wl && !(W.LB && W.LB.pflichtBleibt && W.LB.pflichtBleibt(p)) /* LW3-8: einzige Pflicht-Kraft fragt nicht nach Laden/Pacht */) { id = idee(p, typen, bank); if (id) { const lb = leerFuer(id.t, p); if (lb) id = { t: lb.t, art: 'pacht', bid: lb.id, g: { eigen: 0, kredit: 0, zusch: 0 }, it: id.it }; } }
    if (!id) id = hausIdee(p, bank); if (!id) continue;
    if (nz && nz.t === id.t && nz.n >= CFG.neinMax) continue;
    const wb = W.WIRT ? W.WIRT.ladenBonus(id.art, id.eng) : 0;   /* 32-WIRT: Läden zuerst, wenn viele Arbeit suchen */
    if (sc0 + (id.sc || 0) + wb > bs) { bs = sc0 + (id.sc || 0) + wb; best = Object.assign({ p }, id); } }
  B.cur = (B.cur + CFG.rollen) % Math.max(1, n); return best;
}
// ---------- ZUZUGBAU: angenommene Zuzügler, die auf Wohnraum warten, bauen selbst (mindestens Mittelstand, ≥ 40 % Eigenanteil, Rest Stadtbank) ----------
const ZZ = { plant: L('möchte selbst bauen (Antrag im Postfach)', 'would like to build their own home (request in the mailbox)'),
  spart: L('spart noch für das eigene Haus (Antrag im Postfach)', 'is still saving up for their own home (request in the mailbox)'),
  bald: L('möchte selbst bauen – fragt bald im Rathaus', 'would like to build their own home – will ask at the town hall soon'),
  gNeu: L('wir sind neu hier und warten noch auf eine Wohnung', 'we are new in town and still waiting for a home') };
function zzKopf(q) { let k = null; for (const m of q.members) if (m.role !== 'schueler' && (m.age || 0) >= 18 && (!k || (m.geld || 0) > (k.geld || 0))) k = m; return k; }   // Erwachsener mit dem meisten Geld
function zzRang(p) { const Wo = W.WOHL; if (!Wo || !Wo.wealthOf || !Wo.rang) return (p.geld || 0) >= 2000 ? 2 : 0; try { return Wo.rang(Wo.wealthOf(p)); } catch (e) { return 0; } }
function zzHaus(q, p, bank) {   // Hausart nach Geld und Haushaltsgröße: Villa (nur wohlhabend + freigeschaltet), Bungalow, Reihenhaus (große Familien zuerst), Hütte
  const s = S(), n = q.members.length, Sm = SIM(), L2 = n >= 5 ? ['reihenhaus', 'villa', 'bungalow', 'huette'] : ['villa', 'bungalow', 'reihenhaus', 'huette'];
  for (const t of L2) { const d = BD(t); if (!d || (d.tier || 0) > (s.stage || 0) || Sm.reqLock(t) || n > (d.cap || 2)) continue; if (t === 'villa' && zzRang(p) < 3) continue;
    const g = geld(p.geld, d.cost, bank, false); if (g) return { t, g }; }
  return null;
}
function zzOk(q) {   // { p, t, g } oder null
  if (!q || !q.ok || q.hh || q.members.some(m => m.main || m.invest)) return null; if (W.DEMO && W.DEMO.on && W.DEMO.room && !W.DEMO.room(q.members.length)) return null;
  const p = zzKopf(q); if (!p || zzRang(p) < 2) return null; const B = st(), nz = B.nein[p.id]; if (nz && day() < nz.nach) return null;
  const h = zzHaus(q, p, bankOn()); if (!h) return null; if (nz && nz.t === h.t && nz.n >= CFG.neinMax) return null; return { p, t: h.t, g: h.g };
}
function zzTag() { const s = S(), B = st(), d = day(); B.zw = B.zw || {}; for (const k in B.zw) if (!s.queue.some(q => q.id === +k && q.ok)) delete B.zw[k]; for (const q of s.queue) if (q.ok && B.zw[q.id] == null && zzOk(q)) B.zw[q.id] = d; }   // erster Wartetag mit genug Geld (still, auch für alte Stände)
function zuzugKandidat() { const s = S(), B = st(), d = day(); if (!B.zw) return null;
  for (const q of s.queue) { if (B.zw[q.id] == null || d - B.zw[q.id] < 1 + (q.id % 2)) continue; const c = zzOk(q); if (c) return Object.assign({ art: 'haus', zz: q.id, eng: false }, c); }   // nach 1–2 Wartetagen
  return null; }
function zzWartet() { const B = st(), d = day(); if (!B.zw) return false; for (const q of S().queue) if (B.zw[q.id] != null && d - B.zw[q.id] < 1 + (q.id % 2) && zzOk(q)) return true; return false; }   // ZUZUGBAU
const kapBrief = () => (S().post || []).some(x => x.kind === 'story' && !x.read && !x.done);   // Kapitel-Briefe gehen vor
function zuzugListe() {   // Ankunfts-Panel (fallback-ui.js // ZUZUGBAU)
  const s = S(), B = st(); if (!s || !B || !s.queue) return []; const r = B.offen, o = [];
  for (const q of s.queue) { if (!q.ok) continue; const mine = r && r.zz === q.id && pById(r.pid); const k = mine ? (r.spart ? 'spart' : 'plant') : (B.zw && B.zw[q.id] != null && zzOk(q) ? 'bald' : ''); if (!k) continue;
    const a = q.members[0]; o.push({ qid: q.id, n: q.members.length, name: q.members.length > 1 ? fill(i18n('s_fam'), { n: a.last }) : pname(a), text: tx(ZZ[k]), k, post: mine ? r.id : 0 }); }
  return o.sort((x, y) => (y.post ? 1 : 0) - (x.post ? 1 : 0));
}

// ---------- 28-BAUPLATZ: wer bald selbst bauen will (Zuzug „fragt bald im Rathaus“, Gründer in 1–3 Tagen), steckt SOFORT ein Wunsch-Grundstück ab ----------
// Holzschild mit Namen + Haus auf der Karte; Antippen = derselbe Antrag (Leiste Ja/Verschieben/Später/Nein/Drehen). Höchstens 5 Schilder, keine Überlappung.
// Suche nur bei Ankunft/Bau-Ereignis (Signatur aus Tag, Warteschlange, Bau-Stand); überbaut → still neu suchen. Gespeichert in S.bauA.pl (alte Stände: leer = einfach neu).
const PLAN_MAX = 5, PLW = new Map(); let plSig = '', plLand = '', plMehr = false; const plNie = {};   // plNie: Schlüssel → Bau-Stand, bei dem nichts frei war (erst nach dem nächsten Bau-Ereignis/Tag wieder suchen)
const PLTXT = { offen: L('Erst den offenen Bauantrag von {n} entscheiden.', 'First decide on the open building request from {n}.') };
const pkOf = c => c ? (c.zz ? 'z' + c.zz : c.art === 'gruender' ? 'g' + c.t : '') : '';
function planWuensche() { const s = S(), B = st(), d = day(), o = [], ok = B.offen ? pkOf(B.offen) : ''; B.zw = B.zw || {};
  for (const q of s.queue || []) { if (!q.ok) continue; const c = zzOk(q); if (!c) continue; if (B.zw[q.id] == null) B.zw[q.id] = d;   // sofort ab Ankunft (statt erst am nächsten Tag)
    const k = 'z' + q.id; if (k !== ok) o.push({ k, c: Object.assign({ art: 'haus', zz: q.id, eng: false }, c), wer: c.p.last || q.members[0].last || pname(c.p) }); }
  for (const tp in B.gr || {}) { const g = B.gr[tp], p = g && g.pid && pById(g.pid); if (!p || !BD(tp)) continue; const k = 'g' + tp; if (k !== ok) o.push({ k, c: { p, t: tp, art: 'gruender', it: g.it || [], fach: !!g.fach }, wer: p.last || pname(p) }); }
  return o; }
function planUeber(x, y, w, h, ich) { const B = st(), L2 = []; if (B.pl) for (const k in B.pl) if (k !== ich) L2.push(B.pl[k]); if (B.offen && B.offen.art !== 'pacht' && pkOf(B.offen) !== ich) L2.push(B.offen);
  for (const o of L2) { const [ow, oh] = dims(o.t, o.r); if (x < o.x + ow + 4 && x + w + 4 > o.x && y < o.y + oh + 3 && y + h + 3 > o.y) return true; } return false; }   // Abstand für Band + Schild rechts daneben
function planNimm(k) { const B = st(), pl = B.pl && B.pl[k]; if (!pl) return null; delete B.pl[k]; plSig = ''; return gueltig(pl) ? pl : null; }
function planTakt() {
  const B = st(), s = S(); B.pl = B.pl || {}; const lk = landKey(), sig = day() + '|' + (s.queue || []).map(q => q.id + (q.ok ? 'o' : '')).join(',') + '|' + lk + '|' + Object.keys(B.gr || {}).filter(k => B.gr[k].pid).join(',') + '|' + (B.offen ? B.offen.id : 0) + '|' + Object.keys(B.nein).length;
  if (sig === plSig && !plMehr) return; if (job || wartet) { plMehr = true; return; } plSig = sig; plMehr = false;
  const want = planWuensche(); for (const k in B.pl) if (!want.some(w => w.k === k)) delete B.pl[k];
  if (lk !== plLand) { plLand = lk; for (const k in B.pl) if (!gueltig(B.pl[k]) || planUeber(B.pl[k].x, B.pl[k].y, ...dims(B.pl[k].t, B.pl[k].r), k)) delete B.pl[k]; }   // überbaut → neu suchen
  const nk = lk + '|' + day(); for (const w of want) { if (B.pl[w.k] || plNie[w.k] === nk) continue; if (Object.keys(B.pl).length >= PLAN_MAX) break; const c = Object.assign({}, w.c, { _pk: w.k }); plMehr = true;
    if (!suche(c, best => { plSig = ''; if (best && planWuensche().some(x => x.k === w.k)) st().pl[w.k] = { t: c.t, art: c.art, x: best.x, y: best.y, r: best.r, dist: best.dist, kund: best.kund, lage: best.lage, w2: best.w2 }; else if (!best) plNie[w.k] = nk; })) plMehr = true; return; }
}
function planOeffne(k) { const B = st(); if (B.offen) { const p = pById(B.offen.pid); toast(fill(tx(PLTXT.offen), { n: p ? pname(p) : '' })); return true; } if (job || wartet || G().ghost || G().tool) return false;
  const w = planWuensche().find(x => x.k === k); if (!w) { delete B.pl[k]; return false; } const best = planNimm(k); if (!best) return false;
  if (w.c.art === 'gruender' && B.gr && B.gr[w.c.t]) B.gr[w.c.t].pid = 0;   // wie gruenderTakt: Antrag jetzt gestellt
  poste(w.c, best, true); /* 32-AUTO: selbst angetippt → normaler Brief */ const rec = st().offen; if (rec) { try { G().post.read(rec.id); } catch (e) { /* egal */ } zeige(rec); } return true; }
const planName = s => { s = String(s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z'&\-. ]/g, '').trim(); while (twd(s) > 44) s = s.slice(0, -1); return s; };
function planListe() { const B = st(), o = []; if (!B || !B.pl) return o; let wer = null;
  for (const k in B.pl) { const p = B.pl[k]; let w = PLW.get(k); if (!w || w._src !== p) { if (!wer) { wer = {}; for (const x of planWuensche()) wer[x.k] = x.wer; } if (!wer[k]) continue; w = { plan: 1, k, _src: p, id: 9000 + o.length, t: p.t, x: p.x, y: p.y, r: p.r, art: p.art, l1: planName(wer[k]), l2: schildName(p.t) }; PLW.set(k, w); } o.push(w); }
  return o; }
function steckListe() { const B = st(), o = []; if (!B) return o; const rec = B.offen; if (rec && rec.art !== 'pacht' && !rec.sucht && !rec.weg && !rec.spart && !(modus && modus.schieben)) o.push(rec); return o.concat(planListe()); }
const spOf = (rec, dk) => rec.plan ? schildT(rec.l1, rec.l2, 'pl', dk) : schild(rec.t, dk);

// ---------- Platzsuche (VIEW.idle-Häppchen) ----------
let landC = null;   // { k, list }
let job = null;     // laufende Suche
let sofort = 0, eigenTakt = 0;   /* LW3-0: Test-Takt – ruft ein Prüf-Bot BAUANTRAG.takt(), läuft die Platzsuche sofort statt in Bild-Häppchen und der 400-ms-Takt pausiert (im Spiel nie gesetzt) */
function landKey() { const Sm = SIM(), s = S(); return Sm.occVer + ':' + s.b.length + ':' + s.ring + ':' + (Sm.terVer || 0) + ':' + (W.GEBIET ? W.GEBIET.count() : 0); }
function suche(c, fertig) {
  if (job) return false; const s = S(), h = c.ort ? { x: c.ort[0], y: c.ort[1] } : !c.mitte /* 51: Mietshäuser wachsen vom Rathaus aus */ && bById(c.p.home) || { x: s.b[0].x, y: s.b[0].y };
  job = { c, fertig, phase: -1, start: landC && landC.k === landKey() ? 1 : 0, y: 0, list: [], i: 0, B: [], bi: 0, bj: 0, seen: new Set(), q: [], qi: 0, n: 0, ok: [], grob: null, gi: 0, hx: h.x, hy: h.y, t0: performance.now(), schritte: 0 };
  const lauf = ms => { if (!job) return false; job.schritte++; const t0 = performance.now(), j = job, ph0 = job.phase; try { return schritt(ms, t0); } catch (e) { console.warn('BAUANTRAG suche', e); job = null; return false; } finally { const dt = performance.now() - t0; j.maxMs = Math.max(j.maxMs || 0, dt); j.pm = j.pm || {}; j.pm[ph0] = Math.max(j.pm[ph0] || 0, Math.round(dt * 10) / 10); if (letzte && letzte.j === j) { letzte.maxMs = Math.round(j.maxMs * 10) / 10; letzte.pm = j.pm; } } };
  if (!sofort && W.VIEW && W.VIEW.idle) { /* LW3-0: sofort */ if (!W.VIEW.idle(lauf, 'bauA')) { job = null; return false; } } else { while (lauf(50)) { /* Node/ohne Bild */ } }
  return true;
}
function schritt(ms, t0) {
  const E = spielE(), lim = Math.min(CFG.ms, ms), Sm = SIM();
  if (job.phase === -1) { job.phase = job.start; return true; }   // erstes Häppchen: nur die Sperr-Felder (Viertel-Schilder, Ortstafeln) – spielE() oben
  if (job.phase === 0) { while (job.y < E.MH && performance.now() - t0 < lim) { bauland(E, job.y, job.y + 1, job.list); job.y += 1; } if (job.y < E.MH) return true; landC = { k: landKey(), list: job.list }; job.phase = 1; return true; }
  const t = job.c.t, d = BD(t);
  if (job.phase === 1) { const n = landC.list.length; while (job.i < n && performance.now() - t0 < lim) { eimer(E.MW, landC.list, job.i, job.i + 150, job.hx, job.hy, job.B); job.i += 150; } if (job.i < n) return true; job.phase = 1.5; return true; }
  if (job.phase === 1.5) { try { SIM().doorOf({ id: -1, t, x: 0, y: 0, q: 0, lv: 1 }); } catch (e) { /* egal */ } job.phase = 2; return true; }   // Eingang des Typs einmal vorab (baut beim ersten Mal das Modell – eigenes Häppchen)
  if (job.phase === 2) { const r0 = Sm.rot;   // Eimer von nah nach fern; je Bauland-Feld alle Lagen prüfen (canPlace + Regeln), bis 40 gültige
    try { while (job.ok.length < CFG.gueltigMax && performance.now() - t0 < lim) {
      if (job.qi >= job.q.length) { job.q = []; job.qi = 0; while (job.bi < job.B.length && !(job.B[job.bi] && job.bj < job.B[job.bi].length)) { job.bi++; job.bj = 0; } if (job.bi >= job.B.length) break; lagenVon(E.MW, job.B[job.bi][job.bj++], d.w, d.h, job.seen, job.q); continue; }
      const [x, y, r] = job.q[job.qi++], [w, h] = dims(t, r); job.n++; let frei = true; for (let j = 0; j < h && frei; j++) for (let i = 0; i < w; i++) if (!E.frei(x + i, y + j)) { frei = false; break; }   // billige Prüfungen zuerst
      if (!frei || verboten(E, x, y, w, h) || !gebietFrei(x, y) || planUeber(x, y, w, h, job.c._pk || pkOf(job.c))) continue;   /* 28-BAUPLATZ */ Sm.setRot(r); if (!Sm.canPlace(t, x, y)) continue; job.ok.push([x, y, r]); } }
    finally { Sm.setRot(r0); }
    if (job.ok.length < CFG.gueltigMax && (job.qi < job.q.length || job.bi < job.B.length)) return true; job.phase = 3; return true; }
  if (job.phase === 3) {   // grob bewerten (alle gültigen, billig), die besten 12 genau
    const s = S(), wagen = t === 'wohnwagen' ? s.b.filter(b => b.t === 'wohnwagen') : [];
    job.grob = job.ok.map(([x, y, r]) => { const [w, h] = dims(t, r), cx = x + w / 2, cy = y + h / 2, dist = Math.abs(cx - job.hx) + Math.abs(cy - job.hy); let sc = -dist * 0.25, w2 = 0;
      for (const o of wagen) if (Math.abs(o.x - cx) + Math.abs(o.y - cy) <= 4) w2++; sc += Math.min(3, w2) * 1.5; return { x, y, r, sc, dist, w2, kund: 0, lage: 0 }; }).sort((a, b) => b.sc - a.sc).slice(0, CFG.kandMax);
    job.homes = job.c.art !== 'haus' ? s.b.filter(b => SIM().DB(b).cap) : []; job.phase = 4; return true; }
  if (job.phase === 4) { const r0 = Sm.rot;   // je Kandidat einzeln (lageInfo kann teuer sein)
    try { while (job.gi < job.grob.length && performance.now() - t0 < lim) { const k = job.grob[job.gi++]; let kund = 0; for (const hb of job.homes) if (Math.abs(hb.x - k.x) + Math.abs(hb.y - k.y) <= 8) kund++; k.kund = kund; k.sc += Math.min(10, kund) * 0.35;
      if (job.c.art === 'haus') { Sm.setRot(k.r); let lg = null; try { lg = Sm.lageInfo(t, k.x, k.y); } catch (e) { lg = null; } k.lage = lg && typeof lg.total === 'number' ? lg.total : 0; k.sc += k.lage * 0.6; } } }
    finally { Sm.setRot(r0); }
    if (job.gi < job.grob.length) return true;
    job.grob.sort((a, b) => b.sc - a.sc); const best = job.grob[0] || null, f = job.fertig; job.dauer = performance.now() - job.t0; letzte = { n: job.n, ok: job.ok.length, schritte: job.schritte, ms: Math.round(job.dauer), maxMs: 0 }; Object.defineProperty(letzte, 'j', { value: job, enumerable: false }); job = null; f(best); return false; }
  return false;
}
let letzte = null;
function gebietFrei(x, y) { if (selbst()) return true; /* 50 */ const B = st(), a = gebiet(x, y); if (a && B.sperre[a]) return false; if (!a) return true; const d = day(); return B.log.filter(l => l.a === a && d - l.d <= CFG.gebietTage).length < CFG.gebietMax; }
function gueltig(rec) { if (!rec || rec.art === 'pacht') return true; const Sm = SIM(), r0 = Sm.rot; try { Sm.setRot(rec.r); return Sm.canPlace(rec.t, rec.x, rec.y); } finally { Sm.setRot(r0); } }

// ---------- Brief ----------
function steuerTag(t) { const d = BD(t), md = (G().MONTH_DAYS || 4), eco = 2; if (d.cap) return Math.max(1, Math.round((d.miete || 0) / md * eco * CFG.hausSteuer)); return Math.max(1, Math.round((window.ERTRAG ? ERTRAG.gew(t) /* 71-ERTRAG */ : d.gewinn || 0) * (d.exp ? 0.4 : 1) * CFG.ladenSteuer / md * eco)); }
function gruende(rec, p) {
  const l = lang(), o = []; const g = k => tx(TXT[k]);
  if (rec.art === 'invest') o.push(g('gKapital'), g('gFehlt'));
  else if (rec.art === 'haus') { o.push(g('gHaus')); if (rec.zz) o.push(tx(ZZ.gNeu)); else if (rec.eng) o.push(g('gEng')); { const zg = W.ZL ? W.ZL.grund(rec, p) : ''; if (zg) o.push(zg); }   /* 32-ZIEL: Alter, Villa */ o.push(g('gGeld')); }   // ZUZUGBAU: Grund „neu hier“
  else { if (rec.art === 'pacht') o.push(g('gLeer')); if (p.ziel === 'laden') o.push(g(p.traum ? 'gTraum' : 'gZiel')); if (rec.it && rec.it[0]) o.push(fill(g('gInt'), { i: INT[l][rec.it[0]] || rec.it[0] })); if (rec.fach) o.push(g('gFach'));
    if (rec.art !== 'pacht') o.push(g(anzahl(rec.t) ? 'gSelten' : 'gFehlt')); }
  return o.slice(0, 3);
}
function platzGrund(rec) { if (rec.art === 'pacht') return ''; if (rec.t === 'wohnwagen' && rec.w2) return tx(TXT.pWagen); if (rec.art !== 'haus' && rec.kund >= 4) return tx(TXT.pKunden); if (rec.dist <= 8 && !rec.zz) return tx(TXT.pNah);   /* ZUZUGBAU: Zuzügler haben noch kein Zuhause */ if (rec.lage > 1) return tx(TXT.pRuhig); return tx(TXT.pFrei); }
function briefTexte(rec) {
  const p = pById(rec.pid), b = nameB(rec.t), n = p ? p.first : '?', l = [];
  if (rec.art === 'milo') { const g = geldJetzt(rec); return { title: tx(TXT.miloTitel), lines: [pn(tx(TXT.miloL1)), tx(TXT.miloL2), fill(tx(TXT.kosten), { e: fmt(g.eigen), k: fmt(g.kredit), z: 0, s: steuerTag(rec.t) })] }; }   // MILO
  if (rec.art === 'gruender') l.push(pn(fill(tx(TXT.grL1), { b })));   // GRUENDER
  else if (rec.art === 'pacht') l.push(pn(fill(tx(TXT.werPacht), { b }))); else if (rec.art === 'haus') l.push(pn(fill(tx(TXT.werHaus), { a: lang() === 'en' ? 'a ' + b.toLowerCase() : 'ein Eigenheim (' + b + ')' })));
  else l.push(pn(fill(tx(rec.art === 'invest' ? TXT.werInv : TXT.wer), { a: b })));
  const gr = p ? gruende(rec, p) : []; if (gr.length) l.push(tx(TXT.warum) + gr.join(', ') + '.');
  const pg = platzGrund(rec); if (pg) l.push(tx(TXT.hier) + pg + '.');
  const g = rec.art === 'pacht' ? null : geldJetzt(rec); l.push(rec.art === 'pacht' ? fill(tx(TXT.kostenPacht), { n }) : fill(tx(TXT.kosten), { e: fmt(g.eigen), k: fmt(g.kredit), z: fmt(g.zusch), s: steuerTag(rec.t) }));
  if (rec.tipp) l.push(tx(AT.tipp));   /* 32-AUTO: einmaliges PS ab 150 Einwohnern */
  const title = fill(tx(rec.art === 'pacht' ? TXT.titelPacht : rec.art === 'haus' ? TXT.titelHaus : TXT.titelLaden), { n: p ? pname(p) : '?', b });
  return { title, lines: l };
}
const fmt = v => Math.round(v || 0).toLocaleString(lang() === 'en' ? 'en-US' : 'de-DE');
function geldJetzt(rec) { const p = pById(rec.pid), d = BD(rec.t); if (!p || !d || selbst() /* 50 */) return { eigen: 0, kredit: 0, zusch: 0, fehl: 0 }; if (rec.art === 'invest') return { eigen: d.cost, kredit: 0, zusch: 0, fehl: 0 };
  if (rec.art === 'milo') { const e = Math.floor(Math.min(Math.max(0, p.geld) * CFG.kontoMax, d.cost) / 10) * 10; return { eigen: e, kredit: d.cost - e, zusch: 0, fehl: 0 }; }   // MILO: Bankkredit aus der Kapitel-Aufgabe
  const cost = d.cost, bank = bankOn(), verf = (rec.fertigGespart ? 0 : Math.max(0, p.geld) * CFG.kontoMax) + (rec.topf || 0),   /* nach dem Sparen liegt der Eigenanteil fest im Topf */ eig = Math.floor(Math.min(verf, cost) / 10) * 10;   // Erspartes (höchstens 80 % des Kontos) + Spar-Topf
  const kr = bank && eig >= cost * CFG.eigenMin ? Math.min(cost - eig, Math.round(cost * CFG.kreditMax)) : 0; let z = cost - eig - kr;
  if (rec.angebot != null) z = Math.min(z, rec.angebot);   // Gegenangebot der Stadt: mehr gibt es nicht
  return { eigen: eig, kredit: kr, zusch: z, fehl: Math.max(0, cost - eig - kr - z) }; }
// Sparen: täglich ein Teil des Einkommens in den Topf (sparsam schneller, gönnerhaft langsamer)
function sparRate(p) { const tr = p.traits || [], k = tr.some(x => /sparsam|geizig/.test(x)) ? 0.35 : tr.some(x => /geniesser|gönner|goenner|grosszuegig|großzügig/.test(x)) ? 0.12 : 0.2;
  return Math.max(4, Math.round((3 + (p.inc || 1) * 2.2) * (W.WOHL ? 10 : 1) * k)); }
function sparTage(rec) { const g = geldJetzt(rec), p = pById(rec.pid); return p ? Math.ceil(g.fehl / sparRate(p)) : 99; }
function sparNotiz(rec) { const it = (S().post || []).find(x => x.id === rec.id), p = pById(rec.pid); if (!it || !p) return; const g = geldJetzt(rec), tot = (rec.topf || 0) + g.fehl;
  it.title = fill(tx(TXT.sparTitel), { n: pname(p), b: nameB(rec.t), t: Math.max(1, sparTage(rec)) }); it.lines = [fill(tx(TXT.sparZeile), { g: fmt(rec.angebot || 0), s: fmt(rec.topf || 0), z: fmt(tot) })]; it.read = 1; }
function angebot(rec, a) {   // Gegenangebot: „Das ist das Höchste, was ich anbieten kann“ – keine Laune-Strafe
  const p = pById(rec.pid); if (!p) return; rec.angebot = Math.max(0, Math.round(a / 10) * 10); const g = geldJetzt(rec);
  try { G().debug.stat('bauAngebot'); } catch (e) { /* egal */ }
  if (g.fehl <= 0) { say(p, [tx(TXT.abgemacht)], 'lachen'); setTimeout(() => { if (st().offen === rec) ja(rec); }, 50); return; }
  const tage = sparTage(rec);
  if (tage > CFG.sparMax) { const B = st(); B.nein[rec.pid] = { t: rec.t, n: 0, nach: day() + CFG.wieder }; schliesse(rec, false); say(p, [tx(TXT.sparenZuLang)], 'naja'); return; }
  rec.spart = { seit: day() }; rec.topf = rec.topf || 0; sparNotiz(rec); if (ansicht && ansicht.rec === rec) ende(); say(p, [fill(tx(TXT.sparen), { n: tage })], 'nett');
}
function sparTag(rec) {   // je Spieltag: zurücklegen; genug → neuer Brief; zu lange → freundlich aufgeben (Topf zurück aufs Konto)
  const p = pById(rec.pid); if (!p) { schliesse(rec, true); return; } const s0 = sparRate(p); rec.topf = (rec.topf || 0) + s0;   // zurückgelegter Teil des Tageseinkommens (statt ihn auszugeben) – geht nicht vom bisherigen Konto ab
  const g = geldJetzt(rec);
  if (g.fehl <= 0) { const zu = Math.max(0, g.eigen - (rec.topf || 0)); p.geld -= zu; rec.topf = (rec.topf || 0) + zu;   // Eigenanteil festlegen (kann nicht mehr ausgegeben werden)
    const B = st(), alt = (S().post || []).find(x => x.id === rec.id); if (alt) { alt.done = 1; alt.read = 1; } rec.spart = null; rec.lauf = 0;
    const it = G().post.add({ kind: 'antrag', bauA: 1, who: pname(p), pid: p.id, title: fill(tx(TXT.sparTitelF), { n: pname(p), b: nameB(rec.t) }), lines: [pn(fill(tx(TXT.sparFertig), { g: fmt(rec.angebot || 0) }))] }); rec.id = it.id; rec.fertigGespart = 1; void B;
    try { SIM().bubble(p, 'idee', true); } catch (e) { /* egal */ } ton('brief'); news('bauAf' + rec.id, { de: fill(TXT.sparTitelF.de, { n: pname(p), b: nameB(rec.t, 'de') }), en: fill(TXT.sparTitelF.en, { n: pname(p), b: nameB(rec.t, 'en') }) }, 'gelb');
    if (!gueltig(rec)) neuSuchen(rec); return; }
  if (day() - rec.spart.seit >= CFG.sparMax) { p.geld += rec.topf || 0; rec.topf = 0; st().nein[rec.pid] = { t: rec.t, n: 0, nach: day() + CFG.wieder }; const P2 = pname(p); schliesse(rec, false); news('bauAa' + rec.id, { de: fill(TXT.sparAuf.de, { n: P2 }), en: fill(TXT.sparAuf.en, { n: P2 }) }, 'blau'); return; }
  sparNotiz(rec);
}

function poste(c, best, vonHand) {
  const B = st(), p = c.p, s = S(); if (!pById(p.id)) return;
  const rec = { id: 0, pid: p.id, t: c.t, art: c.art, x: best ? best.x : 0, y: best ? best.y : 0, r: best ? best.r : 0, wx: best ? best.x : 0, wy: best ? best.y : 0, bid: c.bid || 0, tag: day(), lauf: 0,
    it: c.it || [], fach: !!c.fach, eng: !!c.eng, dist: best ? best.dist : 0, kund: best ? best.kund : 0, lage: best ? best.lage : 0, w2: best ? best.w2 : 0 };
  if (c.zz) rec.zz = c.zz;   // ZUZUGBAU: Antrag eines wartenden Zuzügler-Haushalts
  if (c.art === 'invest') p.invest = null;
  const still = !vonHand && autoPasst(rec);   /* 32-AUTO: wird gleich still genehmigt (kein PS, kein Ton) */
  if (!still && !autoM() && !B.autoTipp && rec.art !== 'milo' && s.people.length >= AUTO_TIPP) { B.autoTipp = 1; rec.tipp = 1; }   /* 32-AUTO */
  const bt = briefTexte(rec); let it = c.post ? (s.post || []).find(x => x.id === c.post) : null;
  if (it) { delete it.gruend; delete it.invest; delete it.share; delete it.wx; delete it.wy; Object.assign(it, { bauA: 1, title: bt.title, lines: bt.lines, read: 0, done: 0 }); }
  else it = G().post.add({ kind: 'antrag', bauA: 1, who: pname(p), pid: p.id, title: bt.title, lines: bt.lines });
  rec.id = it.id; B.offen = rec; B.last = day(); if (rec.art !== 'pacht') B.log.push({ d: day(), a: gebiet(rec.x, rec.y) }); if (B.log.length > 30) B.log.splice(0, B.log.length - 30);
  if (still && autoTry(rec, it)) return;   /* 32-AUTO: still genehmigt – nur eine Zeile im Stapel (gebaut → autoNews) */
  try { SIM().bubble(p, 'idee', true); } catch (e) { /* egal */ } ton('brief');
  news('bauA' + rec.id, { de: fill(TXT.newsNeu.de, { n: pname(p), b: nameB(rec.t, 'de') }), en: fill(TXT.newsNeu.en, { n: pname(p), b: nameB(rec.t, 'en') }) }, 'gelb');
  try { G().debug.stat('bauAntrag'); } catch (e) { /* egal */ }
}
function schliesse(rec, still) {   // Antrag fertig/eingepackt: Brief abhaken, Absteckung weg
  const B = st(), it = (S().post || []).find(x => x.id === rec.id); if (it) { it.done = 1; it.read = 1; }
  if (rec.topf > 0) { const pp = pById(rec.pid); if (pp) pp.geld += rec.topf; rec.topf = 0; }   /* Spar-Topf zurück aufs Konto */
  if (B.offen === rec) B.offen = null; if (ansicht && ansicht.rec === rec) ende(); if (modus && modus.rec === rec) modus = null;
  if (still) { const p = pById(rec.pid); news('bauAp' + rec.id, { de: fill(TXT.newsPackt.de, { n: p ? p.first : '' }), en: fill(TXT.newsPackt.en, { n: p ? p.first : '' }) }, 'blau'); }
}

// ---------- Entscheidungen ----------
function nein(rec) {
  const B = st(), p = pById(rec.pid);
  if (rec.art === 'milo') { B.miloN = (B.miloN || 0) + 1; B.miloNach = day() + CFG.wieder; schliesse(rec, false); if (p) say(p, [tx(TXT.miloNein)], 'naja'); return; }   // MILO: ohne Strafe, fragt höchstens 2× nach
  const nz = B.nein[rec.pid] || { t: rec.t, n: 0, nach: 0 }; if (nz.t !== rec.t) { nz.t = rec.t; nz.n = 0; } nz.n++; nz.nach = day() + CFG.wieder; B.nein[rec.pid] = nz;   // fragt frühestens in 20 Tagen wieder, höchstens 2× je Idee
  schliesse(rec, false); if (p) { try { SIM().bubble(p, 'naja', true); } catch (e) { /* egal */ } say(p, [tx(nz.n >= CFG.neinMax ? TXT.neinSatz2 : TXT.neinSatz)], 'naja'); }
  try { G().debug.stat('bauNein'); } catch (e) { /* egal */ }
}
let modus = null;   // { rec } – ein Bau aus dem Antrag läuft gerade (Ja oder Verschieben)
function ja(rec) {
  const p = pById(rec.pid); if (!p) { schliesse(rec, true); return false; }
  if (rec.art === 'pacht') { const b = bById(rec.bid); let ok = false; try { ok = SIM().bauaPacht(b, p); } catch (e) { ok = false; } if (!ok) { schliesse(rec, true); return false; } schliesse(rec, false); if (rec.auto) autoNews(rec, b); else say(p, [tx(TXT.jaPachtSatz)], 'lachen');   /* 32-AUTO: still */ try { G().debug.stat('bauJa'); } catch (e) { /* egal */ } return true; }
  const g = geldJetzt(rec); if (g.fehl > 0 || rec.spart) return false; if (g.zusch > 0 && S().gold < g.zusch) { toast(fill(tx(TXT.keinGeld), { g: fmt(g.zusch - S().gold) })); return false; }
  if (!gueltig(rec)) { toast(fill(tx(TXT.weg), { n: p.first })); neuSuchen(rec); return false; }
  const Sm = SIM(), r0 = Sm.rot, n0 = S().b.length; modus = { rec, g }; let ok = false;
  try { Sm.setRot(rec.r); ok = G().place(rec.t, rec.x, rec.y); } catch (e) { console.warn('BAUANTRAG ja', e); ok = false; } finally { Sm.setRot(r0); }
  if (modus && modus.rec === rec) modus = null;   // gebaut() setzt modus zurück; sonst ist nichts passiert
  return ok && S().b.length > n0;
}
function schieben(rec) {
  const g = geldJetzt(rec); if (g.zusch > 0 && S().gold < g.zusch) { toast(fill(tx(TXT.keinGeld), { g: fmt(g.zusch - S().gold) })); return false; }
  ende(true); modus = { rec, g, schieben: 1 }; const Gg = G();
  try { Gg.setGhost(rec.t); SIM().setRot(rec.r); Gg.ghostTo(rec.x, rec.y); if (W.ui && W.ui.placing) W.ui.placing(); } catch (e) { console.warn('BAUANTRAG schieben', e); modus = null; }
  return !!modus; }
// place()-Haken (sim.js // BAUANTRAG): Anteil, den der Antragsteller (+ Kredit) für diesen Bau beisteuert
function anteil(tp) { if (!modus || modus.rec.t !== tp) return 0; const g = geldJetzt(modus.rec); modus.g = g; return g.eigen + g.kredit; }
function zahle(tp) { if (!modus || modus.rec.t !== tp) return 0; const p = pById(modus.rec.pid), g = modus.g || geldJetzt(modus.rec); if (!p) return 0; const ausTopf = Math.min(g.eigen, modus.rec.topf || 0), eig = ausTopf + Math.min(g.eigen - ausTopf, Math.max(0, p.geld)); p.geld -= eig - ausTopf; modus.rec.topf = 0;   // Spar-Topf zuerst
  if (g.kredit > 0) { const zins = zinsR(), tot = Math.round(g.kredit * (1 + zins)); p.baKredit = { rest: tot, tot, zinsT: tot - g.kredit, rate: Math.max(1, Math.round(tot / 24)) }; }   // Gründer-Kredit der Sparkasse: Rate über ~24 Tage
  return eig + g.kredit; }
let spaten = [];   // Spatenstich-Momente (nicht gespeichert)
function gebaut(b) {
  if (!modus || modus.rec.t !== b.t) return false; const rec = modus.rec, p = pById(rec.pid); modus = null; if (!p) return false;
  if (!(selbst() && !eigner(b.t))) /* 51: Mietshaus gehört niemandem allein */ try { SIM().bauaFertig(b, p, rec.art === 'milo' || rec.art === 'gruender' ? 'laden' : rec.art, rec.wx, rec.wy, rec.id); } catch (e) { console.warn('BAUANTRAG fertig', e); }
  if (rec.art === 'milo') { b.milo = 1; b.schild = "Milo's Video Corner"; st().milo = 'fertig'; say(p, [tx(TXT.miloJa)], 'lachen');   // MILO: eigenes Schild, Album-Foto nach dem Bau-Moment
    setTimeout(() => { try { const d = SIM().DB(b); if (W.ALBUM && W.ALBUM.snap) W.ALBUM.snap('milo_video', (b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16, tx(TXT.miloAlbum)); } catch (e) { /* egal */ } }, 7000); }
  schliesse(rec, false); spaten.push({ bid: b.id, pid: p.id, t0: performance.now() / 1000, seed: b.id }); if (rec.auto) autoNews(rec, b);   /* 32-AUTO */
  try { G().debug.stat('bauJa'); } catch (e) { /* egal */ } return true;
}
function neuSuchen(rec) { if (rec.sucht) return; rec.sucht = 1; const p = pById(rec.pid); if (!p) return;
  suche({ p, t: rec.t, art: rec.art }, best => { rec.sucht = 0; if (!best) { rec.weg = 1; return; } rec.weg = 0; Object.assign(rec, { x: best.x, y: best.y, r: best.r, wx: best.x, wy: best.y, dist: best.dist, kund: best.kund, lage: best.lage, w2: best.w2 });
    const it = (S().post || []).find(x => x.id === rec.id); if (it) { const bt = briefTexte(rec); it.lines = bt.lines; }
    news('bauAu' + rec.id + day(), { de: fill(TXT.newsUm.de, { n: p.first }), en: fill(TXT.newsUm.en, { n: p.first }) }, 'blau'); }); }

// ---------- Dialog (Postfach) ----------
function say(p, lines, mood, choices) { try { const look = PE().lookNow(p); W.STORY.say({ who: pname(p), portraitLook: look, lines, mood: mood || 'nett', choices: choices || [{ id: 'ok', label: 'OK', run: () => { } }] }); } catch (e) { /* egal */ } }
function lies(id) {
  const B = st(), it = (S().post || []).find(x => x.id === id); if (!it || !it.bauA) return false; try { G().post.read(id); } catch (e) { /* egal */ }
  const rec = B && B.offen && B.offen.id === id ? B.offen : null, p = rec && pById(rec.pid);
  if (!rec || !p) return false;
  if (rec.spart) { sparNotiz(rec); say(p, it.lines, 'nett', [{ id: 'ok', label: 'OK', run: () => { } }, { id: 'nein', label: tx(TXT.zurueck), run: () => nein(rec) }]); return true; }
  const bt = briefTexte(rec); if (!rec.fertigGespart) it.lines = bt.lines; const ch = [];
  if (rec.art === 'pacht') ch.push({ id: 'ja', label: tx(TXT.jaPacht), run: () => ja(rec) }, { id: 'nein', label: tx(TXT.nein), run: () => nein(rec) });
  else if (!rec.weg && !rec.sucht) ch.push({ id: 'ansehen', label: tx(TXT.ansehen), run: () => setTimeout(() => zeige(rec), 60) });
  { const g = rec.art !== 'pacht' ? geldJetzt(rec) : null; if (g && g.zusch > 0 && rec.angebot == null) {   // Gegenangebot: 0 oder die Hälfte (der volle Betrag = „Ja + Zuschuss“ in der Leiste)
    const h = Math.floor(g.zusch / 2 / 10) * 10; if (h > 0) ch.push({ id: 'halb', label: fill(tx(TXT.angebotH), { g: fmt(h) }), run: () => setTimeout(() => angebot(rec, h), 60) }); ch.push({ id: 'null', label: tx(TXT.angebot0), run: () => setTimeout(() => angebot(rec, 0), 60) }); } }
  ch.push({ id: 'later', label: tx(TXT.spaeter), run: () => { } });
  const L2 = rec.fertigGespart ? (it.lines || []).concat(bt.lines.slice(-1)) : bt.lines; if (rec.angebot != null && !rec.fertigGespart) L2.unshift(pn(tx(TXT.angebotSatz)));
  say(p, L2, 'idee', ch); return true;
}
function wrapRead() { const St = W.STORY; if (!St || !St.readPost || St._bauA) return; const o = St.readPost; St._bauA = 1; St.readPost = function (id) { if (lies(id)) return; return o.apply(this, arguments); }; }

// ---------- „Platz ansehen“: Kamera-Flug (0,8 s) + Bau-Geist + Leiste ----------
let ansicht = null;   // { rec }
function zeige(rec) {
  if (!rec || st().offen !== rec || rec.spart) return; if (G().ghost || G().tool) return; ansicht = { rec }; const [w, h] = dims(rec.t, rec.r), tx2 = (rec.x + w / 2) * 16, ty2 = (rec.y + h / 2) * 16;
  try { const c0 = G().cine.get(), t0 = performance.now(), D = 800, ease = k => k * k * (3 - 2 * k); const go = () => { if (!ansicht || ansicht.rec !== rec) return; const k = Math.min(1, (performance.now() - t0) / D), e = ease(k); G().focus(c0.x + (tx2 - c0.x) * e, c0.y + (ty2 - c0.y) * e); if (k < 1) requestAnimationFrame(go); else if (rec.art !== 'pacht' && !G().ghost && !G().tool && !schieben(rec)) { ansicht = { rec }; leiste(); } }; requestAnimationFrame(go); } catch (e) { /* egal */ }
  leiste();   /* 31-WUNSCH2: nach dem Flug sofort im Platzieren-Modus (Gebäude hängt am Finger, Kosten in der Bau-Leiste, „Bauen“ = Ja); Abbrechen → zurück zum Vorschlag */
}
function ende(keepRec) { ansicht = null; leiste(); }
// 28-EIGEN: Drehen schon in der Leiste (Q/E, Knopf): Bau-Geist dreht um seine Mitte; ungültig → nächste Richtung, sonst bleibt es
function drehe(dir) { const rec = ansicht && ansicht.rec; if (!rec || rec.art === 'pacht' || G().ghost) return false; const r0 = rec.r | 0, x0 = rec.x, y0 = rec.y, [w, h] = dims(rec.t, r0);
  for (let i = 1; i <= 3; i++) { const r = (r0 + (dir < 0 ? 4 - i : i)) & 3, [w2, h2] = dims(rec.t, r), kx = Math.trunc((w - w2) / 2), ky = Math.trunc((h - h2) / 2);
    for (const [x, y] of [[x0 + kx, y0 + ky], [x0, y0]]) { rec.r = r; rec.x = x; rec.y = y; if (gueltig(rec)) { try { SIM().sfx && SIM().sfx('tick'); } catch (e) { /* egal */ } return true; } } }
  rec.r = r0; rec.x = x0; rec.y = y0; return false; }
if (typeof addEventListener !== 'undefined') addEventListener('keydown', ev => { if (ev.ctrlKey || ev.metaKey || ev.altKey || !ansicht) return; const k = (ev.key || '').toLowerCase(); if ((k === 'q' || k === 'e') && !/^(input|textarea|select)$/i.test((ev.target && ev.target.tagName) || '') && drehe(k === 'q' ? -1 : 1)) ev.preventDefault(); });   // 28-EIGEN
// ---------- Leiste (DOM, eigene Datei; ui.js zeigt sie über ui.update nicht an – sie hält sich selbst) ----------
let bar = null;
function css() { if (document.getElementById('kba-css')) return; const s = document.createElement('style'); s.id = 'kba-css';
  s.textContent = '#kbaleiste{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;width:min(520px,calc(100vw - 16px));box-sizing:border-box;padding:7px 8px 8px;background:linear-gradient(#fff6da,#f1dcab);border:3px solid #8a5228;border-radius:12px;box-shadow:0 0 0 2px #5a3414,0 6px 14px rgba(40,20,0,.45);color:#4a2a12;display:flex;flex-direction:column;gap:6px}'
    + '#kbaleiste[hidden]{display:none}#kbaleiste .kba-t{font-size:14px;line-height:1.2;min-width:0}#kbaleiste .kba-t b{display:block;font-size:17px;font-weight:400;color:#7a4a10;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '#kbaleiste .kba-r{display:grid;grid-template-columns:1.25fr 1.15fr 1fr .8fr 44px;gap:5px}#kbaleiste button{min-height:48px;height:48px;min-width:0;padding:2px 4px;font-size:15px;line-height:1.05;white-space:normal;box-sizing:border-box}'
    + '#kbaleiste .kba-dreh{font-size:24px!important;padding:0!important}'   /* 28-EIGEN */
    + 'body.kbaon #dock,body.kbaon #klern{visibility:hidden}'
    + '@media (orientation:landscape) and (max-height:520px){#kbaleiste{flex-direction:row;align-items:center;width:min(760px,calc(100vw - 16px));bottom:calc(6px + env(safe-area-inset-bottom))}#kbaleiste .kba-t{flex:1 1 0}#kbaleiste .kba-r{flex:0 0 auto;width:min(440px,60vw)}}';
  document.head.appendChild(s); }
function leiste() {
  if (typeof document === 'undefined') return; const zeig = !!ansicht && !G().ghost && !G().tool && !(W.ui && W.ui.open) && !(W.STORY && W.STORY.showing);
  if (!zeig) { if (bar) bar.hidden = true; document.body.classList.remove('kbaon'); return; }
  css(); if (!bar) { bar = document.createElement('div'); bar.id = 'kbaleiste'; bar.innerHTML = '<div class="kba-t"></div><div class="kba-r"><button class="pri" data-k="ja" type="button"></button><button data-k="schieben" type="button"></button><button data-k="spaeter" type="button"></button><button data-k="nein" type="button"></button><button data-k="dreh" class="kba-dreh" type="button">\u21bb</button></div>'   /* 28-EIGEN: Dreh-Knopf */; document.body.appendChild(bar);
    bar.addEventListener('click', e => { const k = e.target && e.target.dataset && e.target.dataset.k; if (!k) return; e.stopPropagation(); const rec = ansicht && ansicht.rec; if (!rec) return;
      if (k === 'dreh') { drehe(1); return; }   /* 28-EIGEN */ if (k === 'ja') { if (ja(rec)) ende(); } else if (k === 'schieben') schieben(rec); else if (k === 'spaeter') ende(); else if (k === 'nein') { ende(); nein(rec); } leiste(); }); }
  const rec = ansicht.rec, p = pById(rec.pid), g = geldJetzt(rec), sig = lang() + rec.id + ':' + g.zusch + ':' + g.eigen;
  if (bar.dataset.sig !== sig) { bar.dataset.sig = sig; bar.querySelector('.kba-t').innerHTML = '<b>' + esc(fill(tx(TXT.leiste), { n: p ? pname(p) : '' }) + ': ' + nameB(rec.t)) + '</b>' + esc(fill(tx(TXT.kosten), { e: fmt(g.eigen), k: fmt(g.kredit), z: fmt(g.zusch), s: steuerTag(rec.t) }));
    const B2 = bar.querySelectorAll('button'); B2[0].textContent = g.zusch > 0 ? fill(tx(TXT.jaZ), { g: fmt(g.zusch) }) : fill(tx(TXT.ja), { g: 0 }); B2[1].textContent = tx(TXT.schieben); B2[2].textContent = tx(TXT.spaeter); B2[3].textContent = tx(TXT.nein); }
  bar.hidden = false; document.body.classList.add('kbaon');
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Takt ----------
let lastDay = -1, wartet = null;
function tagesArbeit() {
  const B = st(), s = S(), d = day(), rec = B.offen;
  // Kredite: Rate aus dem Ersparten, die Stadt bekommt den Zins-Anteil (Bank-Gewinn)
  for (const p of s.people) { const k = p.baKredit; if (!k) continue; const pay = Math.min(k.rate, k.rest, Math.max(0, p.geld)); if (pay > 0) { p.geld -= pay; k.rest -= pay; const z = pay * k.zinsT / Math.max(1, k.tot); s.gold += z; buch('s_l_zins', z); } if (k.rest <= 0.5) delete p.baKredit; }
  try { zzTag(); } catch (e) { console.warn('ZUZUGBAU', e); }   // ZUZUGBAU: Wartetage zählen
  if (rec && rec.spart) { sparTag(rec); return; }
  if (rec) { if (rec.art !== 'milo') rec.lauf++; if (!pById(rec.pid) || rec.lauf >= CFG.geduld) { schliesse(rec, true); return; } if (rec.art === 'pacht') { const b = bById(rec.bid); if (!b || b.betrieb !== 'leer') schliesse(rec, true); return; } if (!gueltig(rec) || rec.weg) { rec.weg = 0; neuSuchen(rec); } return; }
  if (!B.offen && !wartet && !job && !s.gruend) { const alt = (s.post || []).find(x => x.gruend && !x.done && !x.bauA); if (alt) { const p = pById(alt.pid);   // alter Gründungs-/Investor-Brief → übernehmen (gleicher Brief, neuer Platz)
    if (p && BD(alt.gruend)) { const c = { p, t: alt.gruend, art: alt.invest ? 'invest' : 'laden', post: alt.id }; wartet = c; suche(c, best => { wartet = best ? { c, best } : null; }); return; } alt.done = 1; alt.read = 1; } }
  const why = sperreJetzt(); diagW = why; if (why) return;
  if (s.gruend) return;   // alter Gründungs-Antrag wird gerade platziert
  if (zzWartet()) return;   // ZUZUGBAU: ein wartender Bauherr hat Vorrang – an seinen 1–2 Wartetagen keine normalen Anträge
  { const zc = zuzugKandidat(); if (zc) { if (kapBrief()) return; { const pl = planNimm('z' + zc.zz); if (pl) { wartet = { c: zc, best: pl }; return; } }   /* 28-BAUPLATZ */ wartet = zc; suche(zc, best => { if (!best) { wartet = null; B.zw[zc.zz] = d; B.last = d - CFG.abstand + 2; news('bauAs' + zc.p.id + d, { de: fill(TXT.newsSucht.de, { n: pname(zc.p), a: TXT.wo.de }), en: fill(TXT.newsSucht.en, { n: pname(zc.p), a: TXT.wo.en }) }, 'blau'); return; } wartet = { c: zc, best }; }); return; } }   // ZUZUGBAU: Wartende mit genug Geld vor normalen Anträgen (nicht vor Kapitel-Briefen)
  if (!selbst() /* 50 */ && Math.random() > (W.WIRT ? W.WIRT.chance() : CFG.chance)) return; const c = kandidat(); if (!c) return;   /* 32-WIRT */
  if (c.art === 'pacht') { poste(c, null); return; }
  wartet = c; suche(c, best => { if (selbst() && (!best || letzte && letzte.ok < 8)) try { if (strT !== d) { strT = d; strN = 0; } if (strN++ < 3) SIM().selbstStrasse(); if (!best) plNie['s' + c.t] = d + 3; } catch (e) { console.warn('51 strasse', e); } if (!best && selbst()) { wartet = null; return; } if (!best) { wartet = null; const nm2 = nameB(c.t); news('bauAs' + c.p.id + d, { de: fill(TXT.newsSucht.de, { n: pname(c.p), a: c.art === 'haus' ? TXT.wo.de : nameB(c.t, 'de') }), en: fill(TXT.newsSucht.en, { n: pname(c.p), a: c.art === 'haus' ? TXT.wo.en : nameB(c.t, 'en') }) }, 'blau'); void nm2; B.last = d - CFG.abstand + 2; return; } wartet = { c, best }; });
}
let strT = -1, strN = 0, diagW = '', selbstVT = -1, selbstT = 0;
function sperreJetzt() { if (selbst()) return st().offen || wartet || job ? 'offen' : ''; /* 50 */ const B = st(), d = day(), WI = W.WIRT && !W.WIRT_AUS ? W.WIRT : null; return sperre({ day: d, last: B.last, /* 32-WIRT2: Ausbau hat eigenen Takt */ abst: WI ? WI.abstand() : 0, schon: B.schon, k1: kapitel() <= 1, demo: !!(W.DEMO && W.DEMO.on), tutorial: tutorial(), offen: !!B.offen || !!wartet || !!job || !!(WI && WI.offenSperre()), /* 32-WIRT: gemeinsame Brief-Drossel mit den Ausbau-Anträgen */ zu: !!(W.ENTSCH && W.ENTSCH.zu), entHeute: entHeute(), ausbauD: WI ? null : B.ausbauD });   /* 32-WIRT2 */ }
function entHeute() { try { const E = W.ENTSCH && W.ENTSCH.state; return !!(E && E.last === day()); } catch (e) { return false; } }
function buch(k, v) { const Ld = S().ledger; if (!Ld || !v) return; Ld.today[k] = (Ld.today[k] || 0) + v; Ld.month[k] = (Ld.month[k] || 0) + v; }
function tick() {
  const s = S(); if (!s || !s.people || !s.b || !SIM() || !G().post) return; const B = st(); wrapRead();
  if (!B._mig) { B._mig = 1; migriere(); }
  const d = day(); if (d !== lastDay) { const erst = lastDay < 0; lastDay = d; if (!erst) { try { tagesArbeit(); } catch (e) { console.warn('BAUANTRAG Tag', e); } } }
  if (selbst()) try { const jt = performance.now(), rec = B.offen;   // 50: offene Absteckung sofort bauen, sonst achtmal am Tag eine neue Idee
    if (rec && !busy()) { if (rec.art === 'milo' || !gueltig(rec) && rec.art !== 'pacht') { if (rec.art !== 'milo') schliesse(rec, true); } else if (!autoTry(rec, null) && B.offen === rec) schliesse(rec, true); }
    const vt = Math.floor((s.day + s.time) * 8); if (!B.offen && !wartet && !job && vt !== selbstVT && jt - selbstT > 700 && !G().paused) { selbstVT = vt; selbstT = jt; tagesArbeit(); } } catch (e) { console.warn('BAUANTRAG selbst', e); }
  try { milo(); } catch (e) { console.warn('BAUANTRAG milo', e); }
  try { gruenderTakt(); } catch (e) { console.warn('BAUANTRAG gruender', e); }
  try { planTakt(); } catch (e) { console.warn('BAUANTRAG plan', e); }   // 28-BAUPLATZ
  if (wartet && wartet.best && !busy()) { const w = wartet; wartet = null; if (!B.offen && pById(w.c.p.id)) poste(w.c, w.best); }
  if (modus && modus.schieben && !G().ghost) { const rec = modus.rec; modus = null; if (st().offen === rec) { ansicht = { rec }; } }   // Verschieben abgebrochen → zurück zur Leiste
  if (ansicht && (G().ghost || G().tool)) ansicht = null;
  if (ansicht && st().offen !== ansicht.rec) ansicht = null;
  leiste();
}
// MILO: nach der Unterschrift (story.k2.founded) steckt Milo einen Platz für die Video Corner ab – auch für alte Stände (einmal nachgereicht)
function milo() {
  const s = S(), B = st(), K = s.story && s.story.k2; if (!K || !K.founded || B.milo === 'fertig' || B.offen || wartet || job) return;
  if (s.b.some(b => b.milo)) { B.milo = 'fertig'; return; } if ((B.miloN || 0) >= CFG.neinMax || day() < (B.miloNach || 0)) return;
  const p = s.people.find(o => o.key === 'milo'); if (!p || !bById(p.home) || !BD('videothek')) return;
  const c = { p, t: 'videothek', art: 'milo', it: ['film'] }; wartet = c; suche(c, best => { wartet = best ? { c, best } : null; if (!best) B.miloNach = day() + 2; });
}
// GRUENDER: Lücke in der Lieferkette → passender Bewohner (Beruf/Lebensweg/Interesse) stellt in 1–3 Tagen einen Bauantrag für genau diesen Betrieb.
// Höchstens ein Antrag je Lücke; wartet, solange ein anderer Antrag offen ist (keine Brief-Flut). Nein ohne Strafe, Förderung freiwillig (Leiste „Ja + Zuschuss“ / Gegenangebot).
function gruenderPerson(tp) {
  const d = BD(tp); if (!d) return null; const tags = d.tags && d.tags.length ? d.tags : d.cat === 'farm' ? ['natur', 'tiere'] : d.cat === 'industry' ? ['basteln'] : [], s = S(), bank = bankOn(); let best = null, bs = -1;
  for (const p of s.people) { if (p.role !== 'erwachsen' || p.main || p.key || p.pacht || p.age < 22 || p.invest || !bById(p.home)) continue; const nz = st().nein[p.id]; if (nz && day() < nz.nach) continue;
    const jobs = arch(p).jobs || [], jb = p.job && bById(p.job), fach = jobs.includes(tp) || (jb && (jb.t === tp || (KETTE_AN[tp] || []).includes(jb.t))), it = tags.filter(x => ivals(p).includes(x)), lw = p.ziel === 'laden';
    if (!fach && !it.length && !lw) continue; const verf = Math.max(0, p.geld) * CFG.kontoMax; if (verf < d.cost * (bank ? CFG.eigenMin : 0.3)) continue;   // mit Förderung reicht auch weniger Eigenanteil
    const sc = (fach ? 4 : 0) + it.length * 1.5 + (lw ? 2 : 0) + Math.min(2, verf / d.cost) + Math.random() * 0.5; if (sc > bs) { bs = sc; best = { p, it, fach }; } }
  return best;
}
const KETTE_AN = { muehle: ['baeckerei', 'feld', 'hof'], molkerei: ['hof', 'eisdiele', 'cafe'], metzgerei: ['hof', 'imbiss', 'wirtshaus'], schreinerei: ['saegewerk', 'moebelhaus'], werkstatt: ['autohaendler', 'taxi'], steinbruch: ['baufirma'], orchard: ['farmstand', 'hof', 'huehner'], dairyfarm: ['hof', 'molkerei'], hof: ['hof', 'molkerei'] /* 32-HOF: Hof übernimmt die Kuhstall-Liste */ };   // verwandte Berufe (Bäcker → Mühle …)
function gruenderSuchen(tp) {
  const B = st(); if (!B || !BD(tp)) return { ok: false, text: tx(TXT.grNiemand) }; B.gr = B.gr || {};
  if (B.gr[tp] && (B.gr[tp].pid || (B.offen && B.offen.t === tp))) return { ok: true, text: fill(tx(TXT.grOffen), { b: nameB(tp) }) };
  if (S().b.some(b => b.t === tp && !b.closed)) return { ok: false, text: tx(TXT.grNiemand) }; { let lk = ''; try { lk = SIM().reqLock(tp); } catch (e) { lk = ''; } if (lk) return { ok: false, text: i18n(lk) }; }   // gesperrt: ehrlich den Grund nennen
  const c = gruenderPerson(tp); if (!c) return { ok: false, text: tx(TXT.grNiemand) };
  B.gr[tp] = { pid: c.p.id, at: day() + 1 + Math.floor(Math.random() * 3), it: c.it, fach: c.fach }; try { SIM().bubble(c.p, 'idee', true); } catch (e) { /* egal */ }
  return { ok: true, text: fill(tx(TXT.grJa), { n: pname(c.p), b: nameB(tp) }) };
}
const gruenderStatus = tp => { const B = st(); return !!(B && B.gr && B.gr[tp] && B.gr[tp].pid); };
function gruenderTakt() {   // je Tick: fällige Gründer-Anträge stellen (nur wenn nichts anderes offen ist)
  const B = st(); if (!B.gr || B.offen || wartet || job) return;
  for (const tp in B.gr) { const g = B.gr[tp]; if (!g.pid) continue; if (day() < g.at) continue; const p = pById(g.pid);
    if (!p || p.pacht || S().b.some(b => b.t === tp && !b.closed)) { delete B.gr[tp]; continue; }
    const c = { p, t: tp, art: 'gruender', it: g.it || [], fach: !!g.fach }; g.pid = 0; { const pl = planNimm('g' + tp); if (pl) { wartet = { c, best: pl }; return; } }   /* 28-BAUPLATZ */ wartet = c; suche(c, best => { wartet = best ? { c, best } : null; if (!best) delete B.gr[tp]; }); return; }
}
function migriere() { const B = st(), s = S(); if (B.offen && !pById(B.offen.pid)) B.offen = null; for (const it of s.post || []) if (it.bauA && !it.done && (!B.offen || B.offen.id !== it.id)) { it.done = 1; it.read = 1; } }

// ---------- Welt: Absteckung, Person mit Plan, Spatenstich, Bau-Geist ----------
// 3×5-Schrift für das Holzschild (englisch, Großbuchstaben)
const F3 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111', "'": '010010000000000', '-': '000000111000000', '.': '000000000000010', ':': '000010000010000', '&': '010101010101011' };
const twd = s => { let w = 0; for (const ch of s) w += ch === ' ' ? 2 : 4; return Math.max(0, w - 1); };
function schrift(x, X, Y, s, col, sh) { let cx = X; for (const ch of s) { if (ch === ' ') { cx += 2; continue; } const g = F3[ch]; if (g) for (let r = 0; r < 5; r++) for (let i = 0; i < 3; i++) if (g[r * 3 + i] === '1') { x.fillStyle = sh; x.fillRect(cx + i, Y + r + 1, 1, 1); x.fillStyle = col; x.fillRect(cx + i, Y + r, 1, 1); } cx += 4; } }
const SCH = new Map();
function schildName(t) { let s = String(nameB(t, 'en')).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z'&\-. ]/g, '').trim(); if (twd(s) > 44) s = s.split(' ').pop(); if (twd(s) > 44) s = s.slice(0, 11); return s; }   // zu lang: das Hauptwort (englisch meist das letzte)
function schild(t, dunkel) { return schildT('PROPOSED', schildName(t), t, dunkel); }
function schildT(l1, l2, key, dunkel) {   // Holzschild auf Pfosten mit zwei Zeilen (Bild je Text und Helligkeitsstufe)
  if (key === 'pl') return schildPl(l1, l2, dunkel);   // 28-BAUPLATZ: kleines helles Wunsch-Schild
  dunkel = dunkel || 0; const k = key + ':' + l1 + l2 + ':' + dunkel; let o = SCH.get(k); if (o) return o; const Wd = Math.max(twd(l1), twd(l2)) + 6, Hb = key === 'milo' ? 17 : 15, post = key === 'milo' ? 22 : 7, Wc = Wd + 2, Hc = Hb + post + 2;   // MILO: hoher Mast wie ein 80er-Ladenschild
  const cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc; const x = cv.getContext('2d'), R = (a, b, c, e, col) => { x.fillStyle = col; x.fillRect(a, b, c, e); };
  const px = key === 'milo' ? (Wc >> 1) - 1 : 4; if (key === 'milo') { R(px - 1, Hb - 1, 4, post + 3, '#1a1a22'); R(px, Hb, 2, post + 1, '#8a8f9c'); R(px, Hb, 1, post + 1, '#c8ccd6'); }   // MILO: Stahlmast in der Mitte
  else { R(px - 1, Hb - 1, 4, post + 3, '#2a170a'); R(px, Hb, 2, post + 1, '#8a5a2a'); R(px, Hb, 1, post + 1, '#b07a40'); }   // Pfosten
  if (key === 'milo') {   // MILO: 80er-Leuchtschild – dunkles Blech mit Chromrand, rosa und türkise Neon-Schrift (leuchtet nachts)
    R(0, 0, Wc, Hb + 1, '#14121e'); R(1, 1, Wc - 2, Hb - 1, '#c8ccd6'); R(2, 2, Wc - 4, Hb - 3, '#1c1f3a'); R(2, 2, Wc - 4, 1, '#2c3058');
    for (let i = 4; i < Wc - 4; i += 5) R(i, Hb - 2, 2, 1, '#f6d24a');   // Lämpchen unter der Schrift   // Lämpchen-Kante
    schrift(x, (Wc - twd(l1)) >> 1, 3, l1, '#ff5fa2', '#4a1030'); schrift(x, (Wc - twd(l2)) >> 1, 9, l2, '#5ff0ff', '#0c3a48');
  } else {
  R(0, 0, Wc, Hb + 1, '#2a170a'); R(1, 1, Wc - 2, Hb - 1, '#c89458'); for (let y = 1; y < Hb; y += 4) R(1, y + 3, Wc - 2, 1, '#a87440'); R(1, 1, Wc - 2, 1, '#e8b878');   // Brett mit Fugen
  for (let i = 0; i < 6; i++) R(2 + ((i * 37) % (Wc - 5)), 2 + ((i * 13) % (Hb - 3)), 1, 1, '#b27e46');   // Maserung
  R(2, 2, 1, 1, '#5a3416'); R(Wc - 3, 2, 1, 1, '#5a3416'); R(2, Hb - 2, 1, 1, '#5a3416'); R(Wc - 3, Hb - 2, 1, 1, '#5a3416');   // Nägel
  schrift(x, (Wc - twd(l1)) >> 1, 2, l1, '#c8382a', '#6e2a14'); schrift(x, (Wc - twd(l2)) >> 1, 8, l2, '#2a1406', '#a87440'); }
  R(px - 3, Hc - 2, 8, 2, '#3e7a32'); R(px - 2, Hc - 3, 1, 1, '#5aa040'); R(px + 3, Hc - 3, 1, 1, '#5aa040');   // Gras am Fuß
  if (dunkel) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(14,18,40,' + (dunkel * 0.16).toFixed(2) + ')'; x.fillRect(0, 0, Wc, Hc); }
  o = { cv, W: Wc, H: Hc, px }; SCH.set(k, o); return o;
}
// 28-BAUPLATZ: kleines Wunsch-Schild (helles Brett, dunkle Schrift, kurzer Pflock) – passt in die vordere Ecke des eigenen Grundstücks
function schildPl(l1, l2, dunkel) { dunkel = dunkel || 0; const k = 'pl:' + l1 + '|' + l2 + ':' + dunkel; let o = SCH.get(k); if (o) return o;
  const Wc = Math.max(twd(l1), twd(l2)) + 4, Hb = 14, post = 3, Hc = Hb + post + 1, cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc; const x = cv.getContext('2d'), R = (a, b, c, e, col) => { x.fillStyle = col; x.fillRect(a, b, c, e); }, px = Wc >> 1;
  R(px - 1, Hb - 1, 3, post + 2, '#3a2010'); R(px, Hb, 1, post, '#a8743c');   // Pflock
  R(0, 0, Wc, Hb, '#4a2a12'); R(1, 1, Wc - 2, Hb - 2, '#f4e4bc'); R(1, 1, Wc - 2, 1, '#fff6dc'); R(1, 7, Wc - 2, 1, '#e2cc98');   // helles Brett, Fuge
  schrift(x, (Wc - twd(l1)) >> 1, 1, l1, '#1e0e04', '#e8d4a4'); schrift(x, (Wc - twd(l2)) >> 1, 7, l2, '#6e2a14', '#e8d4a4');   // Name dunkel, Haus rotbraun – beides auf hellem Grund
  R(px - 2, Hc - 1, 5, 1, '#3e7a32');
  if (dunkel) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(14,18,40,' + (dunkel * 0.16).toFixed(2) + ')'; x.fillRect(0, 0, Wc, Hc); }
  o = { cv, W: Wc, H: Hc, px }; SCH.set(k, o); return o; }
const hex = h => [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)];
const dim = (h, k) => { const c = hex(h); return 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k + (1 - k) * 18) + ')'; };
function draw(ctx, toScreen, cx, cy, VW, VH, dark, tk) { for (const r of steckListe()) drawEin(ctx, toScreen, cx, cy, VW, VH, dark, tk, r); }   // 28-BAUPLATZ: offener Antrag + Wunsch-Grundstücke
function drawEin(ctx, toScreen, cx, cy, VW, VH, dark, tk, rec) {
  const [w, h] = dims(rec.t, rec.r), k = 1 - Math.min(0.62, (dark || 0) * 0.7), x0 = rec.x * 16 + 2, y0 = rec.y * 16 + 2, x1 = (rec.x + w) * 16 - 2, y1 = (rec.y + h) * 16 - 2;
  const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(q => toScreen(q[0], q[1], 0));
  const minX = Math.min(...P.map(q => q[0])) - cx, maxX = Math.max(...P.map(q => q[0])) - cx, minY = Math.min(...P.map(q => q[1])) - cy - 30, maxY = Math.max(...P.map(q => q[1])) - cy;
  if (maxX < -40 || minX > VW + 40 || maxY < -10 || minY > VH + 10) return;
  const pegH = 6, red = dim('#d8402a', k), wht = dim('#f4f0e6', k), wd = dim('#9a6a34', k), wl = dim('#c89458', k), wk = dim('#4a2a12', k);
  // Band: hinten zuerst (Kanten 0-1, 3-0), dann vorne; leicht durchhängend, rot-weiß gestreift
  const kante = (a, b) => { const p = P[a], q = P[b], n = Math.max(1, Math.round(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])))); for (let i = 0; i <= n; i++) { const u = i / n, sag = Math.sin(u * Math.PI) * 1.6, X = Math.round(p[0] + (q[0] - p[0]) * u - cx), Y = Math.round(p[1] + (q[1] - p[1]) * u - cy - pegH + 2 + sag); ctx.fillStyle = ((i >> 1) & 1) ? wht : red; ctx.fillRect(X, Y, 1, 1); } };
  const pflock = i => { const X = Math.round(P[i][0] - cx), Y = Math.round(P[i][1] - cy); ctx.fillStyle = 'rgba(20,14,8,0.35)'; ctx.fillRect(X - 1, Y, 3, 1); ctx.fillStyle = wk; ctx.fillRect(X - 1, Y - pegH, 3, pegH + 1); ctx.fillStyle = wd; ctx.fillRect(X, Y - pegH, 1, pegH); ctx.fillStyle = wl; ctx.fillRect(X, Y - pegH - 1, 1, 1); ctx.fillStyle = red; ctx.fillRect(X - 1, Y - pegH + 1, 3, 1); };
  pflock(0); kante(0, 1); kante(3, 0); pflock(1); pflock(3); kante(1, 2); kante(2, 3); pflock(2);
  if (ansicht && ansicht.rec === rec) return;   // in der Ansicht zeigt der Bau-Geist alles – kein Schild davor
  // Schild neben der rechten Ecke (nie über dem abgesteckten Feld oder der Person)
  const sp = spOf(rec, Math.round(Math.min(1, dark || 0) * 4)),   /* 28-BAUPLATZ */ [sx, sy] = rec.plan ? toScreen((rec.x + w / 2) * 16 + 4, (rec.y + h / 2) * 16 + 4, 0) : toScreen(x1 + 4, y0 - 2, 0), X = rec.plan ? Math.round(Math.max(toScreen(rec.x * 16, (rec.y + h) * 16, 0)[0] - cx + 1, Math.min(toScreen((rec.x + w) * 16, rec.y * 16, 0)[0] - cx - 1 - sp.W, sx - cx - sp.px))) : Math.round(sx - cx - sp.px + 1), Y = Math.round(sy - cy - sp.H + 2);   /* 28-BAUPLATZ: Wunsch-Schild in der vorderen Ecke, innerhalb des Grundstücks */
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#10160c'; ctx.fillRect(X + 3, Y + sp.H - 1, sp.W - 6, 2); ctx.globalAlpha = 1; ctx.drawImage(sp.cv, X, Y); rec._sx = X + cx; rec._sy = Y + cy; rec._sw = sp.W; rec._sh = sp.H;
  if (dark > 0.3) { const f = 0.7 + 0.3 * Math.sin((tk || 0) * 3 + rec.id); ctx.globalAlpha = Math.min(1, dark) * 0.3 * f; ctx.fillStyle = '#ffd27a'; ctx.fillRect(X - 2, Y - 2, sp.W + 4, 9); ctx.globalAlpha = 1; }   // kleines Licht am Schild
}
// Hauptbild: direkt ins Licht-Bild (render.js // BAUANTRAG, vor den Figuren) – gleiches Licht, Häuser davor verdecken Pflöcke, Band und Schild
const LINC = new Map();
function linBild(sp) { let o = LINC.get(sp.cv); if (o) return o; const d = sp.cv.getContext('2d').getImageData(0, 0, sp.W, sp.H).data, n = sp.W * sp.H, c = new Float32Array(n * 3), a = new Uint8Array(n);
  const e = new Uint8Array(n); for (let i = 0; i < n; i++) { a[i] = d[i * 4 + 3] > 128 ? 1 : 0; for (let k = 0; k < 3; k++) c[i * 3 + k] = Math.pow(d[i * 4 + k] / 255, 2.2); const r = d[i * 4], g = d[i * 4 + 1], bb = d[i * 4 + 2]; if ((r === 255 && g === 95) || (r === 95 && g === 240) || (r === 246 && g === 210 && bb === 74)) e[i] = 1; }   // Neon/Lämpchen leuchten
  o = { c, a, e }; LINC.set(sp.cv, o); return o; }
const linHex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));
const LC2 = { rot: linHex('#d8402a'), weiss: linHex('#f4f0e6'), holz: linHex('#9a6a34'), holzL: linHex('#c89458'), holzD: linHex('#4a2a12'), schatten: linHex('#1e1a12') };
/* 73-NATUR: Schild und Absteckung als Modelle (art-natur73.js) – nah heran wie die Autos in der feinen Ebene gezeichnet (Leute davor und dahinter stimmen), Kennung n73|… */
const feinAn = A => !!(A.spr && W.NAT73 && WART.RUHE && WART.RUHE.an);
function altBild(art, Z) { const sp = art === 'milo' ? miloBild() : art === 'pl' ? schildT(Z[0], Z[1], 'pl', 0) : schildT(Z[0], Z[1], 'n73', 0), L2 = linBild(sp), n = sp.W * sp.H, c = new Array(n); for (let i = 0; i < n; i++) c[i] = L2.a[i] ? [L2.c[i * 3], L2.c[i * 3 + 1], L2.c[i * 3 + 2]] : null; return { W: sp.W, H: sp.H, c, e: L2.e }; }
function modellBild(A, id, X0, Y0, H, D) { NAT73.altSchild = altBild; const S = WART.model(id, 0, 0); if (!S || !S.alb) return; A.spr(S, X0 + A.cx - S.ax, Y0 + A.cy - S.ay - 16 + H, A.cx, A.cy, D); }
function bandFein(A, x0, y0, x1, y1) { const { OX, OY, cx, cy } = A, lx = x1 - x0, ly = y1 - y0;
  for (const [d, X, Y, L, D] of [['x', x0, y0, lx, x0 + y0], ['y', x0, y0, ly, x0 + y0 + 1], ['x', x0, y1, lx, x0 + y1 + lx / 2], ['y', x1, y0, ly, x1 + y0 + ly / 2]]) { const S = WART.model('n73|band|' + d + '|' + L, 0, 0); if (S && S.alb) A.spr(S, Math.round(OX + X - Y) - S.ax, Math.round(OY + (X + Y) / 2) - S.ay, cx, cy, D); } }
function welt(A) {
  miloSchild(A); for (const r of steckListe()) weltEin(A, r); }   // 28-BAUPLATZ
function weltEin(A, rec) {
  const { fR, fG, fB, KIND, DEP, W: WW, VW, VH, cx, cy, OX, OY, F } = A; if (!F || !fR) return;
  const Lt = [0, 1, 2].map(i => F.amb[i] * 0.85 + F.sun[i] * 0.55 + (F.lamp || 0) * 0.22);
  const ts = (X, Y, Z) => [OX + X - Y, OY + (X + Y) / 2 - (Z || 0)];
  const put = (vx, vy, c, D, a) => { vx = Math.round(vx); vy = Math.round(vy); if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) return; const wi = (vy + cy) * WW + vx + cx; if (KIND[wi] === 2 && DEP[wi] > D + 3) return; const o = vy * VW + vx, k = a == null ? 1 : a;
    fR[o] = fR[o] * (1 - k) + c[0] * Lt[0] * k; fG[o] = fG[o] * (1 - k) + c[1] * Lt[1] * k; fB[o] = fB[o] * (1 - k) + c[2] * Lt[2] * k; if (k === 1 && A.merk) A.merk(o, D); /* 34-HD */ };
  const [w, h] = dims(rec.t, rec.r), x0 = rec.x * 16 + 2, y0 = rec.y * 16 + 2, x1 = (rec.x + w) * 16 - 2, y1 = (rec.y + h) * 16 - 2, C = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  { const P = C.map(q => ts(q[0], q[1], 0)); if (Math.max(...P.map(q => q[0])) - cx < -40 || Math.min(...P.map(q => q[0])) - cx > VW + 40 || Math.max(...P.map(q => q[1])) - cy < -10 || Math.min(...P.map(q => q[1])) - cy > VH + 40) return; }
  const pegH = 6, tapeZ = 4, fein = feinAn(A); if (fein) bandFein(A, x0, y0, x1, y1); else {   /* 73-NATUR */
  for (const [X, Y] of C) { const [sx, sy] = ts(X, Y, 0), vx = sx - cx, vy = sy - cy, D = X + Y; put(vx - 1, vy, LC2.schatten, D, 0.35); put(vx + 1, vy, LC2.schatten, D, 0.35);
    for (let z = 0; z < pegH; z++) { put(vx - 1, vy - z, LC2.holzD, D + z); put(vx, vy - z, z === pegH - 1 ? LC2.holzL : LC2.holz, D + z); put(vx + 1, vy - z, LC2.holzD, D + z); } put(vx, vy - pegH, LC2.holzD, D + pegH); put(vx - 1, vy - tapeZ, LC2.rot, D + tapeZ); put(vx + 1, vy - tapeZ, LC2.rot, D + tapeZ); }
  for (let e = 0; e < 4; e++) { const a = C[e], b = C[(e + 1) & 3], pa = ts(a[0], a[1], 0), pb = ts(b[0], b[1], 0), n = Math.max(1, Math.round(Math.max(Math.abs(pb[0] - pa[0]), Math.abs(pb[1] - pa[1]))));
    for (let i = 1; i < n; i++) { const u = i / n, X = a[0] + (b[0] - a[0]) * u, Y = a[1] + (b[1] - a[1]) * u, z = tapeZ - Math.sin(u * Math.PI) * 1.6, [sx, sy] = ts(X, Y, z); put(sx - cx, sy - cy, ((i >> 1) & 1) ? LC2.weiss : LC2.rot, X + Y + z); } } }
  if (ansicht && ansicht.rec === rec) return;   // in der Ansicht zeigt der Bau-Geist alles – kein Schild davor
  const sp = spOf(rec, 0), L2 = linBild(sp),   /* 28-BAUPLATZ */ ax = rec.plan ? (rec.x + w / 2) * 16 + 4 : (rec.x + w) * 16 + 1, ay = rec.plan ? (rec.y + h / 2) * 16 + 4 : rec.y * 16 + 1, [sx, sy] = ts(ax, ay, 0), X0 = rec.plan ? Math.round(Math.max(ts(rec.x * 16, (rec.y + h) * 16, 0)[0] - cx + 1, Math.min(ts((rec.x + w) * 16, rec.y * 16, 0)[0] - cx - 1 - sp.W, sx - cx - sp.px))) : Math.round(sx - cx - sp.px + 1), Y0 = Math.round(sy - cy - sp.H + 2), D0 = ax + ay + (rec.plan ? 6 : 0);   /* 28-BAUPLATZ */
  if (fein) modellBild(A, 'n73|' + (rec.plan ? 'pl|' + rec.l1 + '|' + rec.l2 : 'bau|PROPOSED|' + schildName(rec.t)), X0, Y0, sp.H, D0 + 6); else   /* 73-NATUR */
  for (let py = 0; py < sp.H; py++) for (let px = 0; px < sp.W; px++) { const i = py * sp.W + px; if (!L2.a[i]) continue; put(X0 + px, Y0 + py, [L2.c[i * 3], L2.c[i * 3 + 1], L2.c[i * 3 + 2]], D0 + (sp.H - py)); }
  if (F.dark > 0.3) { const f = 0.75 + 0.25 * Math.sin(performance.now() / 1000 * 3 + rec.id), k = Math.min(1, F.dark) * f, lx = X0 + sp.W - 3, ly = Y0 - 3;   // kleine Laterne auf der rechten Brett-Ecke (leuchtet selbst)
    for (let dy = -4; dy <= 5; dy++) for (let dx = -4; dx <= 5; dx++) { const vx = lx + dx, vy = ly + dy; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue; const r2 = (dx - 0.5) * (dx - 0.5) + (dy - 0.5) * (dy - 0.5); if (r2 > 22) continue; const o = vy * VW + vx, q = k * 0.22 * (1 - r2 / 22); fR[o] += 0.9 * q; fG[o] += 0.62 * q; fB[o] += 0.22 * q; }
    for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 2; dx++) { const vx = lx + dx, vy = ly + dy; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue; const o = vy * VW + vx; fR[o] = 2.4 * k; fG[o] = 1.7 * k; fB[o] = 0.6 * k; } }
}
// MILO: freistehendes Ladenschild „MILO'S VIDEO CORNER“ an der rechten Ecke der Videothek (Bildschild, beleuchtet wie die Welt, Häuser davor verdecken es)
let miloB = null, miloK = '';
const miloListe = () => { const s = S(), k = s.b.length + ':' + (SIM().occVer || 0); if (k !== miloK) { miloK = k; miloB = s.b.filter(b => b.milo); } return miloB; };
// KLEIN: Milos Leuchtschild als kleine Tafel mit 3 Zeilen (statt 54 px breit über dem Nachbarhaus): dunkles Blech, Chromrand, rosa/türkise Neon-Schrift, Lämpchen-Kante, kurzer Stahlmast
let miloSp = null;
function miloBild() { if (miloSp) return miloSp; const Z = ["MILO'S", 'VIDEO', 'CORNER'], Wc = Math.max(...Z.map(twd)) + 8, Hb = 23, post = 9, Hc = Hb + post + 2, cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc;
  const x = cv.getContext('2d'), R = (a, b, c, e, col) => { x.fillStyle = col; x.fillRect(a, b, c, e); }, px = (Wc >> 1) - 1;
  R(px - 1, Hb - 1, 4, post + 3, '#1a1a22'); R(px, Hb, 2, post + 1, '#8a8f9c'); R(px, Hb, 1, post + 1, '#c8ccd6');   // Stahlmast
  R(0, 0, Wc, Hb + 1, '#14121e'); R(1, 1, Wc - 2, Hb - 1, '#c8ccd6'); R(2, 2, Wc - 4, Hb - 3, '#1c1f3a'); R(2, 2, Wc - 4, 1, '#2c3058');
  for (let i = 4; i < Wc - 4; i += 5) R(i, Hb - 2, 2, 1, '#f6d24a');   // Lämpchen unter der Schrift
  schrift(x, (Wc - twd(Z[0])) >> 1, 3, Z[0], '#ff5fa2', '#4a1030'); schrift(x, (Wc - twd(Z[1])) >> 1, 9, Z[1], '#5ff0ff', '#0c3a48'); schrift(x, (Wc - twd(Z[2])) >> 1, 15, Z[2], '#5ff0ff', '#0c3a48');
  R(px - 3, Hc - 2, 8, 2, '#3e7a32'); R(px - 2, Hc - 3, 1, 1, '#5aa040'); R(px + 3, Hc - 3, 1, 1, '#5aa040');   // Gras am Fuß
  return (miloSp = { cv, W: Wc, H: Hc, Hb, px }); }
function miloSchild(A) {
  const L = miloListe(); if (!L.length) return; const { fR, fG, fB, KIND, DEP, W: WW, VW, VH, cx, cy, OX, OY, F } = A, Lt = [0, 1, 2].map(i => F.amb[i] * 0.85 + F.sun[i] * 0.55 + (F.lamp || 0) * 0.22);
  for (const b of L) { if (W.BAUMOMENT && W.BAUMOMENT.has && W.BAUMOMENT.has(b.id)) continue; const [bw, bh] = dims(b.t, b.r), sp = miloBild(), L2 = linBild(sp), ax = (b.x + bw) * 16 - 4, ay = (b.y + bh) * 16 - 5,   /* KLEIN: kleines Schild (3 Zeilen, kurzer Mast) vorn an der Ecke des eigenen Grundstücks (Vorplatz/Parkplatz), Maße aus dims() (DB(b) hat ab Stufe 2 kein w/h → Schild verschwand) */
    sx = OX + ax - ay, sy = OY + (ax + ay) / 2, lotL = OX + (b.x - b.y - bh) * 16 - cx, lotR = OX + (b.x + bw - b.y) * 16 - cx,   // KLEIN: Bildschirm-Breite des eigenen Grundstücks – das Schild bleibt immer innerhalb (nie über Nachbarn/Straße)
    X0 = Math.round(Math.max(lotL + 1, Math.min(lotR - 1 - sp.W, sx - cx - sp.px + 1))), Y0 = Math.round(sy - cy - sp.H + 2), D0 = ax + ay + 6; if (X0 > VW || Y0 > VH || X0 + sp.W < 0 || Y0 + sp.H < 0) continue;
    if (feinAn(A)) modellBild(A, "n73|milo|MILO'S|VIDEO|CORNER", X0, Y0, sp.H, D0 + 6); else   /* 73-NATUR */
    for (let py = 0; py < sp.H; py++) for (let px = 0; px < sp.W; px++) { const i = py * sp.W + px; if (!L2.a[i]) continue; const vx = X0 + px, vy = Y0 + py; if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue; const wi = (vy + cy) * WW + vx + cx; if (KIND[wi] === 2 && DEP[wi] > D0 + (sp.H - py) + 3) continue;
      const o = vy * VW + vx, i3 = i * 3, neon = F.dark > 0.3 && L2.e && L2.e[i] ? 1.6 * Math.min(1, F.dark) : 0; fR[o] = L2.c[i3] * Lt[0] + neon * L2.c[i3]; fG[o] = L2.c[i3 + 1] * Lt[1] + neon * L2.c[i3 + 1]; fB[o] = L2.c[i3 + 2] * Lt[2] + neon * L2.c[i3 + 2]; if (A.merk) A.merk(o, D0 + sp.H - py); /* 34-HD */ }
    if (F.dark > 0.3) { const k = Math.min(1, F.dark) * 0.09, gx0 = X0 - 3, gx1 = X0 + sp.W + 2, gy0 = Y0 - 3, gy1 = Y0 + sp.Hb + 3;   // KLEIN: nachts ein weicher Neon-Schein um die Tafel (bleibt am eigenen Schild, Häuser davor verdecken ihn)
      for (let vy = gy0; vy <= gy1; vy++) for (let vx = gx0; vx <= gx1; vx++) { if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) continue; const wi = (vy + cy) * WW + vx + cx; if (KIND[wi] === 2 && DEP[wi] > D0 + sp.H + 3) continue;
        const dx = vx < X0 ? X0 - vx : vx >= X0 + sp.W ? vx - X0 - sp.W + 1 : 0, dy = vy < Y0 ? Y0 - vy : vy > Y0 + sp.Hb ? vy - Y0 - sp.Hb : 0, q = k * Math.max(0, 1 - Math.max(dx, dy) / 4), o = vy * VW + vx, top = vy < Y0 + 8; fR[o] += (top ? 1.0 : 0.35) * q; fG[o] += (top ? 0.35 : 0.9) * q; fB[o] += (top ? 0.65 : 1.0) * q; } } }
}
function drawOv(ctx, toScreen, cam, SCALE, sw, sh, dark, tk) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.scale(SCALE, SCALE); draw(ctx, toScreen, cam.x, cam.y, sw / SCALE, sh / SCALE, dark, tk); ctx.restore(); }
// Bau-Geist nur in der Ansicht („Platz ansehen“): render.js zeichnet ihn wie den Bau-Schatten
const vorschau = () => { if (!ansicht || !ansicht.rec) return null; const r = ansicht.rec, [w, h] = dims(r.t, r.r); return { t: r.t, x: r.x, y: r.y, r: r.r, w, h }; };
// Figuren (render.js // BAUANTRAG): Antragsteller mit Bauplan an der Absteckung (tagsüber, wenn er gerade drinnen ist), Spatenstich beim Bau
function figMit(lk, holds, blau) {
  const A2 = W.SLART2; if (!A2 || !A2.figur || !lk) return null; let m = FIG.get(lk); if (!m) { m = {}; FIG.set(lk, m); } const key = holds + (blau ? 'b' : ''); if (m[key]) return m[key];
  let f = null; const base = A2.figur(lk, [holds]); if (!base) return null;
  if (!blau) f = { fig: base, lk }; else {   // Bauplan statt Stadtplan: blaues Papier mit weißen Linien
    const Lc = hx2 => [1, 3, 5].map(i => Math.pow(parseInt(hx2.substr(i, 2), 16) / 255, 2.2)), M = { '#f6f0dc': '#2f62b4', '#d8ccb0': '#8cb4e8', '#9ad0e8': '#eaf2fc', '#c8382a': '#eaf2fc', '#a8d08a': '#3a72c4' }, MC = Object.keys(M).map(h2 => [Lc(h2), Lc(M[h2])]), done = new WeakSet();
    const fx = s => { if (!s || !s.alb || done.has(s)) return s; done.add(s); const n = s.w * s.h, A = s.alb, pap = MC[0][0]; let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
      for (let i = 0; i < n; i++) if (Math.abs(A[i * 3] - pap[0]) + Math.abs(A[i * 3 + 1] - pap[1]) + Math.abs(A[i * 3 + 2] - pap[2]) < 0.004) { const x = i % s.w, y = (i / s.w) | 0; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
      if (bx1 < 0) return s; for (let y = by0 - 1; y <= by1 + 1; y++) for (let x = bx0 - 1; x <= bx1 + 1; x++) { if (x < 0 || y < 0 || x >= s.w || y >= s.h) continue; const i = y * s.w + x; for (const [a, b] of MC) if (Math.abs(A[i * 3] - a[0]) + Math.abs(A[i * 3 + 1] - a[1]) + Math.abs(A[i * 3 + 2] - a[2]) < 0.004) { A[i * 3] = b[0]; A[i * 3 + 1] = b[1]; A[i * 3 + 2] = b[2]; break; } }
      return s; };
    const fig = Object.assign({}, base, { key: base.key + '|bp', get(a, d, fr) { return fx(base.get(a, d, fr)); } }); f = { fig, lk }; }
  m[key] = f; return f;
}
const FIG = new WeakMap(), ENT = new Map();
// Figur-Eintrag wie reparatur.js: eigenes Objekt (nicht die echte Person), Bild = echte Kleidung + Requisite
function ent(id, p, holds, blau, x, y, dir, anim) { let e = ENT.get(id); if (!e || e._p !== p.id) { e = { kind: 'bauA', id, st: 'out', talkT: 0, anim: 0, moving: false, age: p.age, look: p.look, _p: p.id }; if (ENT.size > 12) ENT.clear(); ENT.set(id, e); }
  const lk = PE().lookNow(e), f = figMit(lk, holds, blau); if (!f) return null;
  e.x = x; e.y = y + 3; e._px = e.x; e._py = e.y; e._dir = dir; e.anim = anim; e._fig = f.fig; e._figL = lk; return e; }
function figuren(list) {
  try {
    const s = S(), rec = st() && st().offen, tk = performance.now() / 1000, h = (s.time || 0) * 24;
    if (rec && rec.art !== 'pacht' && !rec.sucht && !rec.weg && !rec.spart && !(modus && modus.schieben) && h >= 8 && h < 18.5) { const p = pById(rec.pid);
      if (p && (p.st === 'in' || p.st === 'away' || (p.queue && p.hid && !p.bus)) && !(p.act && p.act.type === 'schlaf')) { const [w, hh] = dims(rec.t, rec.r), ph = Math.floor(tk / 3.2 + rec.id) % 4, dir = [1, 0, 2, 1][ph];   // steht im abgesteckten Feld, schaut sich um, misst mit Schritten
        const fx2 = (rec.x + w - 0.55 - (ph === 2 ? 0.35 : 0)) * 16, fy2 = (rec.y + hh - 0.55 - (ph === 1 ? Math.min(0.6, hh - 0.6) : 0)) * 16, e = ent('ba' + rec.id, p, 'map', true, fx2, fy2, dir, 0); if (e) list.push(e); } }
    for (let i = spaten.length - 1; i >= 0; i--) { const m = spaten[i], b = bById(m.bid), p = pById(m.pid), dt = tk - m.t0; if (!b || !p || dt > 9) { if (p && b && dt > 9) { try { SIM().bubble(p, 'herz', true); } catch (e) { /* egal */ } } spaten.splice(i, 1); continue; }
      if (p.st !== 'in' && p.st !== 'away') { if (!m.bl) { m.bl = 1; try { SIM().bubble(p, 'lachen', true); } catch (e) { /* egal */ } } continue; }
      const d = SIM().DB(b), sx = (b.x + d.w) * 16 + 6, sy = (b.y + d.h) * 16 + 4, e = ent('bs' + m.bid, p, dt < 5 ? 'spade' : 'map', dt >= 5, sx, sy, 3, dt < 5 ? tk * 2.6 : 0); if (e) list.push(e); }
  } catch (e) { /* Bild nie wegen einer Figur stören */ }
}
// Antippen der Absteckung/des Schilds öffnet den Brief (render.js // BAUANTRAG, vor den Gebäuden)
function tapAt(X, Y) { if (ansicht) return false; for (const r of steckListe()) if (tapEin(X, Y, r)) return true; return false; }   // 28-BAUPLATZ
function tapEin(X, Y, rec) { const [w, h] = dims(rec.t, rec.r);
  let inn = X >= rec.x * 16 - 6 && X <= (rec.x + w) * 16 + 6 && Y >= rec.y * 16 - 6 && Y <= (rec.y + h) * 16 + 6;
  if (!inn) { const ax = (rec.x + w) * 16, ay = rec.y * 16; inn = X >= ax - 4 && X <= ax + 36 && Y >= ay - 36 && Y <= ay + 6; }   // Schild rechts daneben (Boden dahinter)
  if (!inn) return false; if (rec.plan) return planOeffne(rec.k);   /* 28-BAUPLATZ */ try { W.STORY.readPost(rec.id); } catch (e) { return false; } return true; }
// 31-WUNSCH2: in der Umschau (render.js, nur OVR) – Treffer-Fläche mind. ~22 Bildschirmpunkte um Feld + Schild, gleicher Brief wie nah
function tapOv(X, Y, sc) { if (ansicht) return false; const m = Math.max(6, 22 / Math.max(0.05, sc || 1));
  for (const r of steckListe()) { const [w, h] = dims(r.t, r.r), x0 = r.x * 16 - m, x1 = (r.x + w) * 16 + 36 + m, y0 = r.y * 16 - 36 - m, y1 = (r.y + h) * 16 + m;
    if (X >= x0 && X <= x1 && Y >= y0 && Y <= y1) { if (r.plan) return planOeffne(r.k); try { W.STORY.readPost(r.id); } catch (e) { return false; } return true; } }
  return false; }
// sim.js ghostWish: Ring um den Traumplatz beim Verschieben
function wunsch(tp, x, y) { if (!modus || !modus.schieben || modus.rec.t !== tp) return null; const r = modus.rec, p = pById(r.pid); if (!p) return null; const dist = Math.abs(x - r.wx) + Math.abs(y - r.wy); return { name: p.first, hx: r.wx, hy: r.wy, r: 6, ok: dist <= 6, dist }; }   /* 31-WUNSCH2: Bereich doppelt so groß (sim.js bauaFertig: Bonus bis 6) */

// ---------- 32-AUTO: Einstellung „Anträge der Bewohner“ (Rathaus → Postfach, Knopf „Anträge“) ----------
// S.bauA.auto: 0 = immer fragen (Standard; alte Stände haben das Feld nicht), 1 = Läden und Betriebe still genehmigen (Neubau, Pacht, Gründer,
// Investor + Ausbau der Pächter), 2 = alles (auch Eigenheime, Zuzügler-Häuser + Ausbau der Eigenheime). Eine Regel für Neubau UND Ausbau.
// Bewohner zahlen ihren Teil wie bisher. Die übliche Förderung der Stadt (Ausbau: Rest über dem Eigenanteil von 40 %; Bauantrag ohne Sparkasse: Zuschuss)
// zahlt das Rathaus still mit, solange danach noch genug in der Kasse bleibt (mind. 1.000 G und das Doppelte des Betrags) – sonst kommt der Brief wie bisher.
// Immer per Brief: Milo (Kapitel), Tutorial, Spar-Pläne/Gegenangebote.
// Still = kein Brief, kein Ton, kein Dialog; Kosten trägt der Bewohner wie bisher; eine Zeile im Stapel (Hinspringen). Takt bleibt gleich.
// Ab 150 Einwohnern einmal ein PS im Antrag-Brief (S.bauA.autoTipp).
const AUTO_TIPP = 150;
const AT = {
  titel: L('Anträge der Bewohner', 'Residents’ requests'), knopf: L('Anträge', 'Requests'),
  m0: L('Immer fragen', 'Always ask'), m0d: L('Jeder Antrag kommt als Brief ins Postfach. Du entscheidest.', 'Every request arrives as a letter. You decide.'),
  m1: L('Läden und Betriebe selbst genehmigen', 'Auto-approve shops and businesses'), m1d: L('Neue Läden, Betriebe und ihr Ausbau gehen still durch. Eigenheime fragen weiter.', 'New shops, businesses and their expansions go through quietly. Homes still ask.'),
  m2: L('Alles selbst genehmigen (Häuser auch)', 'Auto-approve everything (homes too)'), m2d: L('Auch Eigenheime und ihr Ausbau. Im Stapel steht nur eine Zeile.', 'Homes and their expansions too. You just get a line in the news.'),
  k0: L('fragen', 'ask'), k1: L('Läden selbst', 'shops auto'), k2: L('alles selbst', 'all auto'),
  note: L('Die Bewohner zahlen ihren Teil wie bisher. Die übliche Förderung der Stadt zahlt das Rathaus mit, solange genug in der Kasse bleibt – sonst kommt ein Brief. Gilt ab dem nächsten Antrag.', 'Residents pay their share as before. The town hall adds the usual town grant as long as enough stays in the treasury – otherwise a letter comes. Applies from the next request on.'),
  zurueck: L('Zurück zum Postfach', 'Back to the mailbox'),
  tipp: L('PS vom Rathaus: Du kannst Anträge auch selbst genehmigen lassen – im Postfach unter „Anträge“.', 'PS from the town hall: you can have requests approved automatically – in the mailbox under “Requests”.'),
  nL: L('Genehmigt: {b} von {n}{v}{z}', 'Approved: {b} by {n}{v}{z}'), nH: L('Genehmigt: Eigenheim ({b}) von {n}{v}{z}', 'Approved: new home ({b}) for {n}{v}{z}'), nZ: L(' · Stadt: {g} G', ' · town: {g} G'),
  nP: L('Genehmigt: {n} übernimmt {b}{v}', 'Approved: {n} takes over {b}{v}'), nA: L('Genehmigt: Ausbau zu „{b}“ von {n}{v}{z}', 'Approved: expansion to “{b}” by {n}{v}{z}'),
};
const autoM = () => { if (selbst()) return 2; /* 50 */ const B = st(); return B ? clamp(B.auto | 0, 0, 2) : 0; };
const autoStufe = art => (art === 'haus' ? 2 : art === 'laden' || art === 'pacht' || art === 'gruender' || art === 'invest' ? 1 : 9);   // milo & Unbekanntes: nie still
function autoPasst(rec) { const m = autoM(); if (!m || !rec || autoStufe(rec.art) > m || tutorial()) return false;
  if (rec.art === 'pacht') return true; if (rec.angebot != null || rec.spart) return false; const g = geldJetzt(rec); return g.fehl <= 0 && (g.zusch <= 0 || autoKasse(g.zusch)) && gueltig(rec); }
const autoKasse = g => { const s = S(); return !!s && s.gold - g >= Math.max(CFG.autoRest, g * 2); };   // Förderung still nur mit Polster in der Kasse
function autoTry(rec, it) {
  if (G().ghost || G().tool || modus) return false; rec.auto = 1; rec.autoZ = rec.art === 'pacht' ? 0 : geldJetzt(rec).zusch; let ok = false; try { ok = ja(rec); } catch (e) { console.warn('32-AUTO', e); ok = false; }
  if (ok) { if (it) { it.done = 1; it.read = 1; } autoZ('ok'); return true; }
  if (st().offen !== rec) { if (it) { it.done = 1; it.read = 1; } return true; }   // still eingepackt (Laden nicht mehr leer o. ä.) – kein Brief
  delete rec.auto; autoZ('brief'); return false; }   // ging nicht → ganz normal als Brief
const autoZ = k => { const B = st(); if (!B) return; const z = B.autoN || (B.autoN = {}); z[k] = (z[k] || 0) + 1; };
function viertelVon(b) { const V = W.VIERTEL; if (!V || !b) return ''; try { const v = V.of(b.id); if (v && v.name) return v.name; let best = null, bd = 7;
  for (const o of S().b) { const d = Math.abs(o.x - b.x) + Math.abs(o.y - b.y); if (d >= bd || o === b) continue; const w = V.of(o.id); if (w && w.name) { best = w.name; bd = d; } } return best || ''; } catch (e) { return ''; } }
function autoZeile(key, k, nm, bn, b, pid, zg) {   // bn: { de, en }, zg: Anteil der Stadt (G)
  const v = viertelVon(b), mk = l => fill(AT[k][l], { n: nm, b: bn[l], v: v ? ' – ' + v : '', z: zg > 0 ? fill(AT.nZ[l], { g: Math.round(zg).toLocaleString(l === 'en' ? 'en-US' : 'de-DE') }) : '' }); let x, y;
  if (b) { try { const d = SIM().DB(b); x = (b.x + d.w / 2) * 16; y = (b.y + d.h / 2) * 16; } catch (e) { x = undefined; } }
  try { W.NEWS && W.NEWS.add({ k: key, cat: 'lage', ic: 'haus', col: 'gruen', t: { de: mk('de'), en: mk('en') }, x, y, who: pid ? [pid] : undefined }); } catch (e) { /* egal */ } }
function autoNews(rec, b) { const p = pById(rec.pid); if (!p) return; const k = rec.art === 'pacht' ? 'nP' : rec.art === 'haus' && !(selbst() && !eigner(rec.t)) ? 'nH' : 'nL';
  autoZeile('bauAuto' + rec.id, k, pname(p), { de: nameB(rec.t, 'de'), en: nameB(rec.t, 'en') }, b || bById(rec.bid), p.id, rec.autoZ || 0); }
// Ausbau-Antrag (sim.js antragDay // 32-AUTO): gleich nach dem Posten still annehmen, wenn die Regel passt (mit der üblichen Förderung, wenn die Kasse reicht)
function autoAusbau(it, b) {
  const m = autoM(); if (!m || !it || !b || it.done || tutorial()) return false; if ((b.betrieb === 'pacht' ? 1 : 2) > m) return false;
  let c = null; try { c = SIM().antragChoices(it); } catch (e) { c = null; } const ok = c && (c.find(x => x.id === 'ok') || c.find(x => x.id === 'foerder')); if (!ok) return false; const zg = ok.id === 'foerder' ? (it.need || Math.round((it.cost || 0) * 0.3 / 10) * 10) : 0; if (zg && !autoKasse(zg)) return false;
  const lv0 = b.lv || 1; try { ok.run(); } catch (e) { console.warn('32-AUTO ausbau', e); } if (!it.done || (b.lv || 1) <= lv0) { autoZ('brief'); return false; }
  it.read = 1; autoZ('aus'); const p = pById(it.pid), kk = 's_b_' + b.t + '_' + b.lv, nb = l => { const v = i18n(kk, l); return v === kk ? nameB(b.t, l) : v; };
  autoZeile('bauAutoA' + it.id, 'nA', it.who || (p ? pname(p) : ''), { de: nb('de'), en: nb('en') }, b, p ? p.id : 0, zg); return true; }
// Pixel-Symbole (gezeichnet, einmal je Art): Brief / Stempel mit Laden-Markise / Stempel mit Haus
const AICO = {};
function autoIco(m) { if (AICO[m]) return AICO[m]; const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16; const c = cv.getContext('2d'), r = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  if (m === 0) { r(1, 4, 14, 10, '#6b3a12'); r(2, 5, 12, 8, '#fff3d2'); for (let i = 0; i < 6; i++) { r(2 + i, 5 + i * 0.66 | 0, 1, 1, '#b07a3a'); r(13 - i, 5 + i * 0.66 | 0, 1, 1, '#b07a3a'); } r(7, 9, 2, 2, '#c0392b'); r(2, 12, 12, 1, '#e4cfa0'); }
  else { r(4, 1, 8, 1, '#5a2e0e'); r(3, 2, 10, 1, '#5a2e0e'); r(2, 3, 12, 10, '#5a2e0e'); r(3, 13, 10, 1, '#5a2e0e'); r(4, 14, 8, 1, '#5a2e0e');   // runder Stempel
    r(4, 2, 8, 1, '#3f9b4a'); r(3, 3, 10, 10, '#3f9b4a'); r(4, 13, 8, 1, '#3f9b4a'); r(4, 3, 8, 10, '#5fc06a'); r(5, 2, 6, 1, '#8ee08f');
    if (m === 1) { r(5, 5, 6, 2, '#fff3d2'); r(5, 5, 1, 2, '#d8402a'); r(7, 5, 1, 2, '#d8402a'); r(9, 5, 1, 2, '#d8402a'); r(5, 7, 6, 4, '#f4e7c4'); r(6, 8, 2, 3, '#6b3a12'); r(9, 8, 1, 1, '#8fd0ff'); }
    else { r(7, 4, 2, 1, '#fff3d2'); r(6, 5, 4, 1, '#fff3d2'); r(5, 6, 6, 1, '#fff3d2'); r(5, 7, 6, 4, '#f4e7c4'); r(7, 8, 2, 3, '#6b3a12'); r(9, 8, 1, 1, '#8fd0ff'); r(6, 8, 1, 1, '#8fd0ff'); }
    r(11, 10, 3, 3, '#fff3d2'); r(12, 11, 1, 1, '#3f9b4a'); }   // kleiner Haken unten rechts
  return (AICO[m] = cv.toDataURL()); }
function autoCss() { if (document.getElementById('kba-auto-css')) return; const s = document.createElement('style'); s.id = 'kba-auto-css';
  s.textContent = '.kp-zr{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}.kp-zr>button{flex:1 1 140px;min-width:0;min-height:40px;padding:2px 8px;white-space:normal;line-height:1.1}'
    + '.kp-ba{display:flex!important;align-items:center;justify-content:center;gap:6px}.kp-ba img,.kba-o img{width:24px;height:24px;image-rendering:pixelated;flex:0 0 auto}'
    + '#sheet .kz-o.kba-o{flex-direction:row;align-items:center;gap:9px}.kba-o span{display:flex;flex-direction:column;gap:1px;min-width:0}.kba-o b,.kba-o small{overflow-wrap:anywhere}'
    + '#sheet .kba-wahl{margin-top:16px}.kba-wahl .kba-zr{margin-top:4px;align-self:stretch}@media (max-height:480px) and (min-width:640px){.kba-wahl{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}.kba-wahl p,.kba-wahl .kba-zr{grid-column:1/4;margin:0}}';
  document.head.appendChild(s); }
const esc2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function autoKnopf() { if (!st()) return ''; autoCss(); const m = autoM(); return '<button class="ghost kp-ba" data-baauto="1"><img src="' + autoIco(m) + '" alt=""><span>' + esc2(tx(AT.knopf) + ': ' + tx(AT['k' + m])) + '</span></button>'; }
function autoWahl() {
  const U = W.ui; if (!U || !U._sheet || !st()) return false; autoCss(); const m = autoM(), t0 = performance.now(), early = ev => ev && ev.isTrusted && performance.now() - t0 < 400;
  const opt = k => '<button class="kz-o kba-o' + (m === k ? ' on' : '') + '" data-bam="' + k + '" aria-pressed="' + (m === k) + '"><img src="' + autoIco(k) + '" alt=""><span><b>' + esc2(tx(AT['m' + k])) + '</b><small>' + esc2(tx(AT['m' + k + 'd'])) + '</small></span></button>';
  U._sheet('baauto', '<h2>' + esc2(tx(AT.titel)) + '</h2><div class="body kzp kba-wahl">' + opt(0) + opt(1) + opt(2) + '<p class="mut sm">' + esc2(tx(AT.note)) + '</p><button class="ghost kba-zr" data-baback="1">' + esc2(tx(AT.zurueck)) + '</button></div>', null, 'kfit kpost');
  for (const b of document.querySelectorAll('#sheet [data-bam]')) b.onclick = ev => { if (early(ev)) return; setAuto(+b.dataset.bam); ton('klick'); autoWahl(); };
  for (const b of document.querySelectorAll('#sheet [data-baback]')) b.onclick = ev => { if (early(ev)) return; try { U.post('post', 0); } catch (e) { /* egal */ } };
  return true; }
function setAuto(v) { const B = st(); if (!B) return 0; B.auto = clamp(v | 0, 0, 2); try { G().debug.stat('bauAuto' + B.auto); } catch (e) { /* egal */ } try { G().save && G().save(); } catch (e) { /* egal */ } return B.auto; }

// ---------- Öffentliche Schnittstelle ----------
const BAUANTRAG = {
  CFG, TXT,
  tick, lies, anteil, zahle, gebaut, draw, drawOv, welt, figuren, tapAt, tapOv /* 31-WUNSCH2 */, wunsch,
  drehe,   // 28-EIGEN
  get plaetze() { const B = st(); return B && B.pl ? JSON.parse(JSON.stringify(B.pl)) : {}; }, planOeffne, planTakt() { plSig = ''; planTakt(); },   // 28-BAUPLATZ (Test)
  gruenderSuchen, gruenderStatus, GRTXT: () => ({ suchen: tx(TXT.grSuchen), gesucht: tx(TXT.grGesucht) }),   // GRUENDER (ui.js Lieferkette)
  get vorschau() { return vorschau(); }, wohnHinweis: p => { try { return wohnHinweis(p); } catch (e) { return ''; } }, get weltAn() { try { const B = st(); return !!(B && B.offen) || !!(B && B.pl && Object.keys(B.pl).length) || miloListe().length > 0;   /* 28-BAUPLATZ */ } catch (e) { return false; } },
  erlaubt: tp => !!(modus && modus.rec.t === tp && modus.rec.art === 'milo'),   // MILO: Kapitel-Laden auch vor der nötigen Stadtstufe
  get offen() { const B = st(); return B ? B.offen : null; },
  belegt() { const B = st(); return !!(B && (B.offen || wartet || job)); },
  heute() { const B = st(); return !!(B && B.last === day()); },
  ausbauOk() { const B = st(); return !B || B.last !== day(); }, ausbauGepostet() { const B = st(); if (B) B.ausbauD = day(); },
  sperreGebiet(id, an) { const B = st(); if (!B) return; if (an) B.sperre[id] = 1; else delete B.sperre[id]; },
  get modus() { return modus; }, get ansicht() { return ansicht; },
  get auto() { return autoM(); }, set auto(v) { setAuto(v); }, autoAusbau: (it, b) => { try { return autoAusbau(it, b); } catch (e) { console.warn('32-AUTO', e); return false; } }, autoKnopf, autoWahl, AT, get autoN() { const B = st(); return B && B.autoN ? Object.assign({}, B.autoN) : {}; },   // 32-AUTO
  // Test/Dev
  zwinge(o) { const B = st(); if (!B || B.offen || job) return false; const c = o && o.p ? o : kandidat(); if (!c) return false; if (c.art === 'pacht') { poste(c, null); return true; } wartet = c; suche(c, best => { wartet = best ? { c, best } : null; }); return true; },
  angebot: a => st().offen && angebot(st().offen, a), sparTag: () => st().offen && st().offen.spart && sparTag(st().offen),
  zeige: () => { const B = st(); if (B && B.offen) zeige(B.offen); }, ende, ja: () => st().offen && ja(st().offen), nein: () => st().offen && nein(st().offen), schieben: () => st().offen && schieben(st().offen),
  zuzugListe, zuzugDiag() { const B = st(); return { zw: B && B.zw, kand: (() => { const c = zuzugKandidat(); return c ? { pid: c.p.id, t: c.t, zz: c.zz } : null; })() }; },   // ZUZUGBAU
  diag() { const c = kandidat(); return { sperre: sperreJetzt(), letzte: diagW, typen: ladenTypen(), kandidat: c ? { pid: c.p.id, t: c.t, art: c.art } : null, tutorial: tutorial(), kapitel: kapitel() }; },
  takt(n) { eigenTakt = 1; sofort = 1; try { for (let i = 0; i < (n || 2); i++) tick(); } finally { sofort = 0; } return BAUANTRAG.belegt(); },   /* LW3-0: Test-Takt für den Lebenslauf-Bot */
  get job() { return job ? { phase: job.phase, n: job.n, ok: job.ok.length, schritte: job.schritte } : null; }, get letzteSuche() { return letzte; },
  _r: { strassenFeld, verboten, bauland, lagen, lagenVon, eimer, geld, sperre, roadN, schildName, twd },
};
if (typeof module !== 'undefined' && module.exports) module.exports = BAUANTRAG;
else { root.BAUANTRAG = BAUANTRAG; setInterval(() => { if (eigenTakt) return; /* LW3-0 */ try { tick(); } catch (e) { console.warn('BAUANTRAG', e); } }, 400); }
})(typeof window !== 'undefined' ? window : globalThis);
