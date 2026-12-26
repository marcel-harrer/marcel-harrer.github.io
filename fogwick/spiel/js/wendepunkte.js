/* Fogwick 1985 – Wendepunkte, kleine Ziele, Lebens-Siegel, eine Härte-Tabelle (Lebenswege 3, Etappe 6). Marker LW3-6. window.WEND, window.WP
   Plan: /home/claude/konzept/Lebenswege 3 Gesamtplan.md (7 V3/V5/V7, 8 Härte-Regler, 9 Zeile „6 – Wendepunkte, Träume, Ziele“), Lebenswege 2.md 3.1 und 6.
   1) EINE Härte-Tabelle WP.HAERTE (vorher WG.HAERTE in werdegang.js + WP.HAERTE in netz.js): Normal = 0 (warm), Hardcore = 1 nur vorbereitet.
      Hardcore wirkt erst, wenn WP.HAERTE.frei = true UND WP.haerte bzw. S.lw3h = 1 – heute nie (kein Knopf, kein Brief).
   2) Wendepunkte mit Takt: rund 1 je Person und Jahr (ab 16). Erkannt aus anderen Systemen (Abschluss, Meisterbrief, Heimkehr, Partner, Kind, Chef,
      eigener Laden, eigenes Haus, Jobverlust, Trennung, Bruch, neue Clique, Erbschaft/Lotto) – fehlt einer, kommt ein eigener (Glücksfall, Lob,
      alter Freund, neues Steckenpferd, kleine Erbschaft, Tief mit Erholung, Grippe, Pech). Stärke 1–3, Normal lässt nur 1–2 zu.
      Nie zwei schlechte hintereinander, nie zwei schwere kurz hintereinander, nie Geld unter 0 durch Pech, nie ein Fenster: nur Erinnerung (Akte),
      selten eine stille Zeile im Glocken-Stapel (nur bei vertrauten Leuten, höchstens 2 je Tag, gebündelt).
   3) Umdenken: wer lange „Laden“ will und wenig Drang hat, findet ein anderes Ziel (Karriere, Familie, Ruhe, Haus) – Zielverteilung breiter (V7).
   4) Kleine Ziele (Garten, Hütte, Stammtisch, Enkel) und Lebens-Siegel im Lebensbuch (goldenes Wachs, lebenswege.js akte):
      Ruhestand im eigenen Haus (zählt als Lebensziel), Nachfolge, In gute Hände gegeben, Meisterbrief, Heimkehr, Familie, Ruhe, In der Führung, Traum zum Beruf.
   Spielstand: p.wp = { v, d0, n, l, ls, lg, nx, e: [[Tag, id, Stärke, ±1, eigen]], z: [Schnappschuss], s: {Siegel: Tag}, kz, kzd, zl, t: [von, bis, Höhe, Art] }
               S.wp = { v, ab, ld, n: {Zähler}, nd: [Tag, Meldungen] }. Alte Stände: still nachgetragen (Schnappschuss, Siegel „schon länger“), 12 Tage Schonfrist.
   Rechenzeit: 1× je Spieltag O(N) mit kleinen Vergleichen (keine Pfadsuche, kein DOM). Messschalter: window.WEND_AUS = true → nichts Neues. */
(function (root) {
'use strict';
const W = root, G = () => W.G, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const day = () => (S() ? S().day | 0 : 0);
const en = () => W.LANG === 'en';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const R = () => Math.random();
const aus = () => !!W.WEND_AUS;
const story = p => !p || !!(p.main || p.key || p.pate || p.story);
const st = (p, k) => { const s = p && p.stats; return s && s[k] != null ? s[k] : 5; };
const byId = id => (id ? safe(() => SIM().personById(+id), null) : null);
const bOf = id => (id ? safe(() => SIM().bOf(id), null) : null);
const hz = (a, b) => { let h = (Math.imul((a >>> 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul((b | 0) + 1, 40503)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const seedOf = p => (p.seed || (p.id || 1) * 2654435761) >>> 0;
const L = (de, en_) => ({ de, en: en_ });
const tx = (o, v) => { let s = o ? (en() ? o.en : o.de) : ''; if (v) s = s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m)); return s; };

/* ---------- 1) Härte-Regler (Plan 8): EINE Tabelle für alle Lebens-Systeme ---------- */
/* Präfix = Besitzer: wg_ werdegang.js · bez_ netz.js/familie.js · wp_ wendepunkte.js · tal_ talente.js · übrige Zeilen: Plan 8, vorbereitet (fragt noch niemand ab). */
const WP = W.WP = W.WP || {};
WP.HAERTE = {
  stufe: 0, frei: false,   /* frei = false: Hardcore ist vorbereitet, aber nicht aktiv (WP.stufe() bleibt 0) */
  T: [
    { /* 0 = Normal (jetzt, warm) */
      wg_kostgeld: 0.3, wg_starthilfe: [0, 100, 300, 800, 2000], wg_startReserve: 300, wg_startAnteil: 0.5,
      bez_bruchRel: 10, bez_bruchTage: 96, bez_narbe: 10, bez_feinde: 2, bez_trennJahr: 0.015, bez_trennKinder: 0, bez_launeBruch: -1.5, bez_versF: 1, bez_mobbing: 0,
      wp_maxSt: 2, wp_zweiNeg: 0, wp_negAnteil: 0.42, wp_tiefMax: 3.6, wp_tiefTage: [9, 16], wp_krankTage: [5, 8], wp_pechMax: 550, wp_pechAnteil: 0.35, wp_geldMin: 0, wp_schwerAbstand: 48,
      tal_ersatzTage: [96, 144], tal_berufAlter: 45,
      geld_stuetze: 48, geld_stuetzeTilg: 10, /* LW3-8: sanfter Boden (wohlstand.js tag) – nach 48 Tagen an der Untergrenze Gemeindedienst, tilgt 10 G/Tag bis 0 */
      geld_boden: -1500, raeumung: 0, krank_schwer: 0, tod_frueh: 0, ende_ab: 72, unfall_folgen: 0, kuendigung: 0, pleite_jahre: 0, bildung_abbruch: 0, vertretung: 0.8, sucht: 0, recht: 0, wegzug_bitter: 0, stip_knapp: 0, nein_folgen: 0,
    },
    { /* 1 = Hardcore (später, nicht aktiv): schwerere Wendepunkte, zwei schlechte in Folge möglich, Räumung, Tod, Kündigung … */
      wg_kostgeld: 0.4, wg_starthilfe: [0, 50, 150, 500, 1500], wg_startReserve: 600, wg_startAnteil: 0.35,
      bez_bruchRel: -40, bez_bruchTage: 240, bez_narbe: 20, bez_feinde: 4, bez_trennJahr: 0.04, bez_trennKinder: 1, bez_launeBruch: -2.5, bez_versF: 0.6, bez_mobbing: 1,
      wp_maxSt: 3, wp_zweiNeg: 1, wp_negAnteil: 0.55, wp_tiefMax: 5.5, wp_tiefTage: [14, 30], wp_krankTage: [8, 20], wp_pechMax: 1500, wp_pechAnteil: 0.8, wp_geldMin: -1500, wp_schwerAbstand: 12,
      tal_ersatzTage: [72, 120], tal_berufAlter: 35,
      geld_stuetze: null, geld_stuetzeTilg: 0, /* LW3-8: Hardcore – kein Gemeindedienst, wer unten ist, bleibt unten */
      geld_boden: null, raeumung: 1, krank_schwer: 1, tod_frueh: 1, ende_ab: 0, unfall_folgen: 1, kuendigung: 1, pleite_jahre: 3, bildung_abbruch: 1, vertretung: 0, sucht: 1, recht: 1, wegzug_bitter: 1, stip_knapp: 1, nein_folgen: 1,
    },
  ],
};
WP.stufe = () => { const H = WP.HAERTE, s = S(); if (!H.frei) return 0; const lv = WP.haerte != null ? WP.haerte : s && s.lw3h != null ? s.lw3h : H.stufe; return H.T[lv | 0] ? lv | 0 : 0; };
WP.h = k => { const H = WP.HAERTE, t = H.T[WP.stufe()] || H.T[0]; return t[k] !== undefined ? t[k] : H.T[0][k]; };
const HA = k => WP.h(k);
/* LW3-8: Beginn des Gemeindedienstes (wohlstand.js) – nur eine stille Zeile im Stapel, kein Brief */
WP.stuetzeNeu = p => { const s = S(); if (!s || s.fresh || story(p)) return; const N = W.NEWS; if (!N || !N.add) return; const n = (p.first || '') + ' ' + (p.last || '');
  safe(() => N.add({ k: 'lw3stz', cat: 'familie', ic: 'schild', col: 'blau', who: [p.id], t: { de: n + ' hilft jetzt im Gemeindedienst mit – ein kleiner Tagelohn vom Land, damit die Schulden schrumpfen.', en: n + ' now helps out with community service – a small day wage from the county to shrink the debts.' } })); };

/* ---------- Stellschrauben [S] ---------- */
const CFG = { schon: 12, ab: 16, gap: [36, 64], retry: 6, freundRel: [8, 44], newsMax: 2, newsLv: 2, schwerNeg: 96,
  gleich: 96, neu: 12, umTakt: 6, umAb: 18, umCh: 0.17, umDrang: 9, /* LW3-7: 36/0,07/8 → 18/0,17/9 (Laden-Ziel ohne Aussicht: früher umdenken; erfüllt ≥ 60 %) */ umAlter: [22, 62], kzAb: 25, gartenTage: 36, huetteTage: 36, ruheAb: 50, ruheTage: 40, ruheFr: 2, eMax: 8 };

/* ---------- Texte DE/EN (Entwurf, Fable überarbeitet; Eigennamen englisch) ---------- */
/* LW3-6-TEXT Anfang */
const TXT = {
  siegel: {
    ruhestand: L('Ruhestand im eigenen Haus', 'Retired in a Home of Their Own'), nachfolge: L('Den Betrieb übernommen', 'Took Over the Business'), uebergabe: L('In gute Hände gegeben', 'Handed On in Good Hands'),
    meister: L('Meisterbrief', 'Master Papers'), heimkehr: L('Heimgekehrt', 'Back Home'), familie: L('Eine eigene Familie', 'A Family of Their Own'), ruhe: L('Zur Ruhe gefunden', 'Found Their Peace'),
    chef: L('Führt ein Team', 'Leading a Team'), traumberuf: L('Traum zum Beruf gemacht', 'Made the Dream a Job'),
    garten: L('Der eigene Garten', 'A Garden of Their Own'), huette: L('Die eigene Hütte', 'A Cabin of Their Own'), stammtisch: L('Ein Platz am Stammtisch', 'A Seat with the Regulars'), enkel: L('Enkel auf dem Schoß', 'Grandkids on the Knee'),
  },
  klein: L('Kleines Ziel', 'Small goal'), offen: L('noch offen', 'not yet'), alt: L('schon länger her', 'a while back'), zeile: L('Siegel „{x}“', 'Seal “{x}”'),
  news: {
    gluecksfall: L('{n} hat Glück gehabt – heute lacht das ganze Haus.', 'Luck smiled on {n} today – the whole house is laughing.'),
    erbschaft: L('{n} hat von einer Großtante in Riverbend etwas geerbt.', '{n} has inherited a little from a great-aunt in Riverbend.'),
    tief: L('{n} hat es gerade schwer. Gute Freunde sind jetzt da.', '{n} is having a hard time. Good friends are close by.'),
    freund: L('{n} hat einen alten Freund wiedergefunden – als wär’s gestern gewesen.', '{n} has found an old friend again – like no time had passed.'),
  },
  bun: L('{n} Wendepunkte im Leben der Leute', '{n} turning points in people’s lives'),
};
const MEMTX = {   /* Erinnerungen (sim.js memText → I18N s_m_<k>), {n} = Name (m.w), {b} = Gebäude (m.t) */
  de: { s_m_wpGlueck0: 'hat beim Preisausschreiben der Gazette gewonnen – ein schönes Sümmchen', s_m_wpGlueck1: 'hat auf dem Dachboden alte Münzen gefunden – die waren etwas wert', s_m_wpGlueck2: 'hat bei der Tombola den Hauptpreis gezogen',
    s_m_wpLob: 'wurde bei der Arbeit ({b}) vor allen gelobt – das tat gut', s_m_wpFreund: '{n} hat sich nach langer Zeit gemeldet – fast wie früher', s_m_wpHobby: 'hat ein neues Steckenpferd entdeckt – und ist hin und weg',
    s_m_wpErbe: 'hat von einer Großtante in Riverbend geerbt – ein stiller Gruß von weit her', s_m_wpTief: 'hatte eine schwere Zeit – {n} war da', s_m_wpTief0: 'hatte eine schwere Zeit – und hat sie allein gemeistert', s_m_wpTiefAus: 'lacht wieder – die schwere Zeit ist vorbei',
    s_m_wpKrank: 'lag ein paar Tage mit Grippe flach – Tee, Decke, Geduld', s_m_wpPech0: 'das Auto hat gestreikt – die Werkstatt war nicht billig', s_m_wpPech1: 'das Dach war undicht – die Reparatur ging ins Geld', s_m_wpPech2: 'die Waschmaschine hat den Geist aufgegeben – ausgerechnet jetzt',
    s_m_wpUm_karriere: 'hat umgedacht: kein eigener Laden – lieber in der Arbeit weiterkommen', s_m_wpUm_ruhe: 'hat umgedacht: kein eigener Laden – Ruhe und gute Leute reichen', s_m_wpUm_familie: 'hat umgedacht: Die Familie zählt jetzt mehr als ein eigener Laden', s_m_wpUm_haus: 'hat umgedacht: lieber ein eigenes Dach als ein eigener Laden',
    s_m_wpS: 'ein neues Siegel im Lebensbuch – darauf darf man stolz sein', s_m_wpKz: 'ein kleines Ziel erreicht – manchmal sind es die kleinen Dinge', s_m_famTrennung: 'geht jetzt getrennte Wege mit {n} – ohne Groll' },
  en: { s_m_wpGlueck0: 'won the Gazette prize draw – a tidy little sum', s_m_wpGlueck1: 'found old coins in the attic – worth a fair bit', s_m_wpGlueck2: 'drew the top prize at the raffle',
    s_m_wpLob: 'was praised in front of everyone at work ({b}) – that felt good', s_m_wpFreund: '{n} got in touch after all this time – almost like the old days', s_m_wpHobby: 'found a new hobby – and is completely smitten',
    s_m_wpErbe: 'came into an inheritance from a great-aunt in Riverbend – a quiet hello from far away', s_m_wpTief: 'went through a hard time – {n} was there', s_m_wpTief0: 'went through a hard time – and came through it alone', s_m_wpTiefAus: 'is smiling again – the hard time is over',
    s_m_wpKrank: 'was down with the flu for a few days – tea, blanket, patience', s_m_wpPech0: 'the car broke down – the garage wasn’t cheap', s_m_wpPech1: 'the roof leaked – the repair cost a pretty penny', s_m_wpPech2: 'the washing machine gave up the ghost – now of all times',
    s_m_wpUm_karriere: 'had a change of heart: no shop of their own – getting ahead at work instead', s_m_wpUm_ruhe: 'had a change of heart: no shop of their own – peace and good people are enough', s_m_wpUm_familie: 'had a change of heart: family matters more now than a shop', s_m_wpUm_haus: 'had a change of heart: a roof of their own rather than a shop',
    s_m_wpS: 'a new seal in the life book – something to be proud of', s_m_wpKz: 'reached a small goal – sometimes it’s the little things', s_m_famTrennung: 'has gone separate ways with {n} – no hard feelings' },
};
/* LW3-6-TEXT Ende */
const ICON = { ruhestand: 'bank', nachfolge: 'schluessel', uebergabe: 'schluessel', meister: 'hammer', heimkehr: 'koffer', familie: 'herz', ruhe: 'blatt', chef: 'stern', traumberuf: 'note',
  garten: 'blatt', huette: 'haus', stammtisch: 'koepfe', enkel: 'herz' };
const KLEIN = ['garten', 'huette', 'stammtisch', 'enkel'];

/* ---------- Zähler ---------- */
function SW() { const s = S(); if (!s) return null; if (!s.wp || typeof s.wp !== 'object') s.wp = { v: 1, ab: s.day | 0, ld: -1, n: {}, nd: [-1, 0] }; if (!s.wp.n) s.wp.n = {}; if (!s.wp.nd) s.wp.nd = [-1, 0]; return s.wp; }
const zaehl = (k, v) => { const o = SW(); if (o) o.n[k] = (o.n[k] || 0) + (v == null ? 1 : v); };

/* ---------- Hilfen ---------- */
const kids = p => ((p.fam && p.fam.ki) || []).length;
const paired = p => !!(p.fam && p.fam.pa && ['p', 'v', 'e'].includes(p.fam.st));
const lvl = p => safe(() => W.LW.lvlK(p), Math.min(5, Math.floor(Math.max(p.favMax || 0, p.fav || 0) / 20)));
const mem = (p, k, o) => safe(() => PE().mem(p, k, o || {}));
const bubble = (p, k) => safe(() => SIM().bubble(p, k, false));
const relAdd = (a, b, v) => safe(() => PE().relAdd(a, b, v));
const gap = p => CFG.gap[0] + Math.floor(hz(seedOf(p), (p.wp && p.wp.n) || 0) * (CFG.gap[1] - CFG.gap[0] + 1));
const eigenheim = p => safe(() => { const v = W.ZL.pSprosse(p); return v === 2 || v === 4; }, false);
function clMap() { const s = S(), M = new Map(), E = s && s.el && s.el.r; if (!Array.isArray(E)) return M; for (const r of E) { if (r.typ !== 'cl' || !Array.isArray(r.m)) continue;
  for (const id of r.m) { const o = M.get(id) || { n: 0, stamm: 0 }; o.n++; if (r.art === 'stamm' || r.art === 'kollegen') o.stamm = 1; M.set(id, o); } } return M; }
function nfMap() { const s = S(), M = new Map(); if (!s) return M; for (const b of s.b) { const v = b.nfV; if (!v) continue; if (v.n) M.set(v.n, 'nachfolge'); if (v.r && !M.has(v.r)) M.set(v.r, 'uebergabe'); } return M; }
const brN = p => (p.nz && p.nz.br ? Object.keys(p.nz.br).length : 0);
function snap(p, C) { const w = p.wohl || {}, f = p.fam || {}; return [p.brief ? p.brief.s | 0 : 0, p.edu | 0, p.heimD | 0, f.st || 's', kids(p), w.rg | 0, p.job ? 1 : 0, p.pacht ? 1 : 0, brN(p), (C.get(p.id) || { n: 0 }).n, eigenheim(p) ? 1 : 0, f.pa || 0]; }

/* ---------- Person anlegen (still, auch für alte Stände) ---------- */
function init(p, d, C, NF) { if (p.wp && p.wp.v === 1) return p.wp;
  const w = p.wp = { v: 1, d0: d, n: 0, l: -99, ls: 0, lg: 0, nx: d + CFG.schon + Math.floor(hz(seedOf(p), 61) * 48), e: [], z: snap(p, C), s: {}, kz: '' };
  siegelPruefen(p, w, d, C, NF, true); return w; }

/* ---------- 2) Wendepunkt eintragen ---------- */
const STAERKE = { abschluss: [1, 1], meister: [2, 1], heimkehr: [1, 1], partner: [2, 1], hochzeit: [2, 1], kind: [2, 1], chef: [2, 1], laden: [2, 1], eigenheim: [2, 1], erbschaftW: [2, 1], lotto: [2, 1], clique: [1, 1],
  jobweg: [2, -1], trennung: [2, -1], abschied: [2, -1], bruch: [1, -1] };
function eintragen(p, w, id, sk, sg, eigen) { const d = day(); sk = Math.min(sk, HA('wp_maxSt'));
  { const v0 = w.e.length ? w.e[w.e.length - 1] : null;   /* Normal: nie zwei schwere schlechte kurz hintereinander – kommt aus einem anderen System ein zweiter Schlag (Betrieb zu, Abschied), fängt das Umfeld ihn ab */
    if (!HA('wp_zweiNeg') && sg < 0 && sk >= 2 && v0 && v0[3] < 0 && v0[2] >= 2 && d - v0[0] < CFG.schwerNeg) { sk = 1; p.mood = clamp((p.mood || 0) + 1.5, -10, 10); if (w.t && w.t[3] === 'tief') w.t[2] = +(w.t[2] * 0.5).toFixed(2); zaehl('gemildert'); } }
  w.n++; w.e.push([d, id, sk, sg, eigen ? 1 : 0]); if (w.e.length > CFG.eMax) w.e.splice(0, w.e.length - CFG.eMax);
  const vor = w.e.length >= 2 ? w.e[w.e.length - 2] : null; if (vor && vor[3] < 0 && sg < 0 && vor[2] >= 2 && sk >= 2 && d - vor[0] < CFG.schwerNeg) zaehl('zweiSchwer');
  if (vor && vor[3] < 0 && sg < 0) zaehl('zweiNeg');
  w.l = d; w.ls = sk; w.lg = sg; w.nx = d + gap(p); zaehl('wp'); zaehl('wp_' + id); zaehl(eigen ? 'wpEigen' : 'wpErkannt'); zaehl('st' + sk); }
function melden(p, k) { if (story(p) || lvl(p) < CFG.newsLv || !W.NEWS || !TXT.news[k]) return; const o = SW(), d = day(); if (o.nd[0] !== d) o.nd = [d, 0]; if (o.nd[1] >= CFG.newsMax) return; o.nd[1]++; zaehl('news');
  safe(() => W.NEWS.add({ k: 'wl_wp', cat: 'meldung', ic: k === 'tief' ? 'wolke' : 'herz', col: k === 'tief' ? 'blau' : 'gelb', t: { de: TXT.news[k].de.replace('{n}', p.first), en: TXT.news[k].en.replace('{n}', p.first) }, bun: { de: TXT.bun.de, en: TXT.bun.en } })); }

/* ---------- Erkennen (aus anderen Systemen, nur Unterschiede zum Schnappschuss) ---------- */
function erkennen(p, w, d, C) { const a = w.z, b = snap(p, C); w.z = b; let best = null;
  const nimm = id => { const S0 = STAERKE[id]; if (!best || S0[0] > STAERKE[best][0]) best = id; };
  if (b[0] > a[0]) nimm(b[0] >= 2 ? 'meister' : 'abschluss'); else if (b[1] > a[1]) nimm('abschluss');
  if (b[2] && b[2] !== a[2]) nimm('heimkehr');
  if (b[11] && b[11] !== a[11]) nimm('partner'); else if (b[3] === 'e' && a[3] !== 'e' && b[11]) nimm('hochzeit');
  if ((b[3] === 'w' || b[3] === 'f') && a[3] !== b[3] && a[3] !== 'w' && a[3] !== 'f') nimm('abschied'); else if (!b[11] && a[11] && a[3] !== 'w' && a[3] !== 'f') nimm('trennung');
  if (b[4] > a[4]) nimm('kind');
  if (b[5] >= 5 && a[5] < 5) nimm('chef');
  if (b[7] && !a[7]) nimm('laden'); else if (!b[6] && a[6] && !b[7] && p.role === 'erwachsen' && (p.age || 0) < 63) nimm('jobweg');
  if (b[10] && !a[10]) nimm('eigenheim');
  if (b[8] > a[8]) nimm('bruch');
  if (b[9] > 0 && a[9] === 0) nimm('clique');   /* neue Clique: vorher in keiner */
  if (best && (best === 'kind' || !w.e.some(x => x[1] === best && d - x[0] < CFG.gleich))) eintragen(p, w, best, STAERKE[best][0], STAERKE[best][1], false); }   /* dieselbe Art (Clique, Bruch …) zählt höchstens 1× in 96 Tagen */
function vonAussen(p, id) { if (aus() || !p || !p.wp || story(p)) return; const S0 = STAERKE[id]; if (S0) eintragen(p, p.wp, id, S0[0], S0[1], false); }   /* WOHL: Erbschaft, Lotto */

/* ---------- Eigene Wendepunkte (füllen den Takt) ---------- */
const POOL_INT = ['lesen', 'natur', 'musik', 'kunst', 'sport', 'angeln', 'basteln', 'kegeln', 'film', 'tanz', 'essen'];
function freundAlt(p) { let best = null, bv = 1e9; const [lo, hi] = CFG.freundRel; const ver = safe(() => W.FAM.related, null);
  for (const k in p.rel || {}) { const v = p.rel[k]; if (v < lo || v >= hi) continue; const o = byId(+k); if (!o || story(o) || o.st === 'away' || (p.nz && p.nz.br && p.nz.br[o.id])) continue; if (ver && safe(() => ver(p, o), false)) continue;
    const h = hz(seedOf(p) ^ o.id, day()); if (h < bv) { bv = h; best = o; } } return best; }
const KAT = [   /* id, Stärke, ±, Gewicht, wann(p, w), tun(p, w) → true */
  { id: 'gluecksfall', sk: 1, sg: 1, g: 3, wann: () => true, tun: p => { const g = Math.round((60 + R() * 260) / 10) * 10; p.geld = (p.geld || 0) + g; p.mood = clamp((p.mood || 0) + 1.5, -10, 10); p.glow = Math.max(p.glow || 0, 2); mem(p, 'wpGlueck' + ((R() * 3) | 0)); bubble(p, 'lachen'); melden(p, 'gluecksfall'); zaehl('geldPlus', g); return true; } },
  { id: 'lob', sk: 1, sg: 1, g: 2.2, wann: p => !!p.job && p.role === 'erwachsen', tun: p => { const b = bOf(p.job); if (!b) return false; p.mood = clamp((p.mood || 0) + 1.2, -10, 10); p.form = Math.min(2.5, (p.form || 0) + 0.5); if (p.wohl && p.wohl.lp != null) p.wohl.lp += 3; mem(p, 'wpLob', { t: b.t, id: b.id }); bubble(p, 'herz'); return true; } },
  { id: 'freund', sk: 1, sg: 1, g: 2, wann: p => (p.age || 0) >= 18, tun: p => { const o = freundAlt(p); if (!o) return false; relAdd(p, o, 18); relAdd(o, p, 14); p.mood = clamp((p.mood || 0) + 1, -10, 10); mem(p, 'wpFreund', { w: o.id }); mem(o, 'wpFreund', { w: p.id }); bubble(p, 'herz'); melden(p, 'freund'); return true; } },
  { id: 'hobby', sk: 1, sg: 1, g: 1.4, wann: p => Array.isArray(p.interests) && p.interests.length < 7, tun: p => { const c = POOL_INT.filter(i => !p.interests.includes(i)); if (!c.length) return false; p.interests.push(c[(R() * c.length) | 0]); p.mood = clamp((p.mood || 0) + 1, -10, 10); mem(p, 'wpHobby'); bubble(p, 'idee'); return true; } },
  { id: 'erbschaft', sk: 2, sg: 1, g: 0.5, wann: p => (p.age || 0) >= 30, tun: p => { const g = Math.round((500 + Math.pow(R(), 2) * 2500) / 50) * 50; p.geld = (p.geld || 0) + g; p.mood = clamp((p.mood || 0) + 0.8, -10, 10); mem(p, 'wpErbe'); melden(p, 'erbschaft'); zaehl('geldPlus', g); return true; } },
  { id: 'tief', sk: 2, sg: -1, g: 2.3, wann: () => true, tun: p => { const [t0, t1] = HA('wp_tiefTage'), fr = Object.keys(p.rel || {}).filter(k => p.rel[k] >= 45).map(k => byId(+k)).filter(o => o && !story(o)).slice(0, 3);
      const dur = Math.max(5, Math.round(t0 + R() * (t1 - t0)) - 2 * fr.length), amp = HA('wp_tiefMax') * (0.75 + R() * 0.25), d = day(); p.wp.t = [d, d + dur, +amp.toFixed(2), 'tief'];
      p.mood = clamp((p.mood || 0) - amp * 0.6, -10, 10); for (const o of fr) { relAdd(o, p, 4); relAdd(p, o, 4); } mem(p, fr.length ? 'wpTief' : 'wpTief0', fr.length ? { w: fr[0].id } : {}); bubble(p, 'wolke'); melden(p, 'tief'); return true; } },
  { id: 'krank', sk: 1, sg: -1, g: 1.4, wann: p => !p.wp.t, tun: p => { const [t0, t1] = HA('wp_krankTage'), d = day(), dur = Math.round(t0 + R() * (t1 - t0)); p.wp.t = [d, d + dur, 1.5, 'krank']; p.mood = clamp((p.mood || 0) - 1, -10, 10); mem(p, 'wpKrank'); return true; } },
  { id: 'pech', sk: 1, sg: -1, g: 1.4, wann: p => p.role !== 'schueler' && (p.age || 0) >= 18, tun: p => { const frei = Math.max(0, (p.geld || 0) - HA('wp_geldMin') - 100) * HA('wp_pechAnteil'), g = Math.round(Math.min(150 + R() * 400, HA('wp_pechMax'), frei) / 10) * 10;
      if (g < 80) return false; p.geld -= g; const d = day(); p.wp.t = [d, d + 4, 1, 'pech']; mem(p, 'wpPech' + ((R() * 3) | 0)); zaehl('geldMinus', g); return true; } },
];
function eigener(p, w, d) {
  const neg = w.lg < 0 && d - w.l < CFG.schwerNeg && !HA('wp_zweiNeg'), schwer = w.ls >= 2 && d - w.l < HA('wp_schwerAbstand'), anteil = HA('wp_negAnteil');
  const c = KAT.filter(k => (!neg || k.sg > 0) && (!schwer || k.sk < 2) && k.sk <= HA('wp_maxSt') && safe(() => k.wann(p, w), false));
  if (!c.length) { w.nx = d + CFG.retry; return; }
  const sumP = c.filter(k => k.sg > 0).reduce((a, k) => a + k.g, 0), sumN = c.filter(k => k.sg < 0).reduce((a, k) => a + k.g, 0);
  for (let t = 0; t < 3; t++) {
    const wNeg = sumN && sumP ? anteil : sumN ? 1 : 0, wantNeg = R() < wNeg, L0 = c.filter(k => (k.sg < 0) === wantNeg); if (!L0.length) continue;
    let r = R() * L0.reduce((a, k) => a + k.g, 0), k = L0[0]; for (const x of L0) { r -= x.g; if (r <= 0) { k = x; break; } }
    if (safe(() => k.tun(p, w), false)) { eintragen(p, w, k.id, k.sk, k.sg, true); return; }
    c.splice(c.indexOf(k), 1); if (!c.length) break;
  }
  w.nx = d + CFG.retry; }

/* ---------- Laune (people.js newDay: p.base += WEND.laune(p)) ---------- */
function laune(p) { const w = p && p.wp, t = w && w.t; if (!t || aus()) return 0; const d = day(); if (d >= t[1]) return 0; return -t[2] * (1 - (d - t[0]) / Math.max(1, t[1] - t[0])); }
function tiefEnde(p, w, d) { const t = w.t; if (!t || d < t[1]) return; w.t = null; if (t[3] === 'tief') { mem(p, 'wpTiefAus'); p.mood = clamp((p.mood || 0) + 1, -10, 10); bubble(p, 'lachen'); zaehl('tiefAus'); } }

/* ---------- 3) Umdenken: weg vom Dauer-Ziel „Laden“ ---------- */
function umdenken(p, w, d) {
  if (p.ziel !== 'laden') { if (w.zl != null) delete w.zl; return; } if (w.zl == null) { w.zl = d; return; }
  const a = p.age || 0; if (p.role !== 'erwachsen' || a < CFG.umAlter[0] || a > CFG.umAlter[1] || p.pacht || p.invest || p.wantLease || p.zielOk || p.stu || (p.lw && p.lw.aj && p.lw.aj.k < 3)) return;
  if (d - w.zl < CFG.umAb || safe(() => W.ZL.drang(p), 5) >= CFG.umDrang || R() >= CFG.umCh) return;
  let z; if (a >= 50) z = eigenheim(p) ? 'ruhe' : 'haus'; else if (a < 40 && (paired(p) ? !kids(p) : st(p, 'herz') >= 6)) z = 'familie'; else if ((p.edu || 0) >= 2 || p.brief || st(p, 'fleiss') >= 6) z = 'karriere'; else z = hz(seedOf(p), 77) < 0.5 ? 'haus' : 'ruhe';
  p.ziel = z; delete p.zielOk; delete w.zl; if (p.zl) p.zl.kw = d;   /* wirtschaft.js zielTag: 96 Tage kein Wechsel zurück auf „Laden“ */
  mem(p, 'wpUm_' + z); bubble(p, 'idee'); zaehl('umdenken'); zaehl('um_' + z); eintragen(p, w, 'umdenken', 1, 1, true); }

/* ---------- 4) Kleine Ziele und Lebens-Siegel ---------- */
function kzWahl(p, C) { const a = p.age || 0, I = p.interests || [], c = [], h = bOf(p.home), w0 = { gd: 0, hd: 0 }, schon = k => safe(() => kzOk(p, Object.assign({}, w0, { gd: 1e3, hd: 1e3 }), k, C), false);   /* nur, was noch nicht erfüllt ist */
  if (a >= 50 && kids(p) && !schon('enkel')) c.push(['enkel', 3]);
  if ((I.includes('natur') || st(p, 'ordnung') >= 7) && !(h && HAUS_G.includes(h.t))) c.push(['garten', 2.5]);
  if (st(p, 'gesellig') >= 6 && a >= 30 && !schon('stammtisch')) c.push(['stammtisch', 2]);
  if ((I.includes('angeln') || I.includes('natur') || p.ziel === 'ruhe') && a >= 35 && !(h && h.t === 'huette')) c.push(['huette', 1.5]);
  if (!c.length) return ''; let r = hz(seedOf(p), 91) * c.reduce((s0, x) => s0 + x[1], 0); for (const x of c) { r -= x[1]; if (r <= 0) return x[0]; } return c[0][0]; }
const HAUS_G = ['huette', 'bungalow', 'reihenhaus', 'villa', 'hof'];
function kzOk(p, w, k, C) { const h = bOf(p.home);
  if (k === 'garten') { if (h && HAUS_G.includes(h.t)) w.gd = (w.gd || 0) + 1; else w.gd = 0; return w.gd >= CFG.gartenTage; }
  if (k === 'huette') { if (h && h.t === 'huette') w.hd = (w.hd || 0) + 1; else w.hd = 0; return w.hd >= CFG.huetteTage || !!(h && h.t === 'huette' && h.eigen === p.id); }
  if (k === 'stammtisch') return !!(C.get(p.id) || {}).stamm;
  if (k === 'enkel') return ((p.fam && p.fam.ki) || []).some(id => { const c = byId(id); return c && c.fam && (c.fam.ki || []).some(g => byId(g)); });
  return false; }
function siegelOk(p, k, C, NF) { const w0 = p.wohl || {};
  switch (k) {
    case 'ruhestand': return p.role === 'rentner' && eigenheim(p);
    case 'nachfolge': case 'uebergabe': return NF.get(p.id) === k;
    case 'meister': return !!(p.brief && p.brief.s >= 2);
    case 'heimkehr': return p.heimD != null;
    case 'familie': return (p.age || 0) >= 18 && paired(p) && kids(p) > 0;
    case 'ruhe': return (p.age || 0) >= CFG.ruheAb && !!p.lw && (p.lw.rt || 0) >= CFG.ruheTage && Object.keys(p.rel || {}).filter(x => p.rel[x] >= 45).length >= CFG.ruheFr;
    case 'chef': return (w0.rg | 0) >= 5;
    case 'traumberuf': { const t = p.traum; if (!t || t.ers !== 'b' || !t.bf || !p.job) return false; const b = bOf(p.job); return !!b && (Array.isArray(t.bf) ? t.bf.includes(b.t) : b.t === t.bf); }
  } return false; }
const GROSS = ['ruhestand', 'nachfolge', 'uebergabe', 'meister', 'heimkehr', 'familie', 'ruhe', 'chef', 'traumberuf'];
function siegelPruefen(p, w, d, C, NF, still) {
  if ((p.age || 0) < 16) return;
  for (const k of GROSS) { if (w.s[k] != null) continue; if (!safe(() => siegelOk(p, k, C, NF), false)) continue; siegeln(p, w, k, d, still); }
  if (!w.kz && (p.age || 0) >= CFG.kzAb && w.kzd == null && d - (w.kw != null ? w.kw : -99) >= 48) { w.kw = d; w.kz = kzWahl(p, C); if (w.kz) zaehl('kz_' + w.kz); }
  const sk = still && d === w.d0;   /* kleines Ziel: nur am Anlege-Tag still, danach ist Erreichen echt */
  if (w.kz && w.kzd == null && safe(() => kzOk(p, w, w.kz, C), false)) { w.kzd = d; siegeln(p, w, w.kz, d, sk); if (!sk) { mem(p, 'wpKz'); zaehl('kzOk'); } } }
function siegeln(p, w, k, d, still) { w.s[k] = still ? -1 : d; zaehl('s_' + k);
  safe(() => { if (!p.lwE) return; const seen = p.lwSeen != null && p.lwSeen >= p.lwE.length; p.lwE.push(still ? { k: 's', s: k, d, alt: 1 } : { k: 's', s: k, d }); if (p.lwE.length > 24) p.lwE.splice(0, p.lwE.length - 24); if (still && seen) p.lwSeen = p.lwE.length; });
  if (still) return;
  p.glow = Math.max(p.glow || 0, 2); p.mood = clamp((p.mood || 0) + 1, -10, 10); if (!KLEIN.includes(k)) mem(p, 'wpS'); bubble(p, 'herz');
  if (k === 'ruhestand' && !p.zielOk) { safe(() => W.LW._ziel(p)); zaehl('zielRuhestand'); }   /* Lebenswege 2 (6): Schluss-Siegel der Privat-Leiter zählt als Lebensziel */ }

/* ---------- Akte (lebenswege.js akte): zusätzliche Siegel im Lebensbuch ---------- */
function akteSiegel(p, lv) { const w = p && p.wp; if (!w || lv < 1 || !W.LW || !W.LW.sealImg) return [];
  const out = [], dt = d => (d < 0 ? tx(TXT.alt) : safe(() => W.LW.datum(d), ''));
  const L0 = Object.keys(w.s).filter(k => w.s[k] != null).sort((a, b) => (w.s[a] < 0 ? -1 : w.s[a]) - (w.s[b] < 0 ? -1 : w.s[b]));
  for (const k of L0) out.push({ st: 'siegel lw-x', img: W.LW.sealImg('gold', ICON[k] || 'stern'), title: tx(TXT.siegel[k]), when: dt(w.s[k]), why: KLEIN.includes(k) ? tx(TXT.klein) : '' });
  if (w.kz && w.kzd == null && lv >= 2) out.push({ st: 'bild lw-x', img: W.LW.sealImg('bild', ICON[w.kz] || 'stern'), title: tx(TXT.siegel[w.kz]), when: tx(TXT.klein), why: tx(TXT.offen) });
  css(); return out.slice(-6); }
const siegelZeile = e => tx(TXT.zeile, { x: tx(TXT.siegel[e.s] || L(e.s, e.s)) });
function css() { if (!W.document || document.getElementById('wend-css')) return; const s0 = document.createElement('style'); s0.id = 'wend-css';
  s0.textContent = '.lw-s.lw-x b{color:#7a4a0a}.lw-s.lw-x.bild b{color:#6a5a48}.lw-s.lw-x small{overflow-wrap:anywhere}'; document.head.appendChild(s0); }

/* ---------- Tageslauf ---------- */
function tag() { const s = S(); if (aus() || !s || !s.people) return; const o = SW(), d = day(); if (o.ld === d) return; o.ld = d; i18n(); wohlHaken();
  const C = clMap(), NF = nfMap(), schon = d < (o.ab | 0) + CFG.schon;
  for (const p of s.people) { if (story(p) || (p.age || 0) < 14) continue;
    if (!p.wp || p.wp.v !== 1) { init(p, d, C, NF); continue; }
    const w = p.wp; tiefEnde(p, w, d); if (d - w.d0 < CFG.neu) { w.z = snap(p, C); siegelPruefen(p, w, d, C, NF, true); continue; }   /* neu im Ort / frisch geladen: 12 Tage nur nachführen (Familie, Brief, Pacht kommen beim Einzug) */
    erkennen(p, w, d, C); siegelPruefen(p, w, d, C, NF, false);
    if ((p.id + d) % CFG.umTakt === 0) umdenken(p, w, d);
    if (!schon && (p.age || 0) >= CFG.ab && d >= w.nx && p.st !== 'away' && !p.wgFort) eigener(p, w, d); } }

/* ---------- WOHL-Ereignisse (wohlstand.js EREIGNIS): Erbschaft und Lotto zählen als Wendepunkt (wie ziel-leiter.js glueckHaken) ---------- */
function wohlHaken() { const E = W.WOHL && W.WOHL.EREIGNIS_ID; if (!E) return;
  for (const [k, id] of [['erbschaft', 'erbschaftW'], ['lotto', 'lotto']]) { const e = E[k]; if (!e || e._wp) continue; const o = e.tun; e._wp = 1; e.tun = function (p, c, r) { const v = o.call(this, p, c, r); safe(() => vonAussen(p, id)); return v; }; } }

/* ---------- Messen (Abnahme 9.1) ---------- */
function messen() { const s = S(); if (!s) return null; const d = day(), P0 = s.people.filter(p => !story(p) && (p.age || 0) >= CFG.ab), er = P0.filter(p => (p.age || 0) >= 18 && p.role !== 'schueler');
  let n = 0, jahre = 0; const ty = {}, sk = [0, 0, 0, 0]; for (const p of P0) { const w = p.wp; if (!w || d - w.d0 < 24) continue; const e = w.e; n += w.n; jahre += (d - w.d0) / 48; for (const x of e) { ty[x[1]] = (ty[x[1]] || 0) + 1; sk[x[2]]++; } }
  const zv = {}; for (const p of er) zv[p.ziel || '–'] = (zv[p.ziel || '–'] || 0) + 1; const zp = {}; for (const k in zv) zp[k] = +(100 * zv[k] / Math.max(1, er.length)).toFixed(1);
  const zl = er.filter(p => p.ziel === 'laden'), zlOk = zl.filter(p => p.zielOk || p.pacht || p.invest).length;
  const tr = s.people.filter(p => p.traum && !story(p)), T0 = (s.tal && s.tal.n) || {};
  const rauAb = safe(() => W.NETZ.CFG.rauAb, 3), ug = er.map(p => safe(() => W.WG.umgang(p), 5));
  const ad = er.filter(p => (p.age || 0) >= 25), sg = {}, kz = { n: 0, ok: 0 }; for (const p of P0) { const w = p.wp; if (!w) continue; for (const k in w.s) sg[k] = (sg[k] || 0) + 1; if (w.kz) { kz.n++; if (w.kzd != null) kz.ok++; } }
  return { d, n: P0.length, wpJeJahr: jahre ? +(n / jahre).toFixed(2) : null, jahre: +jahre.toFixed(1), typen: ty, staerke: sk, zaehler: Object.assign({}, (s.wp && s.wp.n) || {}),
    ziel: zp, zielN: er.length, laden: zp.laden || 0, ladenOk: zl.length ? +(100 * zlOk / zl.length).toFixed(1) : null,
    traum: { n: tr.length, gross: tr.filter(p => p.traum.st >= 4).length, ersatz: tr.filter(p => p.traum.e0 != null && !p.traum.ers).length, beruf: tr.filter(p => p.traum.ers === 'b').length, hobby: tr.filter(p => p.traum.ers === 'h').length, beruf_im_job: tr.filter(p => p.wp && p.wp.s.traumberuf != null).length, z: { ersatz: T0.ersatz || 0, beruf: T0.trBeruf || 0, hobby: T0.trHobby || 0, wieder: T0.trWieder || 0, fehltOrt: T0.fehltOrtN || 0 } },
    rauPct: +(100 * ug.filter(u => u <= rauAb).length / Math.max(1, ug.length)).toFixed(1), rauAb, ugMittel: +(ug.reduce((a, b) => a + b, 0) / Math.max(1, ug.length)).toFixed(2),
    singlesPct: +(100 * ad.filter(p => !paired(p)).length / Math.max(1, ad.length)).toFixed(1), trennung: safe(() => (W.FAM.stats().trennung || 0), 0),
    siegel: sg, kleinZiel: kz, tiefAktiv: P0.filter(p => p.wp && p.wp.t).length, haerte: WP.stufe() }; }

/* ---------- Anschluss ---------- */
function i18n() { const I = W.I18N; if (!I || !I.de) return false; if (I.de.s_m_wpTiefAus) return true; Object.assign(I.de, MEMTX.de); if (I.en) Object.assign(I.en, MEMTX.en); return true; }
let hk = false;
(function warte(n) {
  try { i18n(); if (!hk && W.G && W.G.on) { hk = true; W.G.on('event', e => { if (e && e.type === 'day') { try { tag(); } catch (x) { console.warn('WEND tag', x); } } }); } } catch (e) { hk = false; }
  if ((!hk || !i18n()) && n < 240 && typeof setTimeout === 'function') setTimeout(() => warte(n + 1), 250);
})(0);
W.WEND = { CFG, TXT, MEMTX, KAT, STAERKE, ICON, tag, laune, messen, akteSiegel, siegelZeile, vonAussen, i18n, tx, _eigener: eigener, _umdenken: umdenken, _init: init };
})(typeof window !== 'undefined' ? window : globalThis);
