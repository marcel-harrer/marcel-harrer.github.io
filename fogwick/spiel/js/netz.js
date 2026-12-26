// netz.js (NETZ) – LW3-5 Beziehungen & Cliquen (konzept/Lebenswege 3 Gesamtplan.md, Abschnitt 6, 5.3, 8, 9 Zeile 5).
// rel (-100 … 100) bleibt die einzige Zahl. Neu: Ränge mit Deckel, Paar-Chemie + Umgang („raue Schale“), schiefe Gespräche,
// Verblassen ohne Kontakt, Funkstille → Versöhnung (mit Narbe) oder Bruch, Cliquen als Runden (S.el.r, typ 'cl') am Stamm-Ort,
// zusammen aufs Fest, Akte „Meine Leute“, Partnerwahl (Gegensatz, Freunde reden mit, Singles), Empfehlung (Haken für laufbahn.js).
// Haken (alle markiert LW3-5): people.js talk/relAdd/newDay, familie.js pairOne/partnerFromAfar, meinungen.js meidet,
// eigenes-leben.js (Cliquen-Runden, Akte), gruppen.js (Treffpunkt, Finder). Härte nur über WP.HAERTE (Normal = warm).
// Spielstand: p.nz = { k: {id: Tag letzter Kontakt}, br: {id: Bruch bis}, nb: {id: [Narben-Deckel, bis]}, v, ls, lb, tr, ef, pk, ww, c }
//             S.netz = { v, ab, rp, z: [Funkstille], sl: {'a+b': [Streit-Tage]}, st: {Zähler}, alt: [alte Jugendcliquen], q }
// Rechenzeit: je Gespräch O(1); je Tag rollierend höchstens max(60, N/12) Personen; nie je Bild (außer Fest-Gruppen, ≤3 je Takt).
(function (root) {
'use strict';
const S = () => root.G && root.G.S, day = () => { const s = S(); return s ? s.day || 0 : 0; }, en = () => root.LANG === 'en';
const byId = id => { try { return root.SIM.personById(+id); } catch (e) { return null; } };
const ST = () => root.STIMME, PE = () => root.PEOPLE;
const story = p => !p || (ST() ? ST().story(p) : !!(p.main || p.key || p.pate || p.story));
const R = () => Math.random();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hs = (a, b, c) => { let x = Math.imul((a | 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul((b | 0) + 0x7f4a7c15, 1597334677) ^ Math.imul((c | 0) + 3, 374761393); x ^= x >>> 15; x = Math.imul(x, 2246822519); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const seedOf = p => (p.seed >>> 0) || ((p.id * 2654435761) >>> 0);
const pk = (a, b) => Math.min(a.id, b.id) + '+' + Math.max(a.id, b.id);
const relOf = (a, b) => (a && b && a.rel && a.rel[b.id]) || 0;
const hour = () => { const s = S(); return s ? (s.time || 0) * 24 : 0; };

/* ---------- Härte-Regler (Plan 8): EINE Tabelle in wendepunkte.js (WP.HAERTE, Zeilen bez_…), vor netz.js geladen. LW3-6 ---------- */
const WP = root.WP = root.WP || {};
const HA = k => WP.h(k);

// ---------- Stellschrauben [S] ----------
const CFG = {
  eng: 75, freund: 45, bekannt: 15, feind: -40, engMax: 3, voll: 96,
  verblassT: 12, verblass: 0.35, /* LW3-7: 0,25 → 0,35 (Freundschaften aus Jahr 1 enden zu selten) */ verblassEng: 0.12, famMin: 30, relMax: 40, schon: 12, rollN: 60, rollDiv: 12,
  funk: [3, 10], streitJahr: 48, streitBruch: 3, narbeTage: 48, ernst: 0.5, ernstG: 0.045, ernstAb: 15, grollT: 8, groll: 0.3, /* LW3-7: 0,6 → 0,3 (Groll hält länger: „aus dem Weg“ bleibt im Ziel, obwohl es weniger Streit gibt) */ negD: 0.5, negD2: 0.2, meidFeind: 0.85, clFr: 38, ruhe: 12, vers0: 0.075, versHerz: 0.0075, versGel: 0.04, versCl: 0.05,
  chemK: -0.12, /* LW3-7: −0,2 → −0,12 (Streit 3,6 % → Ziel 2–3 %; +0,15 ergab 1,4 %, −0,05 ergab 1,9 %) */ chemPaar: 1.8, rauAb: 3, /* LW3-6: Plan „Umgang ≤ 3“ – Aufschlag in WG.umgang jetzt 0,75 statt 1,5 (vorher Sonderschwelle 4,25) */ nettAb: 6.25, /* LW3-6: mitgezogen (vorher 7) */ krach: 0.0016, chemUg: 0.3, chemStress: 0.02, chemStressAb: 20, raue: 2.5, rauePlus: 1, raueMinus: -1, festNeu: 3,
  clTakt: 6, clMax: 6, clMin: 3, clStart: [3, 4], clPro100: 11.8, /* LW3-7: 11 → 11,8 (12 ergab 12,1 je 100) */ clNeu: [0.015, 0.015, 0.015, 0.015, 0.006, 0.006],
  empf: 0.35, chefPlus: 1.1, chefBruch: 0.9,
  allein: [0.12, 0.25, 0.55], /* LW3-7: Versuch [0,2 0,32 0,6] zurückgenommen – „gern allein“ stieg auf 27 %, Singles ab 25 blieben bei 12 % */ /* LW3-9: Versuch [0,13 0,27] mit Allein-Zuzug → Singles 18 % (S77 20 %), zurück, weil paarFremd auch Singles hebt */ paarFremd: 0.4, /* LW3-9: Paar-Versuch ohne Netz-Bezug scheitert zu 40 % (Partner über Netz 55,6 % → Ziel ≥ 57) */ daempf: [0.6, 0.3, 0.5], /* LW3-7: Mitte 0,2 → 0,3 (zu viele ohne engen Freund) */ frBasis: 2, frG: 0.5, engAb: 55, seele: 0.15, ug0: 0.75, ugMitte: 4.25, /* LW3-6: Umgang −0,75 → Mitte mitgezogen, Paar-Chemie unverändert */ paarGeg: 5, paarGegMax: 10, paarCl: 15, paarFof: 10, /* LW3-7: Versuch 28/22 ohne Wirkung zurückgenommen (die Hälfte der Paare entsteht über familie.js „kennengelernt“) */
};

// ---------- Texte (LW3-5-TEXT: Entwurf, Fable überarbeitet; je Ton aus stimme.js: s still, f frech, t trocken, h herzlich, g grantig, v verträumt) ----------
/* LW3-5-TEXT Anfang */
const TXT = {
  de: {
    bf_f: 'Beste Freundin', bf_m: 'Bester Freund', eng: 'Eng befreundet', awL: 'Aus dem Weg', vtL: 'Wieder gut', brL: 'Zerstritten', fsL: 'Funkstille', solo: 'Für sich', einsamL: 'Gerade',
    aw: { _: 'Geht {n} aus dem Weg.', s: 'Weicht {n} leise aus.', f: 'Macht um {n} einen Riesenbogen.', t: 'Hält zu {n} höflichen Abstand.', h: 'Mit {n} hakt es gerade – leider.', g: 'Braucht {n} gerade nicht in der Nähe.', v: 'Schaut lieber in die Wolken als zu {n}.' },
    br: { _: 'Mit {n} redet {pr} nicht mehr viel.', s: 'Mit {n} wechselt {pr} nur noch ein Nicken.', f: 'Bei {n} winkt {pr} nur noch ab.', t: 'Mit {n} ist das Kapitel zu.', h: 'Mit {n} ist etwas zerbrochen. Es tut noch weh.', g: 'Über {n} fällt kein Wort mehr.', v: 'Von {n} still weggetrieben, wie ein Boot im Nebel.' },
    vt: { _: 'Hat sich mit {n} wieder vertragen.', s: 'Hat sich mit {n} ohne viele Worte versöhnt.', f: 'Hat mit {n} das Kriegsbeil begraben. Tief.', t: 'Mit {n} ist die Sache bereinigt.', h: 'Ist heilfroh, {n} wiederzuhaben.', g: 'Redet wieder mit {n}. Meistens.', v: 'Hat den Weg zurück zu {n} gefunden.' },
    eg: { _: 'Braucht nicht viele Leute – und ist zufrieden damit.', s: 'Ist gern für sich. Und das ist gut so.', f: 'Beste Gesellschaft im Ort? Die eigene.', t: 'Kommt gut allein zurecht. Punkt.', h: 'Hat es gern ruhig und grüßt trotzdem jeden.', g: 'Will einfach Ruhe. Mehr braucht es nicht.', v: 'Hat im eigenen Kopf Welt genug.' },
    einsam: { _: 'wäre gern öfter unter Leuten', s: 'sucht noch den Mut, sich dazuzusetzen', f: 'sucht Leute zum Blödsinnmachen', t: 'hätte gegen etwas Gesellschaft nichts einzuwenden', h: 'vermisst jemanden zum Reden', g: 'würde es nie zugeben: Ein Gruß täte gut', v: 'träumt von einem Tisch voller Freunde' },
    cl: { jugend: 'Die Clique', kollegen: 'Feierabend-Runde', nachbar: 'Gartenzaun-Runde', gleich: 'Gleich & Gleich', eltern: 'Elternrunde', stamm: 'Stammtisch', grantler: 'Die Grantler' },
    im: ' im ', bei: ' bei ', beiN: ' bei {n}', daheim: ' bei sich daheim', mit: ' mit ', und: ' und ', sie: 'sie', er: 'er',
    fs: { _: 'Redet gerade nicht mit {n}.', s: 'Mit {n} ist es gerade ganz still.', f: 'Ist auf {n} gerade nicht gut zu sprechen.', t: 'Mit {n} ist gerade Sendepause.', h: 'Wünscht sich, dass es mit {n} bald wieder gut wird.', g: 'Hat {n} gerade nichts zu sagen.', v: 'Wartet auf ein erstes Wort von {n}.' },
    empf: '{a} hat ein gutes Wort für {b} eingelegt.',
  },
  en: {
    bf_f: 'Best friend', bf_m: 'Best friend', eng: 'Close friends', awL: 'Avoids', vtL: 'Made up', brL: 'Fallen out', fsL: 'Not speaking', solo: 'On their own', einsamL: 'Lately',
    aw: { _: 'Steers clear of {n}.', s: 'Quietly slips past {n}.', f: 'Gives {n} a mile-wide berth.', t: 'Keeps a polite distance from {n}.', h: 'Things with {n} are a bit stuck. A pity.', g: 'Can do without {n} for now.', v: 'Would sooner watch the clouds than {n}.' },
    br: { _: 'Doesn’t say much to {n} any more.', s: 'Down to a nod in passing with {n}.', f: 'Just waves it off when {n} comes up.', t: 'Has closed that chapter with {n}.', h: 'Something broke with {n}. It still aches.', g: 'Not one more word about {n}.', v: 'Has quietly drifted away from {n}.' },
    vt: { _: 'Has made up with {n}.', s: 'Made peace with {n}, few words needed.', f: 'Buried the hatchet with {n}. Deep.', t: 'Has settled things with {n}.', h: 'Is so glad to have {n} back.', g: 'Talks to {n} again. Mostly.', v: 'Found the way back to {n}.' },
    eg: { _: 'Doesn’t need many people – and is happy that way.', s: 'Likes their own company. And that’s just fine.', f: 'Best company in town? Their own.', t: 'Does fine alone. End of story.', h: 'Likes it quiet, with a hello for everyone.', g: 'Wants peace and quiet. Nothing more.', v: 'Has world enough inside their own head.' },
    einsam: { _: 'would like to be around people more', s: 'still working up the nerve to join in', f: 'could use a crowd to goof around with', t: 'wouldn’t say no to some company', h: 'misses having someone to talk to', g: 'would never admit it, but a hello would help', v: 'dreams of a table full of friends' },
    cl: { jugend: 'The gang', kollegen: 'After-work crowd', nachbar: 'Over-the-fence crowd', gleich: 'Birds of a feather', eltern: 'Parents’ circle', stamm: 'The regulars', grantler: 'The Grumblers' },
    im: ' at ', bei: ' at ', beiN: ' at {n}’s', daheim: ' at their place', mit: ' with ', und: ' and ', sie: 'she', er: 'he',
    fs: { _: 'Isn’t speaking to {n} right now.', s: 'It’s gone quiet with {n} for now.', f: 'Is none too pleased with {n} right now.', t: 'Radio silence with {n} for now.', h: 'Hopes things with {n} mend soon.', g: 'Has nothing to say to {n} just now.', v: 'Is waiting for a first word from {n}.' },
    empf: '{a} put in a good word for {b}.',
  },
};
const MEMTX = {   /* Erinnerungen (sim.js memText → I18N s_m_<k>), {n} = Name, {b} = Ort */
  de: { s_m_nzBruch: 'hat sich mit {n} entzweit – man grüßt nur noch knapp', s_m_nzVers: 'hat {n} die Hand gereicht – es ist wieder gut', s_m_nzClique: 'gehört jetzt zur Runde um {n}', s_m_nzKlasse: 'Klassentreffen beim Fest – die alte Clique saß wieder an einem Tisch',
    s_m_nzAlt: 'die alte Clique sieht sich nur noch selten', s_m_nzEmpf: '{n} hat ein gutes Wort eingelegt – unvergessen', s_m_nzNeu: 'nach langer Zeit wieder ein paar Worte mit {n} gewechselt – ein Anfang' },
  en: { s_m_nzBruch: 'fell out with {n} – it’s down to a curt hello now', s_m_nzVers: 'shook hands with {n} – all is well again', s_m_nzClique: 'is one of the crowd around {n} now', s_m_nzKlasse: 'class reunion at the fair – the old gang shared a table again',
    s_m_nzAlt: 'the old gang hardly gets together any more', s_m_nzEmpf: '{n} put in a good word – not forgotten', s_m_nzNeu: 'exchanged a few words with {n} after all this time – a start' },
};
/* LW3-5-TEXT Ende */
const LG = () => en() ? 'en' : 'de';
function tx(k, o, l) { const T = TXT[l || LG()] || TXT.de; let s = T[k]; if (s && typeof s === 'object') { const t = o && o.ton; s = s[t] || s._; } if (s == null) s = k; if (o) for (const q in o) s = String(s).split('{' + q + '}').join(o[q]); return s; }
const tonOf = p => { try { return ST() ? ST().ton(p) : ''; } catch (e) { return ''; } };
function i18n() { const I = root.I18N; if (!I || !I.de) return false; if (I.de.s_m_nzBruch) return true; Object.assign(I.de, MEMTX.de); if (I.en) Object.assign(I.en, MEMTX.en); return true; }

// ---------- Spielstand ----------
function M() { const s = S(); if (!s) return null; let n = s.netz; if (!n || typeof n !== 'object') n = s.netz = { v: 1, ab: s.day || 0, rp: 0 };
  if (!Array.isArray(n.z)) n.z = []; if (!n.sl || typeof n.sl !== 'object') n.sl = {}; if (!n.st || typeof n.st !== 'object') n.st = { e: {} }; if (!n.st.e) n.st.e = {}; if (!Array.isArray(n.alt)) n.alt = []; return n; }
function nz(p) { let z = p.nz; if (!z || typeof z !== 'object') z = p.nz = {}; return z; }
const sub = (z, k) => z[k] || (z[k] = {});
const cnt = (k, v) => { const n = M(); if (n) n.st[k] = (n.st[k] || 0) + (v || 1); };

// ---------- Abgeleitete Werte (nicht gespeichert) ----------
const T = p => p.traits || [], st = (p, k) => (p.stats && p.stats[k] != null ? p.stats[k] : 5);
function umgang(p) {   /* Plan 1.2; werdegang.js (Etappe 1) kann WG.umgang liefern */
  if (root.WG && root.WG.umgang) { try { const v = root.WG.umgang(p); if (typeof v === 'number') return v; } catch (e) { /* egal */ } }
  const t = T(p); let v = st(p, 'herz') * 0.5 + st(p, 'gesellig') * 0.2 + CFG.ug0;   /* wie WG.umgang (Plan 1.2) */
  if (t.includes('hilfsbereit')) v += 1.5; if (t.includes('gelassen')) v += 1; if (t.includes('reizbar')) v -= 2; if (t.includes('eigenbroetler')) v -= 1; if (t.includes('rebell')) v -= 0.5;
  return clamp(v, 0, 10);
}
const rau = p => umgang(p) <= CFG.rauAb;   /* [S] Plan „Umgang ≤ 3“ (LW3-6: mit Aufschlag 0,75 ~7 % raue Schalen) */
const loner = p => T(p).includes('eigenbroetler') || st(p, 'gesellig') <= 2;
const paarChem = (a, b) => (hs(Math.min(seedOf(a), seedOf(b)), Math.max(seedOf(a), seedOf(b)), 55) + hs(seedOf(a) ^ seedOf(b), 7, 99) - 1) * 2;   /* −2 … +2, fest je Paar */
function allein(p) {   /* 15–20 % bleiben gern allein (fest aus dem Seed) */
  if (!p || story(p)) return false; const u = hs(seedOf(p), 91, 3), g = st(p, 'gesellig');
  return u < (loner(p) ? CFG.allein[2] : g <= 4 ? CFG.allein[1] : CFG.allein[0]);
}
function partner(a, b) { return !!((a.fam && a.fam.pa === b.id) || (b.fam && b.fam.pa === a.id)); }
const KC = new Map(); let KCD = -1;   /* Verwandtschaft je Paar, 1× am Tag gerechnet */
function kin(a, b) {
  if (partner(a, b)) return true; if (a.last === b.last && a.home && a.home === b.home) return true;
  if (!root.FAM || !a.fam || !b.fam) return false; const d = day(); if (d !== KCD) { KC.clear(); KCD = d; }
  const k = a.id < b.id ? a.id * 100003 + b.id : b.id * 100003 + a.id; let v = KC.get(k); if (v === undefined) { try { v = !!root.FAM.related(a, b); } catch (e) { v = false; } if (KC.size > 60000) KC.clear(); KC.set(k, v); } return v;
}
function zaehle(p, ab, ohne) { let n = 0; for (const k in p.rel) { if (+k === ohne || p.rel[k] < ab) continue; const o = byId(k); if (o && !kin(p, o)) n++; } return n; }
const frCap = p => loner(p) ? (hs(seedOf(p), 13, 5) < 0.65 ? 0 : 1) : Math.round(CFG.frBasis + st(p, 'gesellig') * CFG.frG);   /* Einzelgänger: 0–1 Freund */
const engCap = p => { const g = st(p, 'gesellig'); return loner(p) ? 1 : g <= 3 ? 1 : g <= 6 ? 2 : CFG.engMax; };   /* höchstens 3 enge Freunde */
const brAkt = (p, o) => !!(p.nz && p.nz.br && p.nz.br[o.id] > day());

// ---------- Haken people.js relAdd: Deckel, Narbe, Bruch, Hauptfiguren (gibt den neuen Wert zurück) ----------
function rel(a, b, old, d) {   /* ganze Zahlen: speicher.js packt rel nur dann kurz */
  if (d > 0 && old >= CFG.freund && !story(a) && !story(b)) { if (!kin(a, b)) d *= old >= CFG.engAb ? CFG.daempf[1] : CFG.daempf[0]; } else if (d > 0 && loner(a) && !story(a)) d *= CFG.daempf[2];   /* Freundschaft oben wächst langsamer; Einzelgänger brauchen länger */
  const o0 = Math.round(old), f = Math.floor(d), q = d - f; let nv = clamp(o0 + f + (q > 0 && R() < q ? 1 : 0), -100, 100); if (!(d > 0 || d < 0)) return nv;   /* Bruchteile zufällig gerundet (Erwartungswert bleibt) */
  if (d < 0) {
    if (story(a) || story(b)) return old;   /* Hauptfiguren: nichts Negatives */
    if (old <= -20) { const k2 = old <= -30 ? CFG.negD2 : CFG.negD, f2 = Math.floor(d * k2), q2 = d * k2 - f2; nv = clamp(o0 + f2 + (q2 > 0 && R() < q2 ? 1 : 0), -100, 100); }   /* Groll wächst langsamer */
    if (nv <= CFG.feind && old > CFG.feind) { let n = 0; for (const k in a.rel) if (+k !== b.id && a.rel[k] <= CFG.feind) n++; if (n >= HA('bez_feinde')) nv = CFG.feind + 1; }
    return nv;
  }
  const z = a.nz;
  if (z) { if (z.br && z.br[b.id] > day()) nv = Math.min(nv, Math.max(old, HA('bez_bruchRel')));
    const n = z.nb && z.nb[b.id]; if (n && n[1] > day()) nv = Math.min(nv, Math.max(old, n[0])); }
  if ((nv >= CFG.freund && old < CFG.freund) || (nv >= CFG.eng && old < CFG.eng) || nv > CFG.voll) {
    if (!story(a) && !story(b) && !kin(a, b)) {   /* nie senken: der Deckel hält nur das Steigen an */
      if (nv > CFG.voll && hs(Math.min(a.id, b.id), Math.max(a.id, b.id), 17) >= CFG.seele) nv = Math.max(old, CFG.voll);   /* 100 nur für wenige Seelenverwandte */
      if (nv > CFG.voll) { for (const k in a.rel) if (+k !== b.id && a.rel[k] > CFG.voll) { const o = byId(k); if (o && !kin(a, o)) { nv = Math.max(old, CFG.voll); break; } } }
      if (nv >= CFG.eng && old < CFG.eng && zaehle(a, CFG.eng, b.id) >= engCap(a)) nv = Math.max(old, CFG.eng - 1);
      else if (nv >= CFG.freund && old < CFG.freund && zaehle(a, CFG.freund, b.id) >= frCap(a)) nv = Math.max(old, CFG.freund - 1);
    }
  }
  return nv;
}

// ---------- Haken people.js talk ----------
function chem(a, b) {   /* Verschiebung der Gesprächs-Chemie: Paar, Umgang, Stress, raue Schale */
  if (story(a) || story(b)) return 0;
  const ua = umgang(a), ub = umgang(b);
  let v = CFG.chemK + paarChem(a, b) * CFG.chemPaar + (ua + ub - 2 * CFG.ugMitte) * CFG.chemUg - Math.max(0, ((a.stress || 0) + (b.stress || 0)) / 2 - CFG.chemStressAb) * CFG.chemStress;
  const ra = ua <= CFG.rauAb, rb = ub <= CFG.rauAb; if (ra && rb) v += CFG.raue; else if ((ra && ub >= CFG.nettAb) || (rb && ua >= CFG.nettAb)) v += CFG.raueMinus;
  if (brAkt(a, b) || brAkt(b, a)) v -= 2;
  const n = M(); if (n && day() < (n.ab || 0) + CFG.schon) v *= Math.max(0, day() - (n.ab || 0)) / CFG.schon;   /* alte Stände: Verschiebung wächst in 12 Tagen sanft herein */
  return v;
}
function emo(a, b, e) { if (e === 'genervt' && rau(a) && rau(b)) return 'nett'; return e; }   /* zwei Grantler verstehen sich ohne viele Worte */
const schonZeit = () => { const n = M(); return !!n && day() < (n.ab || 0) + CFG.schon; };   /* alte Stände: erste 12 Tage kein Krach, kein Bruch */
function krach(a, b) {   /* auch gute Freunde geraten mal aneinander (Laune, Stress, Chemie) – sonst gäbe es unter Freunden nie Streit */
  if (schonZeit()) return false;
  const r = (relOf(a, b) + relOf(b, a)) / 2; if (r < 30) return false; const nb = a.nz && a.nz.nb && a.nz.nb[b.id]; if (nb && nb[1] - day() > CFG.narbeTage - CFG.ruhe) return false;
  let q = CFG.krach * (1 + Math.max(0, ((a.stress || 0) + (b.stress || 0)) / 2 - 20) / 20); if (rau(a) || rau(b)) q *= 1.6; if (paarChem(a, b) < -1) q *= 1.6; if ((a.mood || 0) + (b.mood || 0) < 0) q *= 1.6; if (kin(a, b)) q *= 0.5;
  return R() < q;
}
function verliebtOk(a, b) { return !allein(a) && !allein(b); }
function talk(a, b, e, ch, where) {
  const n = M(); if (!n || !a || !b) return; const d = day(), ad = a.age >= 18 && b.age >= 18, sx = story(a) || story(b);
  if (ad && !sx) { n.st.e[e] = (n.st.e[e] || 0) + 1; }
  if (sx) return;
  for (const [p, o] of [[a, b], [b, a]]) { const z = nz(p), r = relOf(p, o); if (r > CFG.bekannt || r < -CFG.bekannt || o.id in (z.k || {})) sub(z, 'k')[o.id] = d; if (r >= CFG.eng && nahe(p, o)) z.ef = d; }
  if ((a.act && a.act.type === 'fest' || b.act && b.act.type === 'fest') && ch > 0 && relOf(a, b) < CFG.bekannt) { PE().relAdd(a, b, CFG.festNeu); PE().relAdd(b, a, CFG.festNeu); cnt('festNeu'); }   /* Feste: doppelte Chance */
  if (e !== 'streit' && e !== 'verknallt' && a.age >= 13 && b.age >= 13 && krach(a, b)) { if (ad) { n.st.e[e]--; n.st.e.streit = (n.st.e.streit || 0) + 1; } e = 'krach'; }
  if (e === 'krach') { for (const [p, o] of [[a, b], [b, a]]) { PE().relAdd(p, o, -(8 + ((R() * 6) | 0))); (p.zank || (p.zank = {}))[o.id] = d + 8; try { root.SIM.bubble(p, 'streit', true); } catch (er) { /* egal */ } } streit(a, b); cnt('krach'); return; }
  if ((e === 'streit' || e === 'genervt') && a.age >= 13 && b.age >= 13) { const r0 = (relOf(a, b) + relOf(b, a)) / 2 + (e === 'streit' ? 10 : 0), nb = a.nz && a.nz.nb && a.nz.nb[b.id];
    if (r0 >= CFG.ernstAb && R() < (e === 'streit' ? CFG.ernst : CFG.ernstG) && !(nb && nb[1] - d > CFG.narbeTage - CFG.ruhe)) { streit(a, b); if (e === 'genervt') try { root.SIM.bubble(a, 'streit', true); root.SIM.bubble(b, 'streit', true); } catch (er) { /* egal */ } } else if (e === 'streit') cnt('zank'); }   /* nur unter Bekannten wird aus einem Wortwechsel ein echter Streit */
}
function meidet(a, b) {
  const n = M(); if (!n || !a || !b) return false;
  for (const x of n.z) if ((x.a === a.id && x.b === b.id) || (x.a === b.id && x.b === a.id)) return true;   /* Funkstille */
  if (brAkt(a, b) || brAkt(b, a)) return R() < 0.85;   /* Bruch: man redet kaum noch */
  if (relOf(a, b) <= CFG.feind || relOf(b, a) <= CFG.feind) return R() < CFG.meidFeind;   /* man geht sich aus dem Weg */
  return false;
}

// ---------- Streit, Funkstille, Versöhnung, Bruch (Plan 6.3) ----------
function gemeinsam(a, b) { const s = S(), E = s && s.el && s.el.r; if (!E) return []; return E.filter(r => r.m.includes(a.id) && r.m.includes(b.id)); }
function streit(a, b) {
  const n = M(), d = day(), k = pk(a, b), L = n.sl[k] || (n.sl[k] = []); L.push(d); while (L.length && d - L[0] >= CFG.streitJahr) L.shift(); cnt('streit');
  for (const p of [a, b]) { nz(p).ls = d; p.stress = clamp((p.stress || 0) + 10, 0, 100); }
  if (brAkt(a, b) || brAkt(b, a)) return;   /* schon gebrochen: kein neuer Kreislauf */
  if (L.length >= CFG.streitBruch && !schonZeit()) { bruch(a, b, 3, (relOf(a, b) + relOf(b, a)) / 2 + 10); return; }
  if (n.z.some(x => (x.a === a.id && x.b === b.id) || (x.a === b.id && x.b === a.id))) return;
  const x = { a: a.id, b: b.id, d, bis: d + CFG.funk[0] + ((R() * (CFG.funk[1] - CFG.funk[0] + 1)) | 0), ma: relOf(a, b), mb: relOf(b, a) };
  for (const r of gemeinsam(a, b)) for (const id of r.m) { if (id === a.id || id === b.id) continue; const o = byId(id); if (!o) continue;   /* die Clique merkt es */
    if (st(o, 'herz') >= 7) x.v = 1; else { const w = relOf(o, a) < relOf(o, b) ? a : b; PE().relAdd(o, w, -2); } }
  n.z.push(x); cnt('funk');
}
function versChance(a, b, x) {
  let c = CFG.vers0 + (st(a, 'herz') + st(b, 'herz')) * CFG.versHerz;
  for (const p of [a, b]) if (T(p).includes('gelassen')) c += CFG.versGel;
  if (gemeinsam(a, b).length) c += CFG.versCl;
  const s = S(); if (s && (s.fest || (s.festGlow || 0) > 0)) c *= 3;
  if (x.v) c *= 2; return c * HA('bez_versF');
}
function tagStreit() {
  const n = M(), d = day();
  for (let i = n.z.length - 1; i >= 0; i--) { const x = n.z[i], a = byId(x.a), b = byId(x.b); if (!a || !b) { n.z.splice(i, 1); continue; }
    if (d > x.d && R() < versChance(a, b, x)) { n.z.splice(i, 1); versoehnt(a, b, x); continue; }
    if (d >= x.bis) { n.z.splice(i, 1); if (schonZeit()) { versoehnt(a, b, x); continue; } bruch(a, b, 1, Math.max(x.ma || 0, x.mb || 0) + 10); } }
  for (const k in n.sl) { const L = n.sl[k]; while (L.length && d - L[0] >= CFG.streitJahr) L.shift(); if (!L.length) delete n.sl[k]; }
}
function versoehnt(a, b, x) {
  const d = day(), m = { [a.id]: x.ma, [b.id]: x.mb };
  for (const [p, o] of [[a, b], [b, a]]) { PE().relAdd(p, o, 6); sub(nz(p), 'nb')[o.id] = [Math.max(CFG.bekannt, (m[p.id] || 0) + 10 - HA('bez_narbe')), d + CFG.narbeTage]; mem(p, 'nzVers', o); }
  cnt('vers');
}
function bruch(a, b, why) {
  if (story(a) || story(b)) return; const d = day(), cap = HA('bez_bruchRel'), n = M();
  n.z = n.z.filter(x => !((x.a === a.id && x.b === b.id) || (x.a === b.id && x.b === a.id)));
  for (const [p, o] of [[a, b], [b, a]]) { const z = nz(p); if (relOf(p, o) > cap) p.rel[o.id] = cap; sub(z, 'br')[o.id] = d + HA('bez_bruchTage'); z.lb = d; if (z.nb) delete z.nb[o.id]; mem(p, 'nzBruch', o);
    if (partner(p, o)) z.pk = d;   /* Bruch im Paar → stille Trennung nur über tagTrennung (selten) */
    const jb = p.job ? (root.SIM && root.SIM.bOf(p.job)) : null; if (jb && (jb.paechter === o.id || jb.eigen === o.id)) z.ww = d; }   /* Bruch mit dem Chef → Wunsch nach Stellenwechsel (laufbahn.js) */
  cnt(why === 3 ? 'bruch3' : 'bruch'); if (arguments[3] >= CFG.freund) cnt('bruchFr');
}
function mem(p, k, o) { try { i18n(); PE().mem(p, k, { w: o.id }); } catch (e) { /* egal */ } }

// ---------- Stille Trennung (6.7): nur melden; ausführen darf familie.js (Haken FAM.trennen, sobald es ihn gibt) ----------
function tagTrennung() {
  const s = S(), d = day(); if (!s || d % 6) return; const rate = HA('bez_trennJahr') * 6 / 48;
  for (const p of s.people) { const z = p.nz; if (!z || z.pk == null || !p.fam || !p.fam.pa || p.fam.pa < p.id) continue; const o = byId(p.fam.pa); if (!o) continue;
    if (d - z.pk < 48 || relOf(p, o) >= 20 || relOf(o, p) >= 20) continue;
    if (!HA('bez_trennKinder') && (p.fam.ki || []).some(k => { const c = byId(k); return c && c.age < 16; })) continue;
    if (R() < rate && root.FAM && root.FAM.trennen) { try { root.FAM.trennen(p, o); cnt('trennung'); } catch (e) { /* egal */ } } }
}

// ---------- Rollierende Pflege: Verblassen, 40er-Grenze, Kollegen, Cliquen-Bildung (6.2, 6.4, 6.8) ----------
let JOBX = null, JOBD = -1;
function jobIdx() { const d = day(); if (JOBD === d && JOBX) return JOBX; JOBD = d; JOBX = new Map(); for (const p of S().people) if (p.job) { const l = JOBX.get(p.job); if (l) { if (l.length < 14) l.push(p); } else JOBX.set(p.job, [p]); } return JOBX; }
const NF = new Map();   /* id → [Freunde ≥45, enge ≥75] (nur Anzeige/Laune) */
function pflege(p, d, n) {
  const z = nz(p), last = z.v != null ? z.v : d, dt = Math.max(0, d - last), schon = d < (n.ab || 0) + CFG.schon; z.v = d;
  let kinS = null; try { kinS = root.FAM && p.fam ? root.FAM.kin(p) : null; } catch (e) { kinS = null; }
  const isK = id => (kinS && kinS.has(id)) || (p.fam && p.fam.pa === id);
  let n45 = 0, n75 = 0; const keys = Object.keys(p.rel || {});
  for (const k of keys) { const id = +k, o = byId(id); if (!o) { delete p.rel[k]; continue; } let v = p.rel[k];
    if (!schon && dt > 0 && v > CFG.bekannt && !story(o)) { const lc = z.k && z.k[k] != null ? z.k[k] : (n.ab || 0), still = d - lc - CFG.verblassT;
      if (still > 0) { const tg = Math.min(dt, still), kk = isK(id), v0 = v; const x = (v >= CFG.eng ? CFG.verblassEng : CFG.verblass) * tg; let nv = v - Math.floor(x) - (R() < x - Math.floor(x) ? 1 : 0); nv = Math.max(nv, CFG.bekannt); if (kk) nv = Math.max(nv, Math.min(v, CFG.famMin)); if (nv < v) { p.rel[k] = v = Math.round(nv); if (v < CFG.freund && v0 >= CFG.freund && !kk) cnt('verblasst'); } } }
    else if (!schon && dt > 0 && v < -CFG.bekannt && !(z.br && z.br[k] > d)) { const lc = z.k && z.k[k] != null ? z.k[k] : (n.ab || 0), still = d - lc - CFG.grollT; if (still > 0) { const x = CFG.groll * Math.min(dt, still); p.rel[k] = v = Math.min(-CFG.bekannt, v + Math.floor(x) + (R() < x - Math.floor(x) ? 1 : 0)); } }   /* Groll verblasst auch */
    if (!isK(id)) { if (v >= CFG.freund) n45++; if (v >= CFG.eng) n75++; } }
  NF.set(p.id, [n45, n75, d]);
  if (keys.length > CFG.relMax) {   /* höchstens 40 Einträge: die schwächsten, ältesten fallen raus */
    const c = Object.keys(p.rel).filter(k => !isK(+k) && !(z.br && z.br[k])).map(k => [Math.abs(p.rel[k]) + ((z.k && z.k[k]) || 0) * 0.01, k]).sort((x, y) => x[0] - y[0]);
    for (let i = 0; i < c.length && Object.keys(p.rel).length > CFG.relMax; i++) { delete p.rel[c[i][1]]; if (z.k) delete z.k[c[i][1]]; } }
  if (z.k) for (const k in z.k) if (!(k in p.rel) || Math.abs(p.rel[k]) <= CFG.bekannt && d - z.k[k] > CFG.verblassT) delete z.k[k];
  if (z.br) for (const k in z.br) if (z.br[k] <= d) { delete z.br[k]; }
  if (z.nb) for (const k in z.nb) if (z.nb[k][1] <= d) delete z.nb[k];
  for (const f of ['k', 'br', 'nb']) if (z[f] && !Object.keys(z[f]).length) delete z[f];
  if (z.lb != null && d - z.lb > 12) delete z.lb; if (z.ls != null && d - z.ls > 3) delete z.ls; if (z.ww != null && d - z.ww > 48) delete z.ww;
  if (p.job && !story(p)) for (const o of jobIdx().get(p.job) || []) { if (o === p || story(o)) continue; if (p.rel[o.id] == null) p.rel[o.id] = 10; if (o.rel && o.rel[p.id] == null) o.rel[p.id] = 10; }   /* Kollegen starten bei +10 */
  if (!story(p) && d - (z.c != null ? z.c : -99) >= CFG.clTakt) { z.c = d; try { cliqueBilden(p); } catch (e) { if (root.__NZ_DBG) console.error(e); } }
}
const PERF = { tag: 0, n: 0, max: 0 };
function tag() {
  const s = S(), n = M(); if (!s || !n) return; const t0 = performance.now(), d = day(); i18n();
  if (n.ab == null) n.ab = d;
  tagStreit(); tagTrennung();
  const P = s.people, N = P.length; if (N) { const c = Math.min(N, Math.max(CFG.rollN, Math.ceil(N / CFG.rollDiv))); for (let i = 0; i < c; i++) { const p = P[(n.rp + i) % N]; if (p) pflege(p, d, n); } n.rp = (n.rp + c) % N; }
  const dt = performance.now() - t0; PERF.tag += dt; PERF.n++; if (dt > PERF.max) PERF.max = dt;
}

// ---------- Laune (Haken people.js newDay, 6.6) ----------
function laune(p) {
  if (!p || story(p)) return 0; const z = p.nz, d = day(); let v = 0;
  if (z) { if (z.ls != null && d - z.ls < 2) v -= 1.5; if (z.lb != null && d - z.lb < 10) v += HA('bez_launeBruch'); if (z.tr != null && d - z.tr <= 1) v += 1; if (z.ef != null && d - z.ef <= 1) v += 0.5; }
  if (einsam(p)) { v -= 1; if (p.needs) p.needs.kontakt = Math.min(100, (p.needs.kontakt || 0) + 15); }   /* doppelter Drang unter Leute */
  return v;
}
function einsam(p) { const f = NF.get(p.id); return !!(f && f[0] === 0 && p.age >= 16 && st(p, 'gesellig') >= 6 && !loner(p) && !(p.fam && p.fam.pa)); }

// ---------- Cliquen (6.5): eine Clique ist eine Runde in S.el.r mit typ 'cl' ----------
const ART = ['jugend', 'grantler', 'kollegen', 'eltern', 'stamm', 'nachbar', 'gleich'];
const ORT = { jugend: ['spielhalle', 'arcade', 'eisdiele', 'kiosk', 'records', 'diner'], kollegen: ['imbiss', 'wirtshaus', 'diner', 'pizzeria'], nachbar: [], gleich: ['cafe', 'wirtshaus', 'bowling', 'records'],
  eltern: ['spielplatz', 'cafe', 'eisdiele'], stamm: ['wirtshaus', 'cafe', 'diner'], grantler: ['wirtshaus', 'imbiss', 'diner'] };
const GLEICH = { kegeln: 'bowling', musik: 'records', essen: 'diner', tanz: 'disco', arcade: 'spielhalle', trinken: 'wirtshaus', klatsch: 'cafe' };
const AUSSEN = { kiosk: 1, spielplatz: 1, eisdiele: 1 };
const EL = () => { const s = S(); if (!s.el || typeof s.el !== 'object') s.el = { v: 1, r: [], n: 1, d: -1 }; if (!Array.isArray(s.el.r)) s.el.r = []; if (!s.el.n) s.el.n = 1; return s.el; };
const rundenOf = id => EL().r.filter(r => r.m.includes(id));
const mutual = (a, b) => Math.min(relOf(a, b), relOf(b, a));
const ageOk = (a, b) => { const lo = Math.min(a.age, b.age), d = Math.abs(a.age - b.age); return lo < 13 ? false : lo < 20 ? d <= 3 : lo < 30 ? d <= 10 : d <= 22; };
const homeB = p => p && p.home ? root.SIM.bOf(p.home) : null;
function nahe(a, b) { const x = homeB(a), y = homeB(b); if (!x || !y) return false; return x === y || Math.abs(x.x - y.x) + Math.abs(x.y - y.y) <= 6; }
const kidsU14 = p => !!(p.fam && (p.fam.ki || []).some(k => { const c = byId(k); return c && c.age < 14 && c.home === p.home; }));
function anker(art, p, o) {
  switch (art) {
    case 'jugend': return p.age >= 13 && p.age <= 19 && o.age >= 13 && o.age <= 19;
    case 'grantler': return p.age >= 18 && o.age >= 18 && rau(p) && rau(o);
    case 'kollegen': return p.age >= 18 && !!p.job && p.job === o.job;
    case 'eltern': return kidsU14(p) && kidsU14(o);
    case 'stamm': return p.age >= 50 && o.age >= 50;
    case 'nachbar': return p.age >= 18 && o.age >= 18 && nahe(p, o);
    case 'gleich': return p.age >= 18 && o.age >= 18 && ((p.interests || []).some(i => (o.interests || []).includes(i)) || (!!p.group && p.group === o.group) || ((p.el && p.el.h && o.el && o.el.h) ? p.el.h[0] === o.el.h[0] || p.el.h[0] === o.el.h[1] : false));
  } return false;
}
function cliqueBilden(p) {
  if (!p.home || p.age < 13 || rundenOf(p.id).length >= 2) return null; const s = S(), E = EL();
  const ncl = E.r.reduce((a, r) => a + (r.typ === 'cl' ? 1 : 0), 0); if (ncl >= Math.max(2, Math.round(s.people.length * CFG.clPro100 / 100))) return null;
  const F = []; for (const k in p.rel) { if (p.rel[k] < CFG.clFr) continue; const o = byId(k); if (!o || story(o) || !o.home || o.age < 13 || mutual(p, o) < CFG.clFr || rundenOf(o.id).length >= 2 || !ageOk(p, o) || brAkt(p, o)) continue; F.push(o); }
  if (F.length < 2) return null; F.sort((x, y) => relOf(p, y) - relOf(p, x));
  for (const art of ART) {
    const C = F.filter(o => anker(art, p, o)); if (C.length < 2) continue;
    const ziel = CFG.clStart[0] + ((R() * (CFG.clStart[1] - CFG.clStart[0] + 1)) | 0); let ms = [p]; for (const o of C) { if (ms.length >= ziel + 1) break; if (ms.every(m => m === p || ageOk(m, o) && !brAkt(m, o) && mutual(m, o) > -10)) ms.push(o); }
    for (let g = 0; g < 4; g++) { const keep = ms.filter(m => ms.filter(x => x !== m && mutual(m, x) >= CFG.clFr).length >= 2); if (keep.length === ms.length) break; ms = keep; }   /* jeder mit mindestens 2 anderen befreundet */
    if (ms.length < CFG.clMin || !ms.includes(p)) continue;
    const ids = ms.map(m => m.id); if (E.r.some(r => r.typ === 'cl' && r.m.filter(id => ids.includes(id)).length * 3 >= Math.min(r.m.length, ids.length) * 2)) continue;   /* gibt es schon */
    return neueClique(art, ms);
  }
  return null;
}
function ortWahl(art, ms) {
  const s = S(); let ty = ORT[art] || []; if (art === 'gleich') { const i = (ms[0].interests || []).find(x => ms.every(m => (m.interests || []).includes(x))); if (i && GLEICH[i]) ty = [GLEICH[i]].concat(ty); }
  const hs0 = ms.map(homeB).filter(Boolean); if (!hs0.length) return 0; const cx = hs0.reduce((a, b) => a + b.x, 0) / hs0.length, cy = hs0.reduce((a, b) => a + b.y, 0) / hs0.length;
  for (const t of ty) { let best = null, bd = 1e9; for (const b of s.b) { if (b.t !== t || b.closed) continue; const dd = Math.abs(b.x - cx) + Math.abs(b.y - cy); if (dd < bd && dd < 40) { bd = dd; best = b; } } if (best) return best.id; }
  return 0;   /* kein passender Ort: beim Gastgeber am Gartenzaun */
}
function neueClique(art, ms) {
  const E = EL(), used = new Set(); for (const m of ms) for (const r of rundenOf(m.id)) used.add(r.wd);
  const wds = [0, 1, 2, 3, 4, 5, 6].filter(w => !used.has(w)); if (!wds.length) return null; const wd = wds[(R() * wds.length) | 0], we = wd >= 5;
  const h = art === 'jugend' ? (we ? 14 + ((R() * 6) | 0) / 2 : 15.5 + ((R() * 5) | 0) / 2) : art === 'eltern' ? (we ? 10 + ((R() * 4) | 0) / 2 : 16 + ((R() * 3) | 0) / 2) : art === 'stamm' ? (R() < 0.5 ? 10.5 : 18) : we ? 11 + ((R() * 10) | 0) / 2 : 17.5 + ((R() * 5) | 0) / 2;
  const r = { id: E.n++, typ: 'cl', art, m: ms.map(m => m.id), wd, h, host: ms[0].id, ort: ortWahl(art, ms), last: day(), fehlt: 0, frei: 0, n: 0, seit: day() };
  E.r.push(r); cnt('clique'); return r;
}
function istKind(p) { return p.age < 13; }
function pflegeCl(r) {   /* täglich aus eigenes-leben pflegen(): Auflösen, Verlaufen, Freund eines Freundes */
  const d = day(); r.m = r.m.filter(id => { const q = byId(id); return q && q.home; });
  r.m = r.m.filter(id => { const q = byId(id); return r.m.filter(o => o !== id && brAkt(q, { id: o })).length < 2 && !r.m.some(o => o !== id && ((q.rel && q.rel[o]) || 0) <= CFG.feind); });   /* wer mit zwei Mitgliedern bricht oder einem aus dem Weg geht, bleibt weg */
  if (r.art === 'jugend') r.m = r.m.filter(id => { const q = byId(id), a = q.age; return a < 19 || R() > [0.012, 0.025, 0.05, 0.1][Math.min(3, a - 19)]; });   /* Jugendcliquen verlaufen sich mit 19–22 */
  if (r.m.length < CFG.clMin) { if (r.m.length || r.art === 'jugend') alt(r); return false; }
  if (!r.m.includes(r.host)) r.host = r.m[0];
  if (r.m.length < CFG.clMax && R() < (CFG.clNeu[r.m.length] || 0)) {
    const ms = r.m.map(byId).filter(Boolean); let neu = null;
    for (const m of ms) { for (const k in m.rel) { if (m.rel[k] < CFG.freund || r.m.includes(+k)) continue; const o = byId(k); if (!o || story(o) || !o.home || istKind(o) || rundenOf(o.id).length >= 2 || mutual(m, o) < CFG.freund || !ms.every(x => ageOk(x, o) && !brAkt(x, o))) continue; if (rundenOf(o.id).some(q => q.wd === r.wd)) continue; if (r.art === 'jugend' && o.age > 19) continue; neu = o; break; } if (neu) break; }
    if (neu) { for (const m of ms) { PE().relAdd(neu, m, 10); PE().relAdd(m, neu, 10); } r.m.push(neu.id); r.neu = neu.id; r.neuD = d; mem(neu, 'nzClique', ms[0]); cnt('clNeu'); }
  }
  return true;
}
function alt(r) {
  const n = M(), ids = r.m.slice(); if (r.art === 'jugend') { const all = (r.alle || []).concat(ids).filter((x, i, a) => a.indexOf(x) === i); if (all.length >= 3) n.alt.push({ m: all, d: day(), k: 0 }); while (n.alt.length > 24) n.alt.shift(); }
  for (const id of ids) { const q = byId(id); if (q && r.art === 'jugend') try { PE().mem(q, 'nzAlt', {}); } catch (e) { /* egal */ } }
  cnt('clAus');
}
function treffen(r) {   /* je Takt aus eigenes-leben treffen(): sehr billig, solange nicht der Wochentag/die Stunde passt */
  if (r.wd !== day() % 7 || r.last === day()) return; const h = hour(); if (h < r.h - 0.5 || h > r.h + 1.5) return; r.last = day();
  if (!r.alle) r.alle = r.m.slice(); else for (const id of r.m) if (!r.alle.includes(id)) r.alle.push(id);
  const ms = r.m.map(byId).filter(Boolean), A = root.AKT;
  const da = ms.filter(q => q.home && q.st !== 'away' && !(q.verletzt > 0) && (!A || !A.frei || A.frei(q)) && !(q.el && q.el.grau === day()));
  r.fehlt = ms.length - da.length === 1 ? ms.find(q => !da.includes(q)).id : 0;
  if (da.length < Math.max(2, Math.ceil(ms.length / 2))) { r.aus = day(); return; }
  let b = r.ort ? root.SIM.bOf(r.ort) : null; if (b && (b.closed || !root.SIM.isOpen(b))) { if (b.closed || !b) r.ort = ortWahl(r.art, ms); b = r.ort ? root.SIM.bOf(r.ort) : null; if (b && !root.SIM.isOpen(b)) b = null; }
  let aus = b ? AUSSEN[b.t] || 0 : 1; if (!b) { b = homeB(byId(r.host)) || homeB(da[0]); aus = 1; } if (!b) return;
  for (const q of da) { try { PE().go(q, b, { type: 'freizeit', sub: null, dur: 10, aussen: aus, elr: r.id }); } catch (e) { /* egal */ } }
  const d = day(); for (const x of da) { const z = nz(x); z.tr = d; for (const y of da) if (x !== y) { PE().relAdd(x, y, 2); sub(z, 'k')[y.id] = d; } }
  r.n = (r.n || 0) + 1; r.wo = d; cnt('clTreff');
  if (R() < 0.5) try { root.SIM.bubble(da[(R() * da.length) | 0], 'lachen'); } catch (e) { /* egal */ }
}
function clName(r, p) { const T0 = TXT[LG()]; let s = T0.cl[r.art] || T0.cl.gleich; const b = r.ort ? root.SIM.bOf(r.ort) : null; if (b) { try { s += T0.im + root.SIM.bn(b); } catch (e) { /* egal */ } } else { const h = byId(r.host); if (h) s += p && h.id === p.id ? tx('daheim') : tx('beiN', { n: h.first }); } return s; }

// ---------- Zusammen aufs Fest (6.5), Klassentreffen ----------
let FQ = [];
function onFest() {
  const s = S(); if (!s) return; FQ = EL().r.filter(r => r.m.length >= 3).map(r => r.id);
  const n = M(); for (const a of n.alt) { if (a.k) continue; const ms = a.m.map(byId).filter(Boolean); if (ms.length < 2) continue; const av = ms.reduce((x, q) => x + q.age, 0) / ms.length; if (av < 40) continue; a.k = 1; for (const q of ms) try { PE().mem(q, 'nzKlasse', {}); } catch (e) { /* egal */ } cnt('klasse'); }
}
function zielVon(q) { const a = q.act && q.act.type === 'weg' ? q.act.then : q.act; if (!a || a.type !== 'fest' || a.fx == null) return null; return a; }
function festGruppe(rid) {
  const r = EL().r.find(x => x.id === rid); if (!r) return; const ms = r.m.map(byId).filter(q => q && zielVon(q)); if (ms.length < 2) return;
  const a0 = zielVon(ms[0]), T16 = 16, tg = a0.bid ? root.SIM.bOf(a0.bid) : { see: 1, x: Math.floor(a0.fx / T16), y: Math.floor(a0.fy / T16), fl: a0.fl || 0 }; if (!tg) return;
  ms.slice(1, 6).forEach((q, i) => { const w = (i + 1) * 1.15; try { PE().go(q, tg, { type: 'fest', until: a0.until, aussen: 1, fx: a0.fx + Math.round(Math.cos(w) * 9), fy: a0.fy + Math.round(Math.sin(w) * 6), ncl: r.id }); } catch (e) { /* egal */ } });
  cnt('festGruppe');
}
function tick() { if (!FQ.length) return; for (let i = 0; i < 3 && FQ.length; i++) festGruppe(FQ.shift()); }

// ---------- Partnerwahl (6.7) – Haken familie.js pairOne / partnerFromAfar ----------
function paarV(a, b) {
  let v = 0; for (const k of ['ordnung', 'gesellig', 'mut']) if (Math.abs(st(a, k) - st(b, k)) >= 4) v += CFG.paarGeg; v = Math.min(v, CFG.paarGegMax);   /* ergänzender Gegensatz */
  if (gemeinsam(a, b).length || (a.job && a.job === b.job)) v += CFG.paarCl;
  else { for (const k in a.rel) if (a.rel[k] >= CFG.freund && b.rel && b.rel[k] >= CFG.freund) { v += CFG.paarFof; break; } }
  return v;
}
function netzBezug(a, b) { if (gemeinsam(a, b).length || (a.job && a.job === b.job)) return true; for (const k in a.rel) if (a.rel[k] >= CFG.freund && b.rel && b.rel[k] >= CFG.freund) return true; return false; }   /* LW3-9: wie paarV/onPaar (Clique, Kollegen, Freund eines Freundes) */
function paarOk(a, b) {
  if (allein(a) || allein(b)) return false;
  for (const [p, o] of [[a, b], [b, a]]) { let bf = null, bv = CFG.eng - 1; for (const k in p.rel) if (p.rel[k] > bv && +k !== o.id) { const q = byId(k); if (q && !kin(p, q)) { bv = p.rel[k]; bf = q; } }
    if (bf && relOf(bf, o) < 0 && R() < 0.5) return false; }   /* die beste Freundin mag den Neuen nicht → dauert doppelt so lang */
  if (CFG.paarFremd && !netzBezug(a, b) && R() < CFG.paarFremd) return false;   /* LW3-9: ohne gemeinsame Clique/Stelle/Freunde dauert es länger – Paare entstehen öfter über das Netz */
  return true;
}
function onPaar(e) {
  const a = byId(e.a), b = byId(e.b); if (!a || !b) return;
  const w = e.k === 'partnerAusNachbarort' ? 'zuzug' : gemeinsam(a, b).length ? 'clique' : a.job && a.job === b.job ? 'kollegen' : (() => { for (const k in a.rel) if (a.rel[k] >= CFG.freund && b.rel && b.rel[k] >= CFG.freund) return 'fof'; return 'sonst'; })();
  const n = M(); n.st.pw = n.st.pw || {}; n.st.pw[w] = (n.st.pw[w] || 0) + 1;
}

// ---------- Empfehlung (6.6) – Haken für laufbahn.js (Etappe 3/4), hier nur bereitgestellt ----------
function empfehlung(b, cands, rng) {   /* → { p, von, t: {de,en} } | null; 35 % der freien Stellen */
  const r = rng || R; if (!b || !cands || !cands.length || r() > CFG.empf) return null; let best = null, bv = CFG.freund - 1;
  for (const s of S().people) { if (s.job !== b.id || story(s)) continue; for (const c of cands) { if (c === s || story(c)) continue; const v = mutual(s, c); if (v > bv) { bv = v; best = { p: c, von: s }; } } }
  if (!best) return null; cnt('empf');
  best.t = { de: tx('empf', { a: best.von.first, b: best.p.first }, 'de'), en: tx('empf', { a: best.von.first, b: best.p.first }, 'en') };
  try { i18n(); PE().mem(best.p, 'nzEmpf', { w: best.von.id }); } catch (e) { /* egal */ }
  return best;
}
function chefF(p, chef) { if (!p || !chef) return 1; if (brAkt(p, chef)) return CFG.chefBruch; return mutual(p, chef) >= CFG.freund ? CFG.chefPlus : 1; }
function wechselWunsch(p) { return !!(p && p.nz && p.nz.ww != null && day() - p.nz.ww <= 48); }

// ---------- Akte „Meine Leute“ (Zeilen vor den Runden; ab Vertrauter Rang, ab Freund „aus dem Weg“) ----------
const names = L => { const a = L.map(q => q.first); return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + tx('und') + a[a.length - 1]; };
function akte(p, lv) {
  if (!p || story(p)) return []; const out = [], d = day(), ton = tonOf(p), z = p.nz || {};
  const fr = []; for (const k in p.rel) { const o = byId(k); if (!o) continue; if (p.rel[k] >= CFG.eng && !kin(p, o)) fr.push([p.rel[k], o]); }
  fr.sort((x, y) => y[0] - x[0]);
  if (lv >= 2 && fr.length) { const b = fr[0][1]; out.push([tx(b.sex === 'f' ? 'bf_f' : 'bf_m'), b.first]); if (fr.length > 1) out.push([tx('eng'), names(fr.slice(1, 3).map(x => x[1]))]); }
  if (lv >= 2 && z.nb) { const v = Object.keys(z.nb).map(byId).filter(Boolean).filter(o => z.nb[o.id][1] - d > CFG.narbeTage - 12 && !brAkt(p, o)); if (v.length) out.push([tx('vtL'), tx('vt', { n: names(v.slice(0, 2)), ton })]); }
  if (lv >= 3) {
    const br = z.br ? Object.keys(z.br).filter(k => z.br[k] > d).map(byId).filter(Boolean) : []; if (br.length) out.push([tx('brL'), tx('br', { n: names(br.slice(0, 2)), pr: tx(p.sex === 'f' ? 'sie' : 'er'), ton })]);
    const fs = (M() ? M().z : []).filter(x => x.a === p.id || x.b === p.id).map(x => byId(x.a === p.id ? x.b : x.a)).filter(Boolean); if (fs.length) out.push([tx('fsL'), tx('fs', { n: names(fs.slice(0, 2)), ton })]);
    const aw = []; for (const k in p.rel) if (p.rel[k] <= CFG.feind) { const o = byId(k); if (o && !br.includes(o)) aw.push(o); }
    if (aw.length) out.push([tx('awL'), tx('aw', { n: names(aw.slice(0, 2)), ton })]);
  }
  if (lv >= 1) { const f = NF.get(p.id), n45 = f ? f[0] : zaehle(p, CFG.freund, -1);
    if (n45 === 0 && loner(p)) out.push([tx('solo'), tx('eg', { ton })]); else if (einsam(p)) out.push([tx('einsamL'), tx('einsam', { ton })]); }
  return out;
}

// ---------- Messwerte (Plan 9.1, nur Test) ----------
function messen(snap) {
  const s = S(), P = s.people.filter(p => !story(p)), A = P.filter(p => p.age >= 18), med = L => { if (!L.length) return 0; const a = L.slice().sort((x, y) => x - y); return a[a.length >> 1]; };
  const eng = [], fr = [], ohneEng = [], solo = []; let f100 = 0, fAll = 0, aw = 0, nRau = 0, rauOk = 0;
  for (const p of A) { let n45 = 0, n75 = 0; for (const k in p.rel) { const o = byId(k); if (!o || story(o) || kin(p, o)) continue; const v = p.rel[k]; if (v >= CFG.freund) { n45++; fAll++; if (v >= 100) f100++; } if (v >= CFG.eng) n75++; }
    eng.push(n75); fr.push(n45); if (!n75) ohneEng.push(p); if (!n45) solo.push(p);
    if (Object.keys(p.rel).some(k => p.rel[k] <= CFG.feind) || (p.nz && p.nz.br && Object.keys(p.nz.br).some(k => p.nz.br[k] > day()))) aw++;
    if (rau(p)) { nRau++; for (const k in p.rel) if (p.rel[k] >= CFG.freund) { const o = byId(k); if (o && rau(o)) { rauOk++; break; } } } }
  const cl = EL().r.filter(r => r.m.length >= 3), inCl = new Set(); for (const r of cl) for (const id of r.m) inCl.add(id);
  const sizes = cl.map(r => r.m.length), clOnly = EL().r.filter(r => r.typ === 'cl');
  const e = M().st.e, tot = Object.values(e).reduce((a, b) => a + b, 0) || 1, pc = k => +(100 * (e[k] || 0) / tot).toFixed(1);
  const n = M(); const singles = A.filter(p => !(p.fam && p.fam.pa)).length;
  const out = { pop: s.people.length, adults: A.length, gut: +(pc('herz') + pc('lachen') + pc('verknallt')).toFixed(1), nett: pc('nett'), schief: +(pc('naja') + pc('genervt')).toFixed(1), streitPct: pc('streit'), gespr: tot,
    engMed: med(eng), engMax: Math.max(0, ...eng), ohneEngPct: +(100 * ohneEng.length / Math.max(1, A.length)).toFixed(1), soloPct: +(100 * solo.length / Math.max(1, A.length)).toFixed(1), soloZufr: solo.length ? +(100 * solo.filter(p => loner(p) || (p.mood || 0) >= 0).length / solo.length).toFixed(0) : 0,
    frMed: med(fr), frMax: Math.max(0, ...fr), f100Pct: +(100 * f100 / Math.max(1, fAll)).toFixed(1), awPct: +(100 * aw / Math.max(1, A.length)).toFixed(1),
    inCliquePct: +(100 * P.filter(p => p.age >= 13 && inCl.has(p.id)).length / Math.max(1, P.filter(p => p.age >= 13).length)).toFixed(1), clGroesseMed: med(sizes), clMin: sizes.length ? Math.min(...sizes) : 0, clMax: sizes.length ? Math.max(...sizes) : 0,
    clPro100: +(100 * cl.length / Math.max(1, s.people.length)).toFixed(1), losePro100: +(100 * clOnly.length / Math.max(1, s.people.length)).toFixed(1), clArt: clOnly.reduce((o, r) => (o[r.art] = (o[r.art] || 0) + 1, o), {}),
    rauMitRauPct: nRau ? +(100 * rauOk / nRau).toFixed(0) : null, rau: nRau, ugHist: A.reduce((o, p) => { const u = Math.floor(umgang(p)); o[u] = (o[u] || 0) + 1; return o; }, {}), singlesPct: +(100 * singles / Math.max(1, A.length)).toFixed(1), alleinPct: +(100 * A.filter(allein).length / Math.max(1, A.length)).toFixed(1),
    zaehler: Object.assign({}, n.st, { e: undefined }), versPct: (n.st.vers || n.st.bruch) ? +(100 * (n.st.vers || 0) / ((n.st.vers || 0) + (n.st.bruch || 0) + (n.st.bruch3 || 0))).toFixed(0) : null,
    stressAvg: +(A.reduce((x, p) => x + (p.stress || 0), 0) / Math.max(1, A.length)).toFixed(1), moodAvg: +(A.reduce((x, p) => x + (p.mood || 0), 0) / Math.max(1, A.length)).toFixed(2),
    perfMs: PERF.n ? +(PERF.tag / PERF.n).toFixed(2) : 0, perfMax: +PERF.max.toFixed(1) };
  if (snap) {   /* Freundschaften aus dem Schnappschuss, die vorbei sind; neue Freunde seit dem Schnappschuss */
    let alt = 0, weg = 0, weg30 = 0; const neu = new Set();
    for (const p of A) { const o0 = snap[p.id]; if (!o0) continue; for (const k of o0) { const o = byId(k); if (!o) continue; alt++; if (relOf(p, o) < CFG.freund) weg++; if (relOf(p, o) < 30) weg30++; } for (const k in p.rel) if (p.rel[k] >= CFG.freund && !o0.includes(+k)) { const o = byId(k); if (o && !kin(p, o) && !story(o)) neu.add(p.id); } }
    out.freundVorbeiPct = alt ? +(100 * weg / alt).toFixed(1) : null; out.freundVorbei30Pct = alt ? +(100 * weg30 / alt).toFixed(1) : null; out.neuFreundPct = +(100 * neu.size / Math.max(1, A.filter(p => snap[p.id]).length)).toFixed(1);
  }
  return out;
}
function schnapp() { const o = {}; for (const p of S().people) { if (story(p) || p.age < 18) continue; o[p.id] = Object.keys(p.rel).filter(k => p.rel[k] >= CFG.freund).map(Number).filter(id => { const q = byId(id); return q && !kin(p, q) && !story(q); }); } return o; }

// ---------- Anschluss ----------
let hk = false;
(function warte(n) {
  try { if (!hk && root.G && root.G.on) { hk = true; i18n();
    root.G.on('event', e => { if (!root.NETZ) return; if (e && e.type === 'day') { try { tag(); } catch (er) { console.warn('NETZ tag', er); } } });
    root.G.on('event', e => { if (!e || !root.NETZ) return; try { if (e.type === 'fest') onFest(); else if (e.type === 'fam' && (e.k === 'paar' || e.k === 'partnerAusNachbarort')) onPaar(e); } catch (er) { /* egal */ } }); } } catch (e) { hk = false; }
  if (!hk && n < 240) setTimeout(() => warte(n + 1), 250);
})(0);
root.NETZ = { CFG, TXT, MEMTX, tx, rel, chem, emo, talk, meidet, laune, einsam, umgang, allein, verliebtOk, paarV, paarOk, empfehlung, chefF, wechselWunsch, akte, clName, treffen, pflegeCl, tick, tag, messen, schnapp, perf: PERF,
  kin, nf: id => NF.get(id), i18n,
  dbg: { streit: (a, b) => { const A = byId(a), B = byId(b); if (A && B) streit(A, B); return M().z.length; }, bruch: (a, b) => { const A = byId(a), B = byId(b); if (A && B) bruch(A, B, 1); }, vers: (a, b) => { const A = byId(a), B = byId(b); if (A && B) versoehnt(A, B, { ma: relOf(A, B), mb: relOf(B, A) }); }, clique: id => { const p = byId(id); return p ? cliqueBilden(p) : null; }, fest: onFest, pflege: id => { const p = byId(id); if (p) pflege(p, day(), M()); } } };
})(typeof window !== 'undefined' ? window : globalThis);
