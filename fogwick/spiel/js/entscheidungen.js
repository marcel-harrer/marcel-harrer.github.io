// Fogwick 1985 – Entscheidungen & Proteste, Welle 1 (window.ENTSCH). Grundkonzept Punkt 44, Spez. work57/Entscheidungen.md.
// Daten: js/entscheidungen-katalog.js (window.ENTSCHEID_KATALOG, 30 Fälle). Dieses Modul spielt davon WELLE1 (10 Fälle).
// Ablauf: Anlass aus echten Spieldaten → unsichtbares Ärger-Konto → Murren (eine Stapel-Zeile) → Brief im Rathaus-Postfach mit
// Porträt, Warum-Zeilen und 2–3 Antworten → Folge in der Welt (Gebäude, Miete, Laune echter Leute, Ruf, Ansehen, Geld, Versprechen
// auf Rosies Brett) → Rückmeldung 2–4 Tage später. Stille Antwort = Ida, nie Geld.
// Nie unterbrechen: Brief nur über Postfach + NEWS (Meldungs-Bremse); Frist läuft nicht, solange ein Fenster/Bau-Modus offen ist
// oder das Rathaus geschlossen ist (ENTSCH.zu). Geschenk-Bauten warten, bis der Spieler nicht baut.
// Leistung: Tagesarbeit in Häppchen (ein Analyse-Schritt je 0,4 s), Takt sonst O(offene Fälle).
// Speicher: nur S.ent (wird mit S gespeichert). Alter Spielstand: S.ent still anlegen, 6 Tage Schonzeit.
// Kern ohne DOM: alles Spiel-Spezifische steckt in env (Browser: spielEnv(), Node-Tests: eigene Attrappe).
(function (root) {
'use strict';

// ---------- Feste Werte ----------
const WELLE1 = ['spielplatz', 'laermListe', 'miete', 'schulweg', 'viertelFest', 'leerstand', 'stiftung', 'trailer', 'sterne', 'rauch'];
const CFG = {
  frist: 3,            // einheitlich für alle Fälle der Welle 1 (Tage, nur laufende Spielzeit)
  abstand: 3,          // Tage zwischen zwei neuen Fällen
  ruheThema: 12,       // Tage Ruhe im selben Thema nach einer Entscheidung
  offenMax: 2, offenDemo: 1, slots: 3,   // eigene offene Briefe · in der Demo · alle Frist-Anträge zusammen (mit Stadtleben)
  wortMax: 2, schon: 6, murren: 25, brief: 50, abbau: 3, zuwachs: 14,
  nach: [2, 4],        // Rückmeldung nach 2–4 Tagen
  coolMin: 24,         // derselbe Fall frühestens nach 24 Tagen wieder (Abwechslung; Katalog-cool 12 war zu oft)
  kasseDeckel: 0.08, gruppeMax: 40, rufTage: 12, geschenkTage: 5, logMax: 40,
};
const KOST = { k: 0.6, m: 1.5, g: 3 };
const NACHT = { wirtshaus: 3, disco: 4, spielhalle: 3, bowling: 3 };          // Lärm-Ring nachts (Felder um die Mitte)
const GRUEN_T = ['baum', 'pine', 'bush', 'flowers'];
const VIERTEL_R = 7;                                                           // Ersatz-Nachbarschaft, wenn VIERTEL fehlt

// ---------- Texte (DE / US-EN) ----------
const L = (de, en) => ({ de, en });
const TXT = {
  warum: L('Warum: ', 'Why: '), frist: L('Antwort binnen {n} Tagen. Ohne Antwort: ', 'Please answer within {n} days. Without an answer: '),
  frist1: L('Antwort bis morgen. Ohne Antwort: ', 'Please answer by tomorrow. Without an answer: '), heute: L('Nur noch heute! Ohne Antwort: ', 'Today is the last day! Without an answer: '),
  spaeter: L('Später', 'Later'), entschieden: L('entschieden', 'decided'), nochN: L('noch {n} Tage', '{n} days left'), noch1: L('noch 1 Tag', '1 day left'), nochH: L('noch {n} Std.', '{n} h left'),
  newsNeu: L('Antrag im Rathaus: ', 'Request at the town hall: '), card: L('Neuer Antrag im Rathaus-Postfach: {t} (Frist {n} Tage)', 'New request in the town hall mailbox: {t} ({n} days to decide)'),
  still: L('Ohne Antwort: ', 'No answer: '), ent: L('Entschieden: ', 'Decided: '), abgelaufen: L('Frist abgelaufen: ', 'Deadline passed: '),
  signiert: L('Unterschrieben: {g}', 'Signed: {g}'), namen: L('Auf der Liste stehen {n} Namen.', 'The petition has {n} names on it.'),
  zuAn: L('Rathaus geschlossen. Neue Anträge warten, bis du wieder öffnest.', 'Town hall closed. New requests will wait until you open again.'),
  zuAus: L('Rathaus wieder offen.', 'Town hall open again.'), zuKnopfZu: L('Rathaus schließen', 'Close town hall'), zuKnopfAuf: L('Rathaus öffnen', 'Open town hall'), zu: L('Rathaus geschlossen', 'Town hall closed'),
  buerger: L('Bürger', 'Resident'), ida: L('Ida, Rathaus', 'Ida, Town Hall'),
  wortT: L('Wort gehalten: {t}', 'Promise kept: {t}'), wortL: L('{f} bedankt sich: „Du hast Wort gehalten.“', '{f} says thanks: “You kept your word.”'),
  bruchT: L('Versprechen gebrochen: {t}', 'Promise broken: {t}'), bruchL: L('{f} ist enttäuscht. Im Rathaus wird es still.', '{f} is disappointed. It gets very quiet at the town hall.'),
  l_ent: L('Bürger-Entscheidungen', 'Town decisions'), l_ruhe: L('Nachtruhe (weniger Umsatz)', 'Quiet hours (lower sales)'),
  ort_nah: L('{b} und Umgebung', 'the neighborhood around {b}'), ort_wagen: L('der Trailerpark', 'the trailer park'),
};
// Murren (Stufe 1): eine Zeile im Stapel, kein Toast
const MURREN = {
  spielplatz: L('In {ort} fragen die Kinder nach einem Spielplatz.', 'Kids in {ort} keep asking about a playground.'),
  laermListe: L('Rund um {ort} wird über den Lärm gemurrt.', 'There’s grumbling about the noise around {ort}.'),
  miete: L('In {ort} wird über die Miete gemurrt.', 'There’s grumbling about the rent in {ort}.'),
  schulweg: L('Vor der Schule schütteln Eltern den Kopf über die Straße.', 'Parents outside the school shake their heads at the road.'),
  leerstand: L('Vor {ort} wird über das leere Schaufenster geredet.', 'People are talking about the empty window at {ort}.'),
  trailer: L('Am Trailerpark sucht man abends mit der Taschenlampe den Weg.', 'At the trailer park, people find their way home by flashlight.'),
  sterne: L('Am Friedhof sagt jemand, man sehe keine Sterne mehr.', 'Someone by the graveyard says you can’t see the stars anymore.'),
  rauch: L('Rund um {ort} wird über graue Wäsche gemurrt.', 'There’s grumbling about gray laundry around {ort}.'),
};
// Rückmeldung 2–4 Tage nach der Entscheidung (je Antwort; „still“ = ohne Antwort, falls die stille Antwort keine sichtbare Option ist)
const NACH = {
  spielplatz: { park: L('Die Kinder aus {ort} haben schon einen Platz für die Rutsche ausgesucht.', 'The kids from {ort} have already picked a spot for the slide.'),
    schaukel: L('{f} schaukelt jeden Nachmittag so hoch, dass man es bis zur Hauptstraße quietschen hört.', '{f} swings so high every afternoon you can hear the squeak all the way to Main Street.'),
    spaeter: L('Im Wendehammer ist jetzt mit Kreide ein Spielplatz aufgemalt. Mit Schaukel.', 'Someone chalked a playground onto the cul-de-sac. Swing included.'),
    still: L('Der Reifen im Baum hat schon einen Namen: „Big Wheel“.', 'The tire in the tree already has a name: “Big Wheel.”') },
  laermListe: { ruhe22: L('Seit der Nachtruhe schlafen die Kinder rund um {ort} wieder durch.', 'Since quiet hours began, the kids around {ort} sleep through the night again.'),
    gruen: L('Die Nachbarn von {ort} fragen schon, wann die Bäume kommen.', 'The neighbors of {ort} are already asking when the trees are coming.'),
    laut: L('Bei {ort} wird weiter gefeiert. Nebenan klebt der erste Ohrstöpsel-Vorrat am Kühlschrank.', 'The party goes on at {ort}. Next door, a stash of earplugs is taped to the fridge.'),
    still: L('Die Teppiche bei {ort} schlucken den Bass. Fast.', 'The carpets at {ort} soak up the bass. Almost.') },
  miete: { senken: L('In {ort} ist wieder Geld für Kino am Samstag da.', 'Folks in {ort} can afford Saturday at the movies again.'),
    staffel: L('In {ort} hat man nachgerechnet: Mit der zweiten Hälfte reicht es.', '{ort} has done the math: with the second half, it will stretch.'),
    bleibt: L('In {ort} hängen die ersten Zettel „Suche kleinere Wohnung“.', 'The first “Looking for a smaller place” notes are up in {ort}.') },
  schulweg: { zebra: L('Der Schülerlotse grüßt jeden Morgen mit der Kelle. Die Kinder grüßen zurück.', 'The crossing guard salutes with the stop paddle every morning. The kids salute back.'),
    licht: L('Die Eltern haben dein Versprechen an die Pinnwand der Schule gehängt.', 'The parents pinned your promise to the school bulletin board.'),
    aufpassen: L('Die Eltern bringen ihre Kinder jetzt selbst über die Straße. Jeden Morgen.', 'Parents now walk their kids across the road themselves. Every morning.'),
    still: L('Die zwei Väter an der Straße haben Verstärkung: eine Oma mit Regenschirm.', 'The two dads at the road have backup now: a grandma with an umbrella.') },
  viertelFest: { ja: L('Vom Straßenfest in {ort} redet man noch immer. Vor allem vom Kartoffelsalat.', '{ort} is still talking about the street party. Mostly about the potato salad.'),
    lampions: L('Ein paar Lampions hängen in {ort} immer noch. Keiner will sie abnehmen.', 'A few lanterns are still hanging in {ort}. Nobody wants to take them down.'),
    park: L('Das Fest im Park war schön. Die Tische in der Garage warten aufs nächste Jahr.', 'The party in the park was lovely. The tables in the garage are waiting for next year.') },
  leerstand: { probe: L('Aus dem alten Laden kommt jeden Nachmittag Musik. Sie wird besser.', 'Music drifts out of the old shop every afternoon. It’s getting better.'),
    paechter: L('Hinter dem Schild „Opening Soon“ wird gestrichen und geräumt.', 'Behind the “Opening Soon” sign, someone is painting and sorting.'),
    warten: L('Die Band sucht weiter einen Keller. Die Fenster von {ort} bleiben staubig.', 'The band is still looking for a basement. The windows at {ort} stay dusty.'),
    still: L('In Hugos Scheune geben inzwischen die Kühe den Takt vor.', 'In Hugo’s barn, the cows keep the beat now.') },
  stiftung: { brunnen: L('Am neuen Brunnen trifft man sich jetzt zum Plaudern.', 'People meet at the new fountain to chat now.'),
    stipendium: L('In der Schule wird gemunkelt, wer das erste Stipendium bekommt.', 'At school, everyone is whispering about who will get the first scholarship.'),
    baenke: L('Auf den neuen Bänken sitzt man gern. Ein Schildchen ist schon ganz blank gerieben.', 'The new benches are popular. One little plaque is already rubbed shiny.') },
  trailer: { sofort: L('Am Trailerpark sitzt man abends draußen und winkt den Spaziergängern.', 'At the trailer park, folks sit outside in the evening and wave to people walking by.'),
    licht: L('Am Trailerpark sind die Plätze für die Laternen schon mit Steinen markiert.', 'At the trailer park, the spots for the lamps are already marked with stones.'),
    spaeter: L('Am Trailerpark geht man im Dunkeln jetzt zu zweit heim.', 'At the trailer park, people walk home in pairs after dark now.'),
    still: L('Die Lichterketten am Trailerpark sieht man jetzt bis zum Hang.', 'You can see the trailer park’s string lights all the way from the hill.') },
  sterne: { friedhof: L('{f} hat am Friedhof die ersten Sternschnuppen gezählt. Elf.', '{f} counted the first shooting stars by the graveyard. Eleven.'),
    alle: L('Nachts liegt Fogwick jetzt im Sternenlicht. Wer spät heimgeht, nimmt eine Taschenlampe mit.', 'At night Fogwick lies under starlight now. Anyone heading home late brings a flashlight.'),
    hell: L('Am Friedhof brennen die Laternen weiter. {f} geht zum Sternegucken jetzt auf den Hügel.', 'The graveyard lamps keep burning. {f} climbs the hill to watch the stars now.'),
    still: L('Zwei dunkle Lampen am Friedhofstor. Mehr Sterne als gedacht.', 'Two dark lamps at the graveyard gate. More stars than anyone expected.') },
  rauch: { filter: L('Die Wäsche bei {ort} bleibt weiß. {f} hat extra nachgesehen.', 'The laundry near {ort} stays white. {f} checked twice.'),
    gruen: L('Rund um {ort} warten die Gärten auf die versprochenen Bäume.', 'Around {ort}, the gardens are waiting for the promised trees.'),
    arbeit: L('Bei {ort} kommt die Wäsche jetzt rein, sobald der Wind dreht.', 'Near {ort}, the laundry comes inside as soon as the wind turns.'),
    still: L('Bei {ort} wird erst angeheizt, wenn die Wäsche drin ist. Man grüßt sich wieder.', 'At {ort} they wait until the laundry is in before firing up. People say hello again.') },
};
// Gruppe, aus der die Petition kommt (nur wenn die Gruppe in der Stadt aktiv ist und Mitglieder hat)
const GRUPPE = { spielplatz: 'pixelbande', leerstand: 'neonclique', sterne: 'nachtkreis' };

// ---------- Hilfen ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
let env = null, K = null, lastT = null, job = [], jobDay = -1, wortI = 0, snap = { sig: {}, ctx: {} }, fxVer = 0;
const kat = () => { if (K) return K; K = root.ENTSCHEID_KATALOG || null; if (!K && typeof require === 'function') { try { K = require('./entscheidungen-katalog.js'); } catch (e) { K = null; } } return K; };
const fall = id => { const k = kat(); return k ? k.byId(id) : null; };
const brief = f => f && f.antrag && f.antrag.brief;
const lang = () => (env && env.lang && env.lang() === 'en') ? 'en' : 'de';
const tx = s => s == null ? '' : typeof s === 'string' ? s : (s[lang()] != null ? s[lang()] : s.de);
const rep = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => o && o[k] != null ? o[k] : m);
function fill(s, rec) { const c = Object.assign({ n: '' }, rec ? rec.ctx : null); if (rec && rec.preis != null) c.g = rec.preis; let r = rep(tx(s), c); r = env && env.pname ? env.pname(r) : r.split(', {name}').join('').split('{name}').join(''); return r; }
const st = () => { const S = env && env.S(); if (!S) return null; if (!S.ent || typeof S.ent !== 'object') S.ent = neu(S); return mig(S.ent, S); };
function neu(S) { const d = S.day | 0; return { v: 1, k: {}, ruhe: {}, cd: {}, last: -99, offen: [], wort: [], nach: [], plan: [], log: [], mur: {}, ruf: {}, regel: {}, warte: null, zu: 0, leer: {}, gid: [], schon: d + CFG.schon, gute: 0 }; }
function mig(E, S) { const z = neu(S); for (const k in z) if (E[k] == null) E[k] = z[k]; if (E.v !== 1) E.v = 1; return E; }
const tagF = () => env.tagF();
const day = () => Math.floor(tagF());
const R = () => env.rnd ? env.rnd() : Math.random();
const people = () => env.leute() || [];
const pById = id => { if (!id) return null; for (const p of people()) if (p.id === id) return p; return null; };
const bById = id => { if (!id) return null; for (const b of env.gebaeude()) if (b.id === id) return b; return null; };
const D = t => env.def(t) || {};
const ctr = b => { const d = env.dim(b); return [b.x + d.w / 2, b.y + d.h / 2]; };
const dist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const offen = b => b && !b.closed && b.betrieb !== 'leer';
const erwachsen = p => (p.age || 30) >= 18 && p.st !== 'away';
const kind = p => (p.age || 30) < 13;
const homesOf = () => env.gebaeude().filter(b => D(b.t).cap && !b.closed);
function bewohner(bids) { const s = new Set(bids), out = []; for (const p of people()) if (s.has(p.home) && p.st !== 'away') out.push(p); return out; }
const pick = a => a.length ? a[Math.floor(R() * a.length)] : null;
function sprecher(list, gr) {   // echte Person: Mitglied der Gruppe zuerst, sonst gesellig, nie eine Hauptfigur (außer ausdrücklich)
  const L1 = list.filter(p => p.st !== 'away' && !p.key && !p.main); if (!L1.length) return null;
  const g = gr ? L1.filter(p => p.group === gr || p.group2 === gr) : []; if (g.length) return pick(g);
  const s = L1.slice().sort((a, b) => ((b.stats && b.stats.gesellig) || 0) - ((a.stats && a.stats.gesellig) || 0)); return pick(s.slice(0, Math.max(1, Math.ceil(s.length / 3))));
}
function viertelOf(b) { const v = env.viertel ? env.viertel(b) : null; if (v && v.buildings && v.buildings.length) return { name: v.name, bids: v.buildings.slice() };
  const cell = q => Math.floor(q[0] / VIERTEL_R / 2) + ',' + Math.floor(q[1] / VIERTEL_R / 2), k = cell(ctr(b)), hs = homesOf().filter(h => cell(ctr(h)) === k).sort((x, y) => x.id - y.id);   // Ersatz: festes Raster 14×14
  return { name: rep(tx(TXT.ort_nah), { b: env.name(hs[0] || b) }), bids: hs.map(h => h.id) }; }
const gruppeAktiv = id => id && env.gruppe && env.gruppe(id) ? env.gruppe(id) : null;

// ---------- Anlässe aus echten Spieldaten (je ein Häppchen) ----------
// Jeder Schritt füllt snap.sig (Signale für den Katalog, Spez. 2) und snap.ctx[fall] (Ort, Zahl, Sprecher, Betroffene).
const SCHRITTE = [
  function kinder() {   // 207: Kinder ohne Park / Spielplatz in der Nähe
    const parks = (env.parks ? env.parks() : []).filter(p => p.n >= 4).map(p => p.m).concat(env.gebaeude().filter(b => b.t === 'spielplatz' && !b.closed).map(ctr));
    const H = new Map(homesOf().map(h => [h.id, h])), far = [];
    for (const p of people()) { if ((p.age || 30) < 4 || (p.age || 30) > 12 || p.st === 'away') continue; const h = H.get(p.home); if (!h) continue; const c = ctr(h); if (!parks.some(q => dist(q, c) <= 12)) far.push([p, h]); }
    snap.sig['kinder.ohnePark'] = far.length; snap.sig.kinder = people().filter(p => (p.age || 30) >= 6 && (p.age || 30) <= 12).length;
    if (far.length < 5) return; const cnt = new Map(); for (const [, h] of far) { const v = viertelOf(h); const k = v.name; cnt.set(k, (cnt.get(k) || { v, n: 0, h })); cnt.get(k).n++; }
    const best = [...cnt.values()].sort((a, b) => b.n - a.n)[0], kids = far.filter(x => viertelOf(x[1]).name === best.v.name).map(x => x[0]).filter(p => (p.age || 0) >= 7);
    const a = sprecher(kids.length ? kids : far.map(x => x[0]), GRUPPE.spielplatz);
    snap.ctx.spielplatz = { a, ort: best.v.name, zahl: best.n, anchor: ctr(best.h), homes: best.v.bids, vb: best.v.bids };
  },
  function laerm() {   // 203: Wohnhäuser nachts im Lärm-Ring eines Lokals
    let best = null; const E = st();
    for (const b of env.gebaeude()) { const r = NACHT[b.t]; if (!r || !offen(b) || (E.regel.ruhe22 && E.regel.ruhe22[b.id])) continue; const c = ctr(b);
      const hs = homesOf().filter(h => dist(ctr(h), c) <= r + 1 && h.id !== b.id); if (!best || hs.length > best.hs.length) best = { b, hs }; }
    snap.sig['laerm.nachtHaeuser'] = best ? best.hs.length : 0; if (!best || best.hs.length < 4) return;
    const lb = bewohner(best.hs.map(h => h.id)).filter(erwachsen);
    snap.ctx.laermListe = { a: sprecher(lb), ort: env.name(best.b), zahl: best.hs.length, namen: lb.length, anchor: ctr(best.b), bid: best.b.id, homes: best.hs.map(h => h.id) };
  },
  function miete() {   // 206: Haushalte mit Miet-Ärger (sim.js rentUnmut → b.unmutD), gebündelt je Viertel
    const hs = homesOf().filter(h => (h.unmutD || 0) > 0 && (h.mf || 1) > 1.01); snap.sig['miete.haushalteAerger'] = hs.length; if (hs.length < 3) return;
    const g = new Map(); for (const h of hs) { const v = viertelOf(h); if (!g.has(v.name)) g.set(v.name, { v, hs: [] }); g.get(v.name).hs.push(h); }
    const best = [...g.values()].sort((a, b) => b.hs.length - a.hs.length)[0]; if (best.hs.length < 3) { snap.sig['miete.haushalteAerger'] = best.hs.length; return; }
    const lb = bewohner(best.hs.map(h => h.id)).filter(erwachsen);
    snap.ctx.miete = { a: sprecher(lb), ort: best.v.name, zahl: best.hs.length, anchor: ctr(best.hs[0]), homes: best.hs.map(h => h.id), vb: best.v.bids };
  },
  function schule() {   // 205: Schulweg ohne Licht (Annäherung an „kreuzt die Hauptstraße“: an der Schule steht keine Laterne)
    const s = env.gebaeude().find(b => b.t === 'schule' && !b.closed); snap.sig['schulweg.quertHauptstrasse'] = 0; if (!s) return;
    const c = ctr(s), lam = env.gebaeude().filter(b => b.t === 'lamp' && dist(ctr(b), c) <= 4).length; snap.sig['schulweg.quertHauptstrasse'] = lam < 2 ? 1 : 0;
    const kids = people().filter(p => (p.age || 30) >= 6 && (p.age || 30) <= 12 && p.st !== 'away'), kh = new Set(kids.map(p => p.home));
    const eltern = people().filter(p => erwachsen(p) && p.age < 60 && kh.has(p.home));
    snap.ctx.schulweg = { a: sprecher(eltern), ort: env.name(s), zahl: kids.length, anchor: c, bid: s.id, homes: [...kh] };
  },
  function viertel() {   // 216: Zusammenhalt (viele Haushalte, gute Laune) – gute Nachricht
    const seen = new Set(); let best = null;
    for (const h of homesOf()) { const v = viertelOf(h); if (seen.has(v.name)) continue; seen.add(v.name); const lb = bewohner(v.bids).filter(erwachsen); if (v.bids.length < 4 || lb.length < 6) continue;
      const m = lb.reduce((s, p) => s + (p.mood || 0), 0) / lb.length; if (m < 1.5) continue; if (!best || m > best.m) best = { v, lb, m, h }; }
    snap.sig['viertel.zusammenhalt'] = best ? 1 : 0; if (!best) return;
    snap.ctx.viertelFest = { a: sprecher(best.lb), ort: best.v.name, zahl: best.lb.length, anchor: ctr(best.h), homes: best.v.bids, vb: best.v.bids };
  },
  function leer() {   // 212: Laden steht leer (b.betrieb 'leer'), Tage selbst gezählt
    const E = st(), d = day(), now = new Set(); let best = null;
    for (const b of env.gebaeude()) { if (b.betrieb !== 'leer' || b.closed || !D(b.t).lease) continue; now.add(String(b.id)); if (E.leer[b.id] == null) E.leer[b.id] = d; const tage = d - E.leer[b.id]; if (!best || tage > best.tage) best = { b, tage }; }
    for (const k in E.leer) if (!now.has(k)) delete E.leer[k];
    const jug = people().filter(p => (p.age || 30) >= 13 && (p.age || 30) <= 19 && p.st !== 'away');
    snap.sig['leerstand.tage'] = best ? best.tage : 0; snap.sig.jugend = jug.length; if (!best) return;
    snap.ctx.leerstand = { a: sprecher(jug, GRUPPE.leerstand), ort: env.name(best.b), zahl: best.tage, anchor: ctr(best.b), bid: best.b.id, homes: [] };
  },
  function reich() {   // 215: ein wohlhabender Mensch möchte etwas zurückgeben – gute Nachricht
    const r = people().filter(p => erwachsen(p) && !p.key && !p.main && env.reich && env.reich(p)); snap.sig['wohlstand.reiche'] = r.length; if (!r.length) return;
    const a = r.sort((x, y) => (y.age || 0) - (x.age || 0))[0], rh = env.gebaeude().find(b => b.t === 'rathaus') || bById(a.home);
    snap.ctx.stiftung = { a, ort: rh ? env.name(rh) : '', anchor: rh ? ctr(rh) : [0, 0], homes: [] };
  },
  function trailer() {   // 214: Wohnwagen ohne Licht, während andere Viertel reicher werden
    const lam = env.gebaeude().filter(b => b.t === 'lamp').map(ctr), ww = homesOf().filter(h => h.t === 'wohnwagen' && !lam.some(l => dist(l, ctr(h)) <= 3));
    snap.sig['viertel.armOhneLicht'] = ww.length >= 3 ? 1 : 0; snap.sig['wohlstand.schere'] = env.schere && env.schere() ? 1 : 0; if (ww.length < 3) return;
    const c = ww.map(ctr).reduce((s, q) => [s[0] + q[0] / ww.length, s[1] + q[1] / ww.length], [0, 0]), lb = bewohner(ww.map(h => h.id)).filter(erwachsen);
    snap.ctx.trailer = { a: sprecher(lb), ort: tx(TXT.ort_wagen), zahl: ww.length, anchor: c, homes: ww.map(h => h.id), vb: ww.map(h => h.id) };
  },
  function sterne() {   // 210: viele Laternen am Friedhof (Vesper)
    const f = env.gebaeude().find(b => b.t === 'friedhof' && !b.closed); if (!f) { snap.sig['laternen.amFriedhof'] = 0; return; }
    const c = ctr(f), lam = env.gebaeude().filter(b => b.t === 'lamp' && dist(ctr(b), c) <= 5); snap.sig['laternen.amFriedhof'] = lam.length; if (lam.length < 4) return;
    const ves = people().find(p => p.first === 'Vesper' && p.st !== 'away'), gr = gruppeAktiv(GRUPPE.sterne) ? people().filter(p => p.group === GRUPPE.sterne || p.group2 === GRUPPE.sterne) : [];
    snap.ctx.sterne = { a: ves || sprecher(gr.length ? gr : people().filter(erwachsen), GRUPPE.sterne), ort: env.name(f), zahl: lam.length, anchor: c, bid: f.id, lamps: lam.map(b => b.id), homes: [] };
  },
  function rauch() {   // 204: Wohnhäuser im Abgas-Ring (BDEF fx.A: Hof, Molkerei-Hof, Tankstelle, Waschanlage)
    let best = null;
    for (const b of env.gebaeude()) { const f = D(b.t).fx; if (!f || !f.A || !offen(b) || b.filter) continue; const c = ctr(b), r = (f.r || 2) + 1;
      const hs = homesOf().filter(h => h.id !== b.id && dist(ctr(h), c) <= r); if (!best || hs.length > best.hs.length) best = { b, hs }; }
    snap.sig['rauch.wohnHaeuser'] = best ? best.hs.length : 0; if (!best || best.hs.length < 3) return;
    const lb = bewohner(best.hs.map(h => h.id)).filter(erwachsen);
    snap.ctx.rauch = { a: sprecher(lb), ort: env.name(best.b), zahl: best.hs.length, anchor: ctr(best.b), bid: best.b.id, homes: best.hs.map(h => h.id) };
  },
];

// ---------- Schnittstelle für die Katalog-Funktionen (sig, can) ----------
const H = { sig: k => +snap.sig[k] || 0, get season() { return env && env.season ? env.season() : 0; } };

// ---------- Konten, Bremse, Wahl ----------
function erlaubtFall(f, E) {
  if (!f || !brief(f)) return false; const ab = f.ab || {}, d = day();
  if (env.pop() < (ab.pop || 0) || env.kapitel() < (ab.kap || 1)) return false;
  if ((E.cd[f.id] || -1) > d) return false; if (f.thema && (E.ruhe[f.thema] || -1) > d) return false;
  if (E.offen.some(r => r.fid === f.id) || (E.warte && E.warte.fid === f.id)) return false;
  if (f.nurNach && !f.nurNach.some(x => E.regel['nach_' + x])) return false;
  let ok = false; try { ok = !!f.sig(H); } catch (e) { ok = false; } if (!ok || !snap.ctx[f.id] || !snap.ctx[f.id].a) return false;
  return true;
}
function konten() {
  const E = st(), seen = {}, lv = env.newsLevel ? env.newsLevel() : 'normal';
  for (const id of WELLE1) { const f = fall(id); if (!f || !f.thema || f.gut) continue; let s = false; try { s = !!f.sig(H) && !!snap.ctx[id]; } catch (e) { s = false; }
    const ab = f.ab || {}; if (env.pop() < (ab.pop || 0) || env.kapitel() < (ab.kap || 1)) s = false; if (s) seen[f.thema] = seen[f.thema] || id; }
  for (const t in kat().THEMEN) { const v0 = E.k[t] || 0; let v = v0 - CFG.abbau; if (seen[t] && !((E.ruhe[t] || -1) > day())) v += CFG.zuwachs; v = clamp(v, 0, 100); E.k[t] = v;
    if (v0 < CFG.murren && v >= CFG.murren && seen[t] && lv !== 'ruhig' && !E.mur[t]) { E.mur[t] = 1; const id = seen[t], m = MURREN[id], c = snap.ctx[id]; if (m && env.news) env.news({ k: 'entm_' + t + '_' + day(), cat: 'szene', ic: 'glocke', col: 'gelb', t: { de: rep(m.de, c), en: rep(m.en, c) } }); }
    if (v < CFG.murren - 10) E.mur[t] = 0; }
}
function sperre(E) {   // feste Grenzen (Spez. 7): gibt einen Grund zurück oder ''
  const d = day();
  if (env.tutorial && env.tutorial()) return 'tutorial'; if (d < E.schon) return 'schonzeit'; if (env.fest && env.fest()) return 'fest';
  if (env.finale && env.finale()) return 'finale'; if (d - E.last < CFG.abstand) return 'abstand';
  if (root.BAUANTRAG && root.BAUANTRAG.heute && root.BAUANTRAG.heute()) return 'bauantrag';   // BAUANTRAG: nie am selben Tag wie ein Bauantrag
  const max = env.demo && env.demo() ? CFG.offenDemo : CFG.offenMax; if (E.offen.length + (E.warte ? 1 : 0) >= max) return 'offen';
  if (E.offen.length + (env.andereOffen ? env.andereOffen() : 0) >= CFG.slots) return 'slots';
  return '';
}
function wahl() {
  const E = st(); if (sperre(E)) return null;
  const pool = []; for (const id of WELLE1) { const f = fall(id); if (!erlaubtFall(f, E)) continue; if (!f.gut && (E.k[f.thema] || 0) < CFG.brief) continue; pool.push(f); }
  if (!pool.length) return null; let sum = 0; for (const f of pool) sum += f.w || 0.6; let r = R() * sum, f = pool[0];
  for (const x of pool) { r -= x.w || 0.6; if (r <= 0) { f = x; break; } }
  return oeffne(f);
}

// ---------- Brief öffnen ----------
function preisVon(stufe) { const p = env.pop(), basis = Math.round((150 + p * 8) / 10) * 10, k = Math.round(basis * (KOST[stufe] || 0) / 10) * 10, deckel = Math.floor(env.gold() * CFG.kasseDeckel / 10) * 10, p2 = Math.min(k, deckel); return p2 >= Math.min(k, 50) ? p2 : 0; }   // nie über 8 % der Kasse; zu arm → nicht angeboten
function oeffne(f, zwang) {
  const E = st(), c = snap.ctx[f.id]; if (!c || !c.a) return null; const A = brief(f);
  const kasse = A.opts.find(o => o.fx && o.fx.g), rec = { id: 0, fid: f.id, nr: f.nr, pa: c.a.id, pb: c.b ? c.b.id : 0, anchor: c.anchor, bid: c.bid || 0, homes: c.homes || [], vb: c.vb || c.homes || [], lamps: c.lamps || [],
    ctx: { f: c.a.first || '', o: c.b ? c.b.first : '', n: env.pname0 ? env.pname0(c.a) : c.a.first, ort: c.ort || '', zahl: c.zahl != null ? c.zahl : '', zahl2: c.zahl2 != null ? c.zahl2 : '', namen: c.namen || 0 },
    preis: kasse ? preisVon(kasse.fx.g) : null, lauf: 0, frist: CFG.frist, d0: day(), done: 0, gr: gruppeAktiv(GRUPPE[f.id]) && (c.a.group === GRUPPE[f.id] || c.a.group2 === GRUPPE[f.id]) ? GRUPPE[f.id] : '' };
  E.last = day(); E.cd[f.id] = day() + Math.max(CFG.coolMin, f.cool || 24);
  if (E.zu && !zwang) { E.warte = rec; return rec; }
  return poste(rec);
}
function poste(rec) {
  const E = st(), f = fall(rec.fid), A = brief(f), p = pById(rec.pa);
  const lines = A.lines.map(s => fill(s, rec)); if (rec.ctx.namen) lines.push(rep(tx(TXT.namen), { n: rec.ctx.namen })); if (rec.gr) lines.push(rep(tx(TXT.signiert), { g: env.gruppe(rec.gr) }));
  const it = env.post({ kind: 'antrag', who: p ? (env.pname0 ? env.pname0(p) : p.first) : tx(TXT.buerger), pid: p ? p.id : 0, title: fill(A.title, rec), lines, ent: 1 });
  rec.id = it.id; it.entBase = it.title; E.offen.push(rec); log('auf', rec);
  if (env.sound) env.sound('brief');
  if (env.news) env.news({ k: 'ent' + rec.id, cat: 'antrag', ic: 'brief', col: 'orange', t: { de: TXT.newsNeu.de + fill(A.title, rec), en: TXT.newsNeu.en + fill(A.title, rec) } });
  if (env.card) env.card(rep(tx(TXT.card), { t: fill(A.title, rec), n: rec.frist }));
  if (p && env.blase) env.blase(p, 'idee');
  titel(rec); return rec;
}
function titel(rec) { const it = env.postItem && env.postItem(rec.id); if (!it || rec.done) return; const left = rec.frist - rec.lauf;
  const lt = left >= 2 ? rep(tx(TXT.nochN), { n: Math.ceil(left) }) : left >= 1 ? tx(TXT.noch1) : rep(tx(TXT.nochH), { n: Math.max(1, Math.ceil(left * 24)) }); it.title = (it.entBase || it.title) + ' · ' + lt; }

// ---------- Antworten anbieten ----------
function wortFrei() { const E = st(); return E.wort.length < CFG.wortMax && (!env.brettPlatz || env.brettPlatz()); }
function optionen(rec) {   // sichtbare Antworten (ohne stille, ohne nicht mögliche, Kasse nur mit Geld)
  const A = brief(fall(rec.fid)); return A.opts.filter(o => { if (o.hidden) return false; try { if (o.can && !o.can(H)) return false; } catch (e) { return false; }
    if (o.fx && o.fx.g && (!rec.preis || env.gold() < rec.preis)) return false; if (o.art === 'wort' && !wortFrei()) return false; return true; });
}
function stilleOpt(rec) { const A = brief(fall(rec.fid)); return A.opts.find(o => o.id === A.def) || null; }
function ansicht(rec) {   // Inhalt für STORY.say (auch für Tests)
  const f = fall(rec.fid), A = brief(f), p = pById(rec.pa), it = env.postItem && env.postItem(rec.id), so = stilleOpt(rec);
  const lines = (it && it.lines ? it.lines.slice() : A.lines.map(s => fill(s, rec)));
  if (A.why && A.why.length) lines.push(tx(TXT.warum) + A.why.map(s => fill(s, rec)).join(' '));
  const left = rec.frist - rec.lauf, ft = left >= 2 ? rep(tx(TXT.frist), { n: Math.ceil(left) }) : left >= 1 ? tx(TXT.frist1) : tx(TXT.heute);
  lines.push(ft + fill(so ? so.res : A.still, rec));
  return { who: it ? it.who : (p ? p.first : ''), portraitLook: p && env.portrait ? env.portrait(p) : null, lines, mood: 'nett',
    choices: optionen(rec).map(o => ({ id: o.id, label: fill(o.label, rec), run: () => entscheide(rec, o.id, false) })).concat([{ id: 'later', label: tx(TXT.spaeter), run: () => { if (it) it.read = 0; } }]) };
}
function lies(id) { const E = st(), rec = E && E.offen.find(r => r.id === id); if (!rec) return false; if (env.postRead) env.postRead(id); if (env.say) env.say(ansicht(rec)); return true; }

// ---------- Entscheiden ----------
function entscheide(rec, optId, still) {
  if (!rec || rec.done) return false; const E = st(), f = fall(rec.fid), A = brief(f); let o = A.opts.find(x => x.id === optId) || stilleOpt(rec); if (!o) return false;
  if (!still && !optionen(rec).some(x => x.id === o.id)) return false;   // nicht angebotene Option (z. B. Geld fehlt inzwischen)
  rec.done = 1; rec.ans = o.id; rec.still = still ? 1 : 0;
  const fx = Object.assign({}, o.fx || {}); if (still) { delete fx.g; delete fx.wort; }   // stille Antwort kostet nie Geld und verspricht nie etwas
  folgen(rec, f, fx, o);
  E.offen = E.offen.filter(r => r !== rec); if (f.thema) E.ruhe[f.thema] = day() + CFG.ruheThema;
  const it = env.postItem && env.postItem(rec.id), res = fill(o.res, rec);
  if (it) { it.read = 1; it.title = (it.entBase || it.title) + ' – ' + tx(TXT.entschieden); it.lines = (it.lines || []).concat([res]); }
  if (still && env.post) env.post({ kind: 'info', who: tx(TXT.ida), title: tx(TXT.abgelaufen) + res, lines: [fill(A.still, rec), res].filter(Boolean) });
  if (env.news) env.news({ k: 'entr' + rec.id, cat: 'antrag', ic: 'brief', col: 'blau', t: { de: (still ? TXT.still.de : TXT.ent.de) + res, en: (still ? TXT.still.en : TXT.ent.en) + res } });
  const NF = NACH[rec.fid] || {}, nt = NF[o.id] || (still ? NF.still : null);
  if (nt) E.nach.push({ at: day() + CFG.nach[0] + Math.floor(R() * (CFG.nach[1] - CFG.nach[0] + 1)), t: { de: rep(nt.de, rec.ctx), en: rep(nt.en, rec.ctx) }, pa: rec.pa, fid: rec.fid, gut: (fx.a || 0) >= 0 });
  log(still ? 'still' : 'wahl', rec, { opt: o.id, gold: rec.kosten || 0 }); return true;
}
function folgen(rec, f, fx, o) {
  const E = st(), a = pById(rec.pa), b = pById(rec.pb);
  if (fx.g && rec.preis) { env.gold(-rec.preis); if (env.buch) env.buch('s_l_entscheid', -rec.preis); rec.kosten = rec.preis; }
  if (fx.an && env.fame) env.fame(fx.an); if (fx.herz && env.herz) env.herz(fx.herz);
  if (fx.a && a) laune(a, fx.a, true); if (fx.o && b) laune(b, fx.o, true);
  if (fx.ruf) for (const k in fx.ruf) { const r = E.ruf[k] || [0, day()]; E.ruf[k] = [rufJetzt(r) + fx.ruf[k], day()]; }
  if (fx.laune) for (const g in fx.laune) { let n = 0; for (const p of gruppe(g, rec)) { laune(p, fx.laune[g], n++ < 3); } }
  if (fx.konto != null && f.thema) { const v = E.k[f.thema] || 0; E.k[f.thema] = clamp(fx.konto === 'null' ? 0 : fx.konto === 'halb' ? v / 2 : v + fx.konto, 0, 100); }
  if (fx.gegen) for (const t in fx.gegen) E.k[t] = clamp((E.k[t] || 0) + fx.gegen[t], 0, 100);
  if (fx.regel) for (const k in fx.regel) regel(rec, k, fx.regel[k]);
  if (fx.wort) versprich(rec, fx.wort);
  if (fx.geschenk) E.plan.push({ g: fx.geschenk, at: rec.anchor, fid: rec.fid, d: day(), homes: rec.homes });
  if (fx.nach) E.regel['nach_' + f.id] = 1;   // öffnet spätere Fälle (Welle 2: Proteste nach abgelehnten Listen)
}
function laune(p, d, blase) { if (!p) return; if (env.mood) env.mood(p, d); if (blase && env.blase && Math.abs(d) >= 1) env.blase(p, d > 0 ? 'herz' : 'naja'); }
const rufJetzt = r => r ? r[0] * Math.max(0, 1 - (day() - r[1]) / CFG.rufTage) : 0;
function gruppe(g, rec) {   // Gruppe → echte Leute (nahe am Anlass zuerst, höchstens 40)
  const P = people().filter(p => p.st !== 'away'), A = rec.anchor || [0, 0], H0 = new Map(env.gebaeude().map(b => [b.id, b]));
  const pos = p => { const h = H0.get(p.home); return h ? ctr(h) : [1e4, 1e4]; };
  const kidHomes = new Set(P.filter(kind).map(p => p.home)), jobT = p => { const b = H0.get(p.job); return b ? b.t : ''; };
  const F = { anwohner: p => rec.homes.includes(p.home), viertel: p => rec.vb.includes(p.home), familien: p => kidHomes.has(p.home) && erwachsen(p), jugend: p => p.age >= 13 && p.age <= 19,
    alte: p => p.age >= 60, nachtvolk: p => p.group === 'nachtkreis' || p.group2 === 'nachtkreis' || p.group2 === 'nebelgucker' || (p.traits || []).includes('nachtaktiv'),
    naturfreunde: p => (p.interests || []).some(i => i === 'natur' || i === 'garten' || i === 'wandern'), haendler: p => !!p.pacht, wirte: p => !!NACHT[jobT(p)] || p.group === 'kegelrunde',
    belegschaft: p => rec.bid && p.job === rec.bid, alle: () => true }[g];
  if (!F) return []; return P.filter(F).map(p => [dist(pos(p), A), p]).sort((x, y) => x[0] - y[0]).slice(0, CFG.gruppeMax).map(x => x[1]);
}
// Regeln mit echter Wirkung in der Welt. Dauerhaft in S.ent.regel, im Rathaus rücknehmbar (ENTSCH.regelAus).
function regel(rec, k, v) {
  const E = st();
  if (k === 'ruhe22') { E.regel.ruhe22 = E.regel.ruhe22 || {}; if (rec.bid) E.regel.ruhe22[rec.bid] = day(); return; }   // Umsatz-Abzug täglich (tagRegeln)
  if (k === 'mieteViertel' || k === 'mieteStaffel') {   // Miete wirklich senken: eine Mietstufe tiefer (sim.js setRent), Staffel: Hälfte jetzt, Rest in 6 Tagen
    const hs = rec.homes.map(bById).filter(Boolean).filter(h => (h.mf || 1) > 1.01), half = k === 'mieteStaffel' || (v === -5 && rec.ans === 'staffel');
    if (k === 'mieteStaffel') { E.plan.push({ g: 'miete', homes: hs.map(h => h.id), d: day() + 6 }); return; }   // läuft nach mieteViertel: hs = die noch nicht gesenkten Häuser
    const now = half ? hs.slice(0, Math.ceil(hs.length / 2)) : hs; for (const h of now) mieteRunter(h); return; }
  if (k === 'proberaum') { const b = bById(rec.bid); if (b) b.probe = 1; E.regel.proberaum = rec.bid; return; }
  if (k === 'paechterBonus') { const b = bById(rec.bid); if (b) b.lockt = day(); if (env.pacht) env.pacht(b); return; }
  if (k === 'dimmen') { const ls = v === 'stadt' ? env.gebaeude().filter(b => b.t === 'lamp') : rec.lamps.slice(0, v === 'friedhof' ? 99 : 2).map(bById).filter(Boolean); for (const b of ls) b.dim = 1; E.regel.dimmen = v; fxVer++; return; }
  if (k === 'filter') { const b = bById(rec.bid); if (b) b.filter = 1; fxVer++; if (env.fxNeu) env.fxNeu(); return; }
  if (k === 'zebra') { if (env.zebra) env.zebra(rec.anchor); E.regel.zebra = 1; return; }
  E.regel[k] = v;   // stipendium, strassenfest … (gespeichert, Folge über Laune/Ruf/Ansehen)
}
function mieteRunter(h) { const lv = [1, 1.3, 1.6], cur = h.mf || 1; let i = lv.findIndex(x => Math.abs(x - cur) < 0.05); if (i <= 0) i = cur > 1.45 ? 2 : cur > 1.15 ? 1 : 0; if (i > 0 && env.setRent) env.setRent(h, lv[i - 1]); }

// ---------- Versprechen (Wort) = Auftrag auf Rosies Brett ----------
function zaehle(w) {
  const A = w.at, gid = new Set(st().gid), B = env.gebaeude().filter(b => !gid.has(b.id));
  if (w.typ === 'laternen') return B.filter(b => b.t === 'lamp' && dist(ctr(b), A) <= 6).length;
  if (w.typ === 'gruenstreifen') return B.filter(b => GRUEN_T.includes(b.t) && dist(ctr(b), A) <= 4).length + (env.parkFelder ? env.parkFelder(A, 4) : 0);
  if (w.typ === 'park') return (env.parks ? env.parks() : []).filter(p => p.n >= 9 && dist(p.m, A) <= 12).length + B.filter(b => b.t === 'spielplatz' && dist(ctr(b), A) <= 12).length;
  if (w.typ === 'baeume') return B.filter(b => GRUEN_T.includes(b.t)).length;
  return 0;
}
function versprich(rec, wo) {
  const E = st(), w = { id: 'w' + rec.id, typ: wo.typ, n: wo.n, bis: tagF() + (wo.tage || 6), at: rec.anchor, fid: rec.fid, pa: rec.pa, thema: fall(rec.fid).thema, k0: 0, ctx: rec.ctx, homes: rec.homes, vb: rec.vb };
  w.k0 = E.k[w.thema] != null ? E.k[w.thema] * 2 : 0;   // alter Kontostand vor „halb“ (für den Bruch)
  w.base = zaehle(w); E.wort.push(w); if (env.brettAdd) env.brettAdd(w, wortText(w));
}
const wortText = w => { const W = kat().WORT[w.typ]; return { t: W ? { de: W.t.de.split('{n}').join(w.n), en: W.t.en.split('{n}').join(w.n) } : L('', ''), g: L('Gegeben im Rathaus.', 'Given at the town hall.') }; };
function wortProg(w) { return [clamp(zaehle(w) - w.base, 0, w.n), w.n]; }
function wortCheck() {
  const E = st(); if (!E.wort.length) return; wortI = (wortI + 1) % E.wort.length; const w = E.wort[wortI], [cur, n] = wortProg(w), p = pById(w.pa);
  if (cur >= n) { E.wort.splice(wortI, 1); if (env.brettDel) env.brettDel(w); if (w.thema) E.k[w.thema] = 0; if (env.fame) env.fame(2); for (const q of gruppe(gruppeVon(w), { anchor: w.at, homes: w.homes || [], vb: w.vb || [], bid: 0 })) laune(q, 1, false); laune(p, 1.5, true);
    E.gehalten = (E.gehalten || 0) + 1; ergebnis(TXT.wortT, TXT.wortL, w); log('gehalten', w); return; }
  if (tagF() > w.bis) { E.wort.splice(wortI, 1); if (env.brettDel) env.brettDel(w); if (w.thema) E.k[w.thema] = clamp(w.k0 + 15, 0, 100); if (env.fame) env.fame(-2); laune(p, -1.5, true);
    E.regel['nach_' + w.fid] = 1; E.gebrochen = (E.gebrochen || 0) + 1; ergebnis(TXT.bruchT, TXT.bruchL, w); log('gebrochen', w); }
}
const gruppeVon = w => { const A = brief(fall(w.fid)); const o = A.opts.find(x => x.fx && x.fx.wort); return o && o.fx.laune ? Object.keys(o.fx.laune)[0] : 'anwohner'; };
function ergebnis(T1, T2, w) { const t0 = wortText(w).t, t = { de: t0.de.replace(/^Versprochen: /, ''), en: t0.en.replace(/^Promised: /, '') }, c = Object.assign({}, w.ctx); const de = rep(T1.de, { t: t.de }), en = rep(T1.en, { t: t.en });
  if (env.news) env.news({ k: 'entw' + w.id, cat: 'antrag', ic: 'brief', col: T1 === TXT.wortT ? 'gruen' : 'orange', t: { de, en } });
  if (env.post) env.post({ kind: 'info', who: c.n || c.f || '', pid: w.pa, title: lang() === 'en' ? en : de, lines: [rep(tx(T2), c)] }); }

// ---------- Geschenke: echte Bauten, nur wenn der Spieler gerade nicht baut ----------
const GESCHENK = { schaukel: [['spielplatz', 1]], brunnen: [['brunnen', 1]], baenke: [['bank', 3]], wegUndLicht: [['lamp', 3]] };   // kein Ersatz-Bau: der Text verspricht genau dieses Ding
function geschenke() {
  const E = st(); if (!E.plan.length || (env.busy && env.busy())) return; const g = E.plan[0];
  if (g.g === 'miete') { if (day() < g.d) { E.plan.push(E.plan.shift()); return; } E.plan.shift(); for (const id of g.homes) { const h = bById(id); if (h) mieteRunter(h); } return; }
  const list = GESCHENK[g.g]; if (!list || !env.baue) { E.plan.shift(); return; }
  for (const [tp, n] of list) { let k = 0; for (let i = 0; i < n; i++) { const b = env.baue(tp, g.at); if (b) { E.gid.push(b.id); k++; } } if (k) { E.plan.shift(); if (E.gid.length > 200) E.gid.splice(0, E.gid.length - 200); return; } }
  if (day() - g.d >= CFG.geschenkTage) E.plan.shift(); else E.plan.push(E.plan.shift());   // später nochmal (Platz frei?), nach 5 Tagen aufgeben
}

// ---------- Täglich: Regeln mit laufender Wirkung ----------
function tagRegeln() {
  const E = st(), r = E.regel.ruhe22; if (!r) return;
  for (const id in r) { const b = bById(+id); if (!b) { delete r[id]; continue; } if (!offen(b)) continue; const g = D(b.t).gewinn || 0, md = env.monatTage ? env.monatTage() : 30, v = Math.round(g / md * 0.4 * 0.15);
    if (v > 0) { env.gold(-v); if (env.buch) env.buch('s_l_ruhe', -v); } }
}
function rueckmeldungen() {
  const E = st(); if (!E.nach.length || (env.busy && env.busy())) return; const i = E.nach.findIndex(n => day() >= n.at); if (i < 0) return; const n = E.nach.splice(i, 1)[0], p = pById(n.pa);
  if (env.news) env.news({ k: 'entn' + n.fid + n.at, cat: 'szene', ic: 'glocke', col: n.gut ? 'gelb' : 'blau', t: n.t }); if (p && env.blase) env.blase(p, n.gut ? 'lachen' : 'naja');
}

// ---------- Takt ----------
function log(k, o, x) { const E = st(); E.log.push(Object.assign({ k, d: day(), fid: o.fid }, x || {})); if (E.log.length > CFG.logMax) E.log.splice(0, E.log.length - CFG.logMax); }
function tick() {
  if (!env || !env.bereit()) return; const E = st(); if (!E || !kat()) return; const t = tagF();
  const dt = lastT == null ? 0 : clamp(t - lastT, 0, 0.5); lastT = t;
  const pause = E.zu || (env.busy && env.busy());
  for (const rec of E.offen.slice()) { if (!pause) rec.lauf += dt; if (rec.lauf >= rec.frist) entscheide(rec, brief(fall(rec.fid)).def, true); else titel(rec); }
  if (!E.zu && E.warte && !(env.busy && env.busy())) { const w = E.warte; E.warte = null; if (fall(w.fid)) poste(w); }
  const d = day(); if (d !== jobDay) { jobDay = d; job = SCHRITTE.map(f => f).concat([konten, wahl, tagRegeln, () => env.brettAdd && brettSync()]); snap = { sig: {}, ctx: {} }; }
  if (job.length) { const f = job.shift(); try { f(); } catch (e) { if (env.warn) env.warn('ENTSCH', e); } }
  wortCheck(); geschenke(); rueckmeldungen();
}
// Ruf-Zuschlag (ruf.js-Haken): abklingend über 12 Tage
function rufZiel(tg) { const E = st(); if (!E || !tg) return tg; for (const k in E.ruf) { const v = rufJetzt(E.ruf[k]); if (!v) { if (day() - E.ruf[k][1] > CFG.rufTage) delete E.ruf[k]; continue; } if (typeof tg[k] === 'number') tg[k] = Math.max(0, tg[k] + v); } return tg; }

// ---------- Browser-Anbindung ----------
function spielEnv() {
  const W = root, G = () => W.G, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE;
  return {
    bereit: () => !!(S() && S().people && S().b && SIM()), S, lang: () => W.LANG, rnd: Math.random, warn: (a, b) => console.warn(a, b),
    tagF: () => (S().day || 0) + (S().time || 0), pop: () => S().people.length, kapitel: () => +(S().flags && S().flags.kapitel) || 1,
    demo: () => !!(W.DEMO && W.DEMO.on), tutorial: () => !!((W.STORY && W.STORY.tutorial) || (S().flags && S().flags.arrival)), fest: () => !!S().fest,
    finale: () => !!(W.REGIE && W.REGIE.busy) || !!(W.STORY && W.STORY.scene),   // Kino-Moment oder Story-Szene (Kapitel-Finale) läuft
    busy: () => { try { return !!(W.ui && W.ui.open) || !!G().ghost || !!G().tool || !!(W.STORY && W.STORY.showing) || !!(W.REGIE && W.REGIE.busy) || !!(W.LERN && W.LERN.current) || !!G().dialogOpen; } catch (e) { return true; } },
    season: () => { try { return SIM().season(); } catch (e) { return 0; } }, leute: () => S().people, gebaeude: () => S().b, def: t => SIM().BDEF[t], dim: b => { try { return SIM().DB(b); } catch (e) { return { w: 1, h: 1 }; } },
    name: b => { try { return SIM().bn(b); } catch (e) { return b.t; } }, viertel: b => { try { return W.VIERTEL ? W.VIERTEL.of(b.id) : null; } catch (e) { return null; } },
    parks: () => { try { const F = W.FLAECHE; return F && F.liste ? F.liste('park').map(id => ({ m: F.mittelpunkt(id), n: F.get(id).n })).filter(p => p.m) : []; } catch (e) { return []; } },
    parkFelder: (a, r) => { try { const F = W.FLAECHE; if (!F || !F.at) return 0; let n = 0; for (let y = Math.floor(a[1] - r); y <= a[1] + r; y++) for (let x = Math.floor(a[0] - r); x <= a[0] + r; x++) { const id = F.at(x, y), f = id && F.get(id); if (f && f.typ === 'park') n++; } return n; } catch (e) { return 0; } },
    reich: p => { try { return !!W.WOHL && W.WOHL.wealthOf(p) === 'reich'; } catch (e) { return false; } },
    schere: () => { try { return !!W.WOHL && S().people.some(p => W.WOHL.wealthOf(p) === 'reich' || W.WOHL.wealthOf(p) === 'wohlhabend') && S().people.some(p => W.WOHL.wealthOf(p) === 'arm' || W.WOHL.wealthOf(p) === 'knapp'); } catch (e) { return false; } },
    gruppe: id => { try { return W.GRUPPEN && W.GRUPPEN.isActive(id) && W.GRUPPEN.members(id).length ? W.GRUPPEN.name(id) : null; } catch (e) { return null; } },
    portrait: p => { try { return PE().lookNow(p); } catch (e) { return null; } }, pname0: p => { try { return PE().name(p); } catch (e) { return p.first; } },
    pname: s => W.pName ? W.pName(s) : String(s).split(', {name}').join('').split('{name}').join(''),
    post: o => G().post.add(o), postItem: id => (S().post || []).find(x => x.id === id) || null, postRead: id => { try { G().post.read(id); } catch (e) { /* egal */ } },
    say: o => W.STORY && W.STORY.say(o), news: o => { try { W.NEWS && W.NEWS.add(o); } catch (e) { /* egal */ } }, card: s => { try { W.NEWS && W.NEWS.card(s); } catch (e) { /* egal */ } },
    newsLevel: () => (W.NEWS && W.NEWS.level) || 'normal', sound: k => { try { W.SND && W.SND.play(k); } catch (e) { /* egal */ } },
    andereOffen: () => { try { return W.STADTLEBEN ? W.STADTLEBEN.antraege.filter(a => !a.done).length : 0; } catch (e) { return 0; } },
    gold: d => { if (d) S().gold = (S().gold || 0) + d; return S().gold || 0; },
    buch: (k, v) => { const Ld = S().ledger; if (!Ld) return; Ld.today[k] = (Ld.today[k] || 0) + v; Ld.month[k] = (Ld.month[k] || 0) + v; },
    monatTage: () => G().MONTH_DAYS || 30, fame: v => { try { G().debug.fame(v, 'entscheid'); } catch (e) { /* egal */ } },
    herz: v => { S().herz = clamp((S().herz || 0) + v, 0, 100); }, mood: (p, d) => { p.mood = clamp((p.mood || 0) + d, -10, 10); },
    blase: (p, k) => { try { SIM().bubble(p, k, true); } catch (e) { /* egal */ } }, setRent: (b, f) => { try { G().setRent(b, f); } catch (e) { /* egal */ } },
    pacht: () => { try { G().debug.leaseDay(true); } catch (e) { /* egal */ } }, fxNeu: () => { /* sim.js-Haken liest ENTSCH.fxVer */ },
    zebra: a => { const K2 = S().kreuz; if (!K2) return; let best = null, bd = 9; for (const k in K2) { const [x, y] = k.split(',').map(Number), d = Math.max(Math.abs(x - a[0]), Math.abs(y - a[1])); if (d < bd) { bd = d; best = k; } } if (best) { K2[best].lv = Math.max(K2[best].lv || 0, 2); K2[best].man = 1; } },
    baue: (tp, a) => {   // Geschenk: echtes Gebäude in der Nähe setzen (Stadt zahlt nicht; zählt nicht für Versprechen)
      const d = SIM().BDEF[tp]; if (!d) return null; const cx = Math.round(a[0]), cy = Math.round(a[1]);
      for (let r = 1; r <= 8; r++) for (let k = 0; k < 8 * r; k++) { const an = k / (8 * r) * Math.PI * 2, x = Math.round(cx + Math.cos(an) * r), y = Math.round(cy + Math.sin(an) * r);
        if (!SIM().canPlace(tp, x, y)) continue; const n0 = S().b.length, g0 = S().gold; S().gold += d.cost || 0; let ok = false; try { ok = G().place(tp, x, y); } catch (e) { ok = false; }
        if (!ok || S().b.length === n0) { S().gold = g0; continue; } const st2 = S().stat; if (st2 && st2['built_' + tp]) st2['built_' + tp]--; return S().b[S().b.length - 1]; }
      return null; },
    brettPlatz: () => { const B = S().brett; return !B || !B.on || B.open.length < 3; },
    brettAdd: (w, txt) => { const B = S().brett, BR = W.BRETT; if (!B || !B.on || !BR || !BR.TYPES) return; regBrett(); B.open.push({ id: B.seq++, type: 'ent_wort', born: S().day, wid: w.id, n: w.n, txt }); },
    brettDel: w => { const B = S().brett; if (B) B.open = B.open.filter(a => a.wid !== w.id); },
  };
}
let brettTxt = null;
function regBrett() {   // Brett-Art „Versprochen“: nie zufällig gezogen; Fortschritt aus ENTSCH, Abschluss macht ENTSCH selbst (kein Fördergeld)
  const BR = root.BRETT; if (!BR || !BR.TYPES || BR.TYPES.ent_wort) return;
  BR.TYPES.ent_wort = { kind: 'rosie', pick: () => null,
    get t() { return brettTxt ? brettTxt.t : L('', ''); }, get g() { return brettTxt ? brettTxt.g : L('', ''); },   // brett.js ruft prog() direkt vor t/g auf (view)
    prog: a => { brettTxt = a.txt || null; const E = env && st(), w = E && E.wort.find(x => x.id === a.wid); if (!w) return [0, a.n]; const p = wortProg(w); return [Math.min(p[0], w.n - 1), w.n]; } };
}
function brettSync() { const S = env.S(), E = st(), B = S && S.brett; if (!B || !B.open) return; B.open = B.open.filter(a => a.type !== 'ent_wort' || E.wort.some(w => w.id === a.wid)); }

// ---------- Rathaus geschlossen ----------
function setZu(v) { const E = st(); if (!E) return; const n = v ? 1 : 0; if (E.zu === n) return; E.zu = n; if (env.news) env.news({ k: 'entzu' + day() + n, cat: 'antrag', ic: 'brief', col: 'blau', t: n ? TXT.zuAn : TXT.zuAus }); }

// ---------- Postfach-Haken: unsere Briefe öffnen ihre Auswahl (Kette wie stadtleben.js) ----------
function wrapRead() { const St = root.STORY; if (!St || !St.readPost || St._ent) return; const o = St.readPost; St._ent = 1; const w = function (id) { if (lies(id)) return; return o.apply(this, arguments); }; St.readPost = w; }

// ---------- Öffentliche Schnittstelle ----------
const ENTSCH = {
  WELLE1, CFG, TXT, NACH, MURREN,
  verbinde(e) { env = e; lastT = null; jobDay = -1; job = []; snap = { sig: {}, ctx: {} }; return ENTSCH; },
  anSpiel() { if (!env) env = spielEnv(); return ENTSCH; },
  tick, lies, ansicht, entscheide: (id, opt) => { const r = st().offen.find(x => x.id === id); return r ? entscheide(r, opt, false) : false; },
  get offen() { const E = st(); return E ? E.offen.slice() : []; }, get versprechen() { const E = st(); return E ? E.wort.map(w => Object.assign({ prog: wortProg(w) }, w)) : []; },
  get zu() { const E = st(); return !!(E && E.zu); }, set zu(v) { setZu(v); }, zuKnopf: () => tx(st() && st().zu ? TXT.zuKnopfAuf : TXT.zuKnopfZu), get fxVer() { return fxVer; },
  rufZiel, wirkung: b => ({ abgas: b && b.filter ? 0.35 : 1, dim: !!(b && b.dim) }), regelAus(k) { const E = st(); if (E) delete E.regel[k]; },
  // Test/Dev: Fall sofort öffnen (Bremse übersprungen, Anlass muss trotzdem echt sein)
  zwinge(id) { const f = fall(id); if (!f) return null; for (const s of SCHRITTE) { try { s(); } catch (e) { /* egal */ } } return snap.ctx[id] && snap.ctx[id].a ? oeffne(f, false) : null; },
  get signale() { return Object.assign({}, snap.sig); }, get kontext() { return snap.ctx; }, get state() { return st(); },
  _schritte: SCHRITTE, _konten: konten, _wahl: wahl, _sperre: () => sperre(st()), _preis: preisVon, _fall: fall, _wortProg: wortProg,
};
if (typeof module !== 'undefined' && module.exports) module.exports = ENTSCH;
else {
  root.ENTSCH = ENTSCH;
  regBrett();   // sofort: brett.js löscht sonst gespeicherte Einträge unbekannter Art
  if (root.I18N) for (const l of ['de', 'en']) if (root.I18N[l]) Object.assign(root.I18N[l], { s_l_entscheid: TXT.l_ent[l], s_l_ruhe: TXT.l_ruhe[l] });   // Kassenbuch-Zeilen
  setInterval(() => { try { if (!env && root.G && root.G.S) ENTSCH.anSpiel(); if (env) { wrapRead(); tick(); } } catch (e) { console.warn('ENTSCH', e); } }, 400);
}
})(typeof window !== 'undefined' ? window : globalThis);
