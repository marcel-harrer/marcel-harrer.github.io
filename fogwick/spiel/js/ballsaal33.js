// Fogwick – Ballsaal-Feier + Gästebuch für „The Fogwick Grand“ (33-BALL). Konzept „Großbauten Kräfte.md“ Abschnitt 3. Kein neues Gebäude, keine neue Stufe: alles hängt am Hotel (k3-bau.js, Ballsaal ab Stufe 3).
// 1. Ballsaal-Feier: höchstens 1 im Monat. Echte Paare (Hochzeit = p.fam.wd, Hochzeitstag = p.fam.sd aus familie.js) fragen 2–3 Tage vorher per Brief ins Rathaus. Ja → am Abend des Tages kommen Gäste
//    zu Fuß zum Grand (Familie, Freunde), Empfang unter dem Blumenbogen, ab 20 Uhr Tanz im Saal bis 22:30. Nein / nicht gelesen → sie feiern klein, kein Abzug.
//    Die Hochzeit selbst macht weiter nur familie.js (Zähler, Laune, Meldung); hier wird sie bloß ins Grand verlegt (Meldungs- und Gazetten-Text). Keine zweite Hochzeit, keine Herzen, kein Geld, keine Sterne
//    (k3-gaeste.js zählt den Ballsaal schon bei „Sehenswertes“).
// 2. Gästebuch: einmal je Jahreszeit ein besonderer Gast, Eintrag im blätterbaren Buch, Ansehen +2.
// Speicher: S.ball33 = { v, ab (Tag, seit dem der Ballsaal offen ist), mon (Monat der letzten Anfrage), n (Feiern), br (Brief-Zähler), f (laufende Anfrage/Feier) | null, l (letzte Feier) | null, alt [Paar-Schlüssel], gb: { s (Jahreszeit), e: [{ id, d }] } }
//    f = { a, b, art: hz | jb, br (Brief-Text), tag, pid (Brief), st: frage | ja, gast: [ids], fx (Wirkung gebucht) }
// Haken (33-BALL): GROSS32B.nachEco (umhüllt, Tageswechsel) · sim.js Takt · render.js anfang/licht/draw · audio.js Moment-Musik · momente.js Gazette · stadtleben-katalog.js (kein zweiter Antrag) · STORY.readPost, FAM.evText, G.buildingInfo, ui.statPh (umhüllt)
(() => {
'use strict';
if (window.FOGWICK_DEMO) return;
const GB = window.GROSS32B; if (!GB || !window.FAM) { console.warn('ballsaal33: GROSS32B/FAM fehlt'); return; }

// ---------- Texte [DE, EN] ----------  bs_* / gb*_* = Fable (26.12.2026), x_* = Ergänzungen
const TXT = {
  bs_t_hz: ['{a} & {b}: Hochzeit im Grand?', '{a} & {b}: a wedding at the Grand?'],
  bs_t_jb: ['{a} & {b}: Jubiläum im Grand?', '{a} & {b}: an anniversary at the Grand?'],
  bs_stapel: ['Ein Paar fragt nach dem Ballsaal.', 'A couple is asking about the ballroom.'],
  bs_gruss: ['Eure {a} & {b}', 'Yours, {a} & {b}'],
  bs_hz1: ['{name}, wir heiraten! Mama will den Pfarrsaal, Papa den Garten. Wir wollen das Grand, mit Kronleuchter. Dürfen wir? Wir tanzen auch ganz vorsichtig.',
    '{name}, we’re getting married! Mum wants the church hall, Dad wants the garden. We want the Grand, chandelier and all. May we? We promise to dance carefully.'],
  bs_hz2: ['{name}, entschuldige den förmlichen Brief. Wir haben uns verlobt, an der Haltestelle, im Regen. Wäre der Ballsaal im Grand vielleicht einen Abend frei? Es wird auch nicht laut. Glauben wir.',
    '{name}, sorry to write so formally. We got engaged at the bus stop, in the rain. Might the ballroom at the Grand be free for one evening? We won’t be loud. We think.'],
  bs_hz3: ['{name}! Hochzeit! Vierzig Gäste, eine Tante, die singt, und eine Torte, die größer ist als {b}. Für die Tante ist nur das Grand groß genug. Sag Ja!',
    '{name}! Wedding! Forty guests, one aunt who sings, and a cake taller than {b}. Only the Grand is big enough for the aunt. Say yes!'],
  bs_hz4: ['{name}, wir sind so lange zusammen, dass der Ring schon Rente beantragt. Jetzt machen wir es richtig. Der Ballsaal im Grand würde uns passen. Jeder Abend, den du hergibst, auch.',
    '{name}, we’ve been together so long the ring is asking about its pension. Time to do it properly. The ballroom at the Grand would suit us. So would any evening you can spare.'],
  bs_jb1: ['{name}, wir sind so lange verheiratet, dass wir einander das Kreuzworträtsel fertig ausfüllen. Einen Walzer möchten wir noch in einem richtigen Saal tanzen. Hätte das Grand einen Abend für uns?',
    '{name}, we’ve been married long enough to finish each other’s crosswords. We’d like one more waltz in a proper ballroom. Might the Grand have us for an evening?'],
  bs_jb2: ['{name}, unser Hochzeitstag steht an. Letztes Jahr haben wir ihn vergessen, alle beide. Wir werten das als Beweis für eine gute Ehe. Dieses Jahr wollen wir ins Grand. Mit Zeugen.',
    '{name}, our anniversary is coming up. Last year we forgot it, both of us, which we count as proof of a good marriage. This year we want the Grand. And witnesses.'],
  bs_jb3: ['{name}, der Hochzeitsanzug passt noch. Nur nicht mehr uns. Egal: Wir möchten unser Jubiläum im Grand feiern, mit allen, die uns so lange ausgehalten haben.',
    '{name}, the wedding suit still fits. Just not us. Never mind: we’d like to celebrate our anniversary at the Grand, with everyone who has put up with us this long.'],
  bs_ja: ['Ja, der Saal gehört euch', 'Yes, the ballroom is yours'],
  bs_nein: ['Diesmal nicht', 'Not this time'],
  bs_spaeter: ['Später', 'Later'],
  bs_dank1: ['Danke! Wir bringen die Gäste mit. Du bringst gute Schuhe mit.', 'Thank you! We’ll bring the guests. You bring good shoes.'],
  bs_dank2: ['Ja! {b} übt schon den ersten Tanz. Mit dem Garderobenständer.', 'Yes! {b} is already practising the first dance. With the hat stand.'],
  bs_dank_jb: ['Wunderbar. Wir gehen es langsam an. Unsere Knie haben das letzte Wort.', 'Wonderful. We’ll take the floor slowly. Our knees have seniority.'],
  bs_liefer: ['Torte, Blumen und Getränke kommen aus der Stadt.', 'Cake, flowers and drinks come from town.'],
  bs_nein1: ['Macht gar nichts. Wir schieben den Küchentisch zur Seite. Der hat schon Schlimmeres gesehen.',
    'No harm done. We’ll push the kitchen table aside. It has seen worse dancing.'],
  bs_nein2: ['Ist schon recht. Liebe passt auch in ein kleines Zimmer. Komm auf ein Stück Torte vorbei.',
    'That’s all right. Love fits in a small room, too. Do come by for cake.'],
  bs_abend_hz: ['Heute im Grand: {a} & {b} sagen Ja. Laut.', 'Tonight at the Grand: {a} & {b} say yes. Loudly.'],
  bs_abend_jb: ['Heute im Grand: {a} & {b} tanzen wieder Walzer.', 'Tonight at the Grand: {a} & {b} waltz again.'],
  bs_szene1: ['Die Kapelle kann drei Lieder. Alle drei sind schön.', 'The band knows three songs. All three are lovely.'],
  bs_szene2: ['Eine Tante singt. Niemand kann sie aufhalten.', 'Somebody’s aunt is singing. Nobody can stop her.'],
  bs_szene3: ['Der Kronleuchter schwingt. Keiner will es gewesen sein.', 'The chandelier is swaying. Nobody is owning up.'],
  bs_szene4: ['Es tanzt eine mehr, als eingeladen war. Stört keinen.', 'One more is waltzing than was invited. Nobody minds.'],
  bs_alb1: ['Der erste Tanz im Grand', 'First Dance at the Grand'],
  bs_alb2: ['{a} & {b} und eine singende Tante', '{a} & {b}, and One Singing Aunt'],
  bs_alb3: ['Die Nacht, in der der Kronleuchter schwang', 'The Night the Chandelier Swayed'],
  bs_alb4: ['Immer noch im Dreivierteltakt', 'Still Waltzing'],
  bs_alb_hz: ['{a} und {b} haben im Grand geheiratet. Das Parkett hat gehalten.', '{a} and {b} were married at the Grand. The floor held.'],
  bs_alb_jb: ['{a} und {b} haben im Grand gefeiert. Getanzt wurde langsam und lange.', '{a} and {b} celebrated at the Grand. They danced slowly, and for a long time.'],
  bs_k_titel: ['Ballsaal', 'Ballroom'],
  bs_k_naechste: ['Nächste Feier: {a} & {b}, {datum}', 'Next party: {a} & {b}, {datum}'],
  bs_k_keine: ['Keine Feier gebucht. Das Parkett ruht.', 'No party booked. The floor is resting.'],
  bs_k_letzte: ['Letzte Feier: {a} & {b}, {datum}', 'Last party: {a} & {b}, {datum}'],
  bs_k_nie: ['Noch keine Feier. Der Kronleuchter wartet.', 'No party yet. The chandelier is waiting.'],
  bs_k_vor3: ['Der Ballsaal öffnet mit Stufe 3 des Grand.', 'The ballroom opens at level 3 of the Grand.'],
  bs_k_vor3b: ['Drinnen liegen noch Staubtücher. Stufe 3 hebt sie.', 'Dust sheets in there still. Level 3 lifts them.'],
  bs_k_monat: ['Eine Feier im Monat. Das Parkett braucht Ruhe.', 'One party a month. The floor needs its rest.'],
  bs_k_gb: ['Gästebuch: {n} Einträge', 'Guest book: {n} entries'],
  bs_k_gast: ['Im Haus: {gast}, {beruf}', 'In the house: {gast}, {beruf}'],
  gb_stapel: ['Im Grand hat ein besonderer Gast unterschrieben.', 'A notable guest has signed in at the Grand.'],
  gb_alb: ['Gästebuch des Grand', 'The Grand’s Guest Book'],
  gb1_name: ['Marguerite Sable', 'Marguerite Sable'],
  gb1_beruf: ['Krimi-Autorin', 'Mystery novelist'],
  gb1_text: ['Ich kam wegen der Ruhe. Die Stadt flüstert aber. Kapitel eins ist geschrieben, das Opfer ist ein Hoteldirektor. Nichts Persönliches.',
    'I came for the quiet. This town whispers. Chapter one is written; the victim is a hotel manager. Nothing personal.'],
  gb2_name: ['Ruth Okafor', 'Ruth Okafor'],
  gb2_beruf: ['Postkarten-Fotografin', 'Postcard photographer'],
  gb2_text: ['Vierzig Bilder vom See. Auf neununddreißig ist Nebel. Das vierzigste ist das beste: Da ist auch Nebel, aber er posiert.',
    'Forty pictures of the lake. Fog in thirty-nine. The fortieth is the best one: fog again, but posing.'],
  gb3_name: ['Birdie Lamont', 'Birdie Lamont'],
  gb3_beruf: ['Staubsauger-Vertreterin', 'Vacuum cleaner saleswoman'],
  gb3_text: ['Verkauft: nichts. Gekauft: ein Schal, zwei Gläser Marmelade, ein Los. Ich komme wieder. Rein geschäftlich.',
    'Sold: nothing. Bought: one scarf, two jars of jam, one raffle ticket. I’ll be back. Strictly business.'],
  gb4_name: ['Lonnie Valentine', 'Lonnie Valentine'],
  gb4_beruf: ['Schlagersänger', 'Crooner'],
  gb4_text: ['In der Wanne gesungen. Der vierte Stock hat applaudiert. Mein bestes Publikum seit Jahren, und keiner wollte ein Autogramm. Herrlich.',
    'Sang in the bath. The fourth floor applauded. My best house in years, and nobody asked for an autograph. Bliss.'],
  gb5_name: ['The Great Montague', 'The Great Montague'],
  gb5_beruf: ['Zauberkünstler', 'Stage magician'],
  gb5_text: ['Im Ostflügel ist mir ein Kaninchen abhandengekommen. Falls es auftaucht: Es hört auf Gerald. Meistens.',
    'I have mislaid a rabbit in the east wing. If found: he answers to Gerald. Mostly.'],
  gb6_name: ['Dr. Ambrose Pike', 'Dr. Ambrose Pike'],
  gb6_beruf: ['Geisterjäger', 'Ghost hunter'],
  gb6_text: ['Ich bat um Zimmer 13. Der Schlüssel hing nicht am Haken, und keiner wollte sagen, warum. Bekam die 14. Schlief hervorragend. Das beweist gar nichts.',
    'Asked for Room 13. The key was not on its hook and nobody would say why. Was given 14. Slept splendidly. Which proves nothing.'],
  gb6_frage: ['{name}, eine Frage, ganz unter uns: Wer hat Zimmer 13? Mein Messgerät zeigt dort nur einen Luftzug. Einen sehr höflichen.',
    '{name}, one question, strictly between us: who has Room 13? My meter finds only a draught up there. A very polite one.'],
  gb6_antw: ['Frag mich das ein andermal.', 'Ask me another time.'],
  gb7_name: ['Prof. Ignatius Bell', 'Prof. Ignatius Bell'],
  gb7_beruf: ['Wetterkundler', 'Meteorologist'],
  gb7_text: ['Ich wollte Ihren Nebel vermessen. Er war schneller und hat mich vermessen. Ergebnis: 1,71 m, leicht verwirrt.',
    'I came to measure your fog. It got in first and measured me. Result: five foot seven, mildly confused.'],
  gb8_name: ['Captain Horatio Wren', 'Captain Horatio Wren'],
  gb8_beruf: ['Kapitän im Ruhestand', 'Sea captain, retired'],
  gb8_text: ['Die erste Nacht seit Jahren, in der der Boden stillhielt. Kein Auge zugetan. Frühstück tadellos.',
    'First night in years the floor held still. Did not sleep a wink. Breakfast: shipshape.'],
  gb9_name: ['Gloria Pepperell', 'Gloria Pepperell'],
  gb9_beruf: ['Fernsehköchin', 'Television cook'],
  gb9_text: ['Die Küche hat mich umrühren lassen. Ich wurde noch nie so geehrt und so genau beaufsichtigt.',
    'The kitchen let me stir. I have never been so honoured, or so closely supervised.'],
  gb10_name: ['Sir Basil Thackeray-Moss', 'Sir Basil Thackeray-Moss'],
  gb10_beruf: ['Hotel-Tester', 'Hotel inspector'],
  gb10_text: ['Ich kam, um Sterne abzuziehen. Jetzt lasse ich einen eigenen da. Er liegt auf dem Kopfkissen und ist aus Schokolade.',
    'I arrived to subtract stars. I am leaving one of my own. It is on the pillow and made of chocolate.'],
  x_ok: ['Gern', 'With pleasure'],
  x_vorbei: ['Hat sich schon erledigt. Trotzdem danke!', 'All sorted now. Thank you anyway!'],
  x_steht: ['Der Saal ist gebucht: {datum}.', 'The ballroom is booked: {datum}.'],
  x_ausfall: ['Das Grand ist zu. {a} & {b} feiern klein, daheim.', 'The Grand is closed. {a} & {b} are keeping it small, at home.'],
  x_frage: ['{a} & {b} fragen per Brief nach dem Saal.', '{a} & {b} have written to ask for the ballroom.'],
  x_liefer: ['Es liefern: {l}', 'Supplied by: {l}'],
  x_heute: ['heute Abend', 'tonight'],
  x_morgen: ['morgen Abend', 'tomorrow evening'],
  x_gebeten: ['Gäste im Saal: {n}', 'Guests here: {n}'],
  x_hochzeit: ['Hochzeit! {0} und {1} haben Ja gesagt. Heute Abend wird im Grand getanzt.', 'A wedding! {0} and {1} said yes. Dancing at the Grand tonight.'],
  x_gz_t: ['Wir gratulieren: {n}', 'Congratulations: {n}'],
  x_gz: ['Gefeiert wurde im Ballsaal des Grand, bis der Kronleuchter müde wurde. Der Brautstrauß landete – natürlich – im Nebel.', 'The party was in the ballroom at the Grand, until the chandelier grew tired. The bouquet landed – of course – in the fog.'],
  x_gz0: ['Gefeiert wurde klein und daheim, der Küchentisch musste weichen. Der Brautstrauß landete – natürlich – im Nebel.', 'They kept it small, at home, and moved the kitchen table. The bouquet landed – of course – in the fog.'],   /* Feier im Grand fiel aus */
  x_mem_hz: ['Hochzeitsfeier im Ballsaal des Grand', 'wedding party in the ballroom at the Grand'],
  x_mem_jb: ['Hochzeitstag im Ballsaal des Grand gefeiert', 'celebrated the anniversary in the ballroom at the Grand'],
  x_mem_g: ['im Grand getanzt, bei {n}', 'danced at the Grand, at {n}’s party'],
  x_gbT: ['Gästebuch', 'Guest book'],
  x_gbLeer: ['Noch leer. Einmal je Jahreszeit unterschreibt hier ein besonderer Gast.', 'Still blank. Once a season, a notable guest signs in here.'],
  x_gbMal: ['Zum {n}. Mal zu Gast', 'Visit no. {n}'],
  x_gbVor: ['Neuere Seite', 'Newer page'], x_gbNach: ['Ältere Seite', 'Older page'], x_gbZu: ['Zurück zum Grand', 'Back to the Grand'],
};
// Besondere Gäste je Jahreszeit (0 Frühling … 3 Winter)
const GAST = [['gb1', 'gb2', 'gb3'], ['gb4', 'gb5'], ['gb6', 'gb7', 'gb8'], ['gb9', 'gb10']];

// ---------- Hilfen ----------
const YD = 48, MD = 4, MON0 = 2, T = 16;
const H_DEKO = 14, H_RUF = 16.5, H_LICHT = 17.5, H_FX = 19.5, H_REIN = 20, H_ENDE = 22.5;   // Ablauf am Abend
const LAUNE = { hz: 1, jb: 2, gast: 1 }, REL = { paar: 6, gast: 4, tisch: 3 };   // [S] Hochzeit: Paar hat +2,5 schon am Morgen von familie.js
const en = () => window.LANG === 'en';
const fill = (s, p) => { if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]); return s; };
const X = (k, p, l) => { const e = TXT[k]; return e ? fill(e[(l ? l === 'en' : en()) ? 1 : 0], p) : k; };
const zwei = (k, p) => ({ de: X(k, p, 'de'), en: X(k, p, 'en') });
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const S = () => (window.G && G.S) || null;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const pn = s => window.pName ? window.pName(s) : s;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DB = b => safe(() => SIM.DB(b), {});
const P = id => safe(() => SIM.personById(id), null) || null;
const std = () => S().time * 24;
const lvOf = b => (b && b.lv) || 1;
const hotel = () => { const s = S(); let r = null; if (s) for (const b of s.b) if (b.t === 'hotel' && (!r || lvOf(b) > lvOf(r))) r = b; return r; };   // im Spiel gibt es nur eines
const auf = b => !!b && !b.closed && !b.ohneWeg && b.betrieb !== 'leer' && (!DB(b).jobs || b.staff > 0);
const offen = b => auf(b) && !b.moving;
const haus = () => { const b = hotel(); return b && lvOf(b) >= 3 && auf(b) ? b : null; };   // Saal gehört dem Fest, auch wenn das Hotel gerade angehoben ist (Verschieben sagt nichts ab)
const saal = () => { const b = haus(); return b && !b.moving ? b : null; };
const monat = d => Math.floor(d / MD);
const jz = d => Math.floor((monat(d) + MON0 + 1) / 3);   // fortlaufende Jahreszeit; (jz + 3) % 4: 0 Frühling … 3 Winter
const jzArt = i => (i + 3) % 4;
const jahr = d => 1985 + Math.floor((monat(d) + MON0) / 12);
const datum = (d, rel) => { const s = S(); if (rel && d === s.day) return X('x_heute'); if (rel && d === s.day + 1) return X('x_morgen'); const m = safe(() => window.t('s_mon' + (monat(d) + MON0) % 12), ''), t = d % MD + 1; return en() ? m + ' ' + t : t + '. ' + m; };
function ST() { const s = S(); if (!s) return null; let o = s.ball33; if (!o || typeof o !== 'object') o = s.ball33 = {}; if (!o.v) { o.v = 1; o.ab = -1; o.mon = -1; o.n = 0; o.f = null; o.l = null; o.alt = []; o.gb = { s: -1, e: [] }; }
  if (!Array.isArray(o.alt)) o.alt = []; if (!o.gb || !Array.isArray(o.gb.e)) o.gb = { s: -1, e: [] }; return o; }
const da = () => { const s = S(); return (s && s.ball33) || null; };
const news = (k, txt, ic, b) => safe(() => { const d = b && DB(b); window.NEWS && NEWS.add({ k, cat: 'meldung', ic, col: 'gelb', t: txt, x: b ? (b.x + (d.w || 4) / 2) * T : undefined, y: b ? (b.y + (d.h || 3) / 2) * T : undefined }); });
const vor = f => { const a = P(f.a), b = P(f.b); return { a: a ? a.first : f.na || '', b: b ? b.first : f.nb || '' }; };

// ---------- Paare ----------
const fest = p => !p || !p.fam || !!p.fam.fix || !!p.main || !!p.key;
// Paar noch zusammen, beide im Ort? (weggezogen, eingeschlafen, getrennt → nein)
function paarOk(f) { const a = P(f.a), b = P(f.b); return !!(a && b && a.home && b.home && a.fam && b.fam && a.fam.pa === b.id && b.fam.pa === a.id && ['p', 'v', 'e'].includes(a.fam.st) && ['p', 'v', 'e'].includes(b.fam.st)); }
// Kalender-Feste und eigene Feste der Stadt gehören dem Platz: an diesen Tagen keine Feier im Saal
const festTag = d => { const j = d % YD, K = safe(() => FKAL.KAL, null); if (K ? K.some(k => k.tage.includes(j)) : j >= 36 && j <= 39) return true; return safe(() => (S().fkal && S().fkal.eig || []).some(e => d >= e.tag && d < e.tag + (e.dauer || 1)), false); };
const slVerlobt = (a, b) => safe(() => (S().sl && S().sl.fol && S().sl.fol.verlobt || []).some(v => (v.a === a && v.b === b) || (v.a === b && v.b === a)), false);   // hat im Stadtleben schon um den Marktplatz gebeten
function suche() { const s = S(), o = ST(), d = s.day, frei = t => monat(t) > o.mon && !festTag(t); let best = null, bs = -1, bald = false;
  for (const p of s.people) { const f = p.fam; if (!f || !f.pa || !(f.pa > p.id) || fest(p) || (p.age || 0) < 18) continue; const q = P(f.pa); if (fest(q) || (q.age || 0) < 18 || !p.home || !q.home) continue; const key = p.id + '-' + q.id;
    if (f.wd && f.wd > d) { if (slVerlobt(p.id, q.id)) continue; const n = f.wd - d; if (n > 3 && monat(f.wd) === monat(d + 3)) bald = true;   /* im selben Monat kommt noch eine Hochzeit → Hochzeitstage warten */
      if (n >= 2 && n <= 3 && frei(f.wd) && 1000 > bs) { bs = 1000; best = { a: p.id, b: q.id, art: 'hz', tag: f.wd }; } continue; }
    if (f.st !== 'e' || o.alt.includes(key)) continue;
    const vs = f.sd < 0 ? (p.id * 13 + q.id * 4) % YD : 0;   /* vor Spielbeginn verheiratet: das Datum ist geschätzt und bei vielen Paaren derselbe Tag → übers Jahr verteilt (Silber/Gold bleibt am Tag der Meldung von familie.js) */
    for (const n of [2, 3]) { let j = d + n - f.sd; if (!(j === 25 * YD || j === 50 * YD)) j -= vs; if (j < YD || j % YD !== 0 || !frei(d + n)) continue; const y = j / YD, sc = (y % 25 === 0 ? 400 : y % 10 === 0 ? 200 : 0) + Math.min(60, y) + ((p.id * 7 + d) % 10); if (sc > bs) { bs = sc; best = { a: p.id, b: q.id, art: 'jb', tag: d + n }; } } }
  return best && best.art === 'jb' && bald ? null : best; }
function briefWahl(c) { const a = P(c.a), b = P(c.b), s = S(), o = ST(), r = o.br = ((o.br | 0) + 1) % 60; if (c.art === 'jb') return 'bs_jb' + (r % 3 + 1);
  const L = ['bs_hz2', 'bs_hz3']; if (Math.max(a.age, b.age) < 45) L.push('bs_hz1'); if (s.day - (a.fam.sd || 0) >= YD * 1.5) return 'bs_hz4'; return L[r % L.length]; }
function anfrage() { const s = S(), o = ST(), h = saal(); if (o.f || !h || !(window.G && G.post && G.post.add)) return false; const c = suche(); if (!c) return false;
  const a = P(c.a), b = P(c.b), n = { a: a.first, b: b.first }, br = briefWahl(c);
  const it = safe(() => G.post.add({ kind: 'antrag', b33: 1, pid: a.id, who: a.last === b.last ? a.first + ' & ' + b.first + ' ' + b.last : PEOPLE.name(a) + ' & ' + PEOPLE.name(b), title: X(c.art === 'hz' ? 'bs_t_hz' : 'bs_t_jb', n), lines: [pn(X(br, n)), X('bs_gruss', n)] }), null); if (!it) return false;
  o.f = { a: c.a, b: c.b, na: a.first, nb: b.first, art: c.art, br, tag: c.tag, pid: it.id, st: 'frage', gast: [], fx: 0 }; o.mon = monat(c.tag);
  news('ball33', zwei('bs_stapel'), 'brief'); safe(() => window.SND && SND.play('brief')); return true; }
function briefZu(f) { const it = (S().post || []).find(x => x.id === f.pid); if (it) { it.done = 1; it.read = 1; } }

// ---------- Brief lesen: Ja / Später / Nein ----------
function lies(id) { const s = S(), it = s && (s.post || []).find(x => x.id === id); if (!it || !it.b33 || !window.STORY || !STORY.say) return false; safe(() => G.post.read(id));
  const o = da(), f = o && o.f && o.f.pid === id ? o.f : null, p = P(it.pid), look = p ? safe(() => PEOPLE.lookNow(p), null) : null;
  const sag = (lines, ch) => safe(() => STORY.say({ who: it.who, portraitLook: look, lines, mood: 'nett', letter: true, tap: 1, choices: ch || [{ id: 'ok', label: X('x_ok'), run() { } }] }));
  if (!f || it.done || f.st !== 'frage' || f.tag <= s.day || !paarOk(f) || !haus()) { const ja = f && f.st === 'ja'; if (!ja) it.done = 1; sag(it.lines.concat([ja ? X('x_steht', { datum: datum(f.tag, 1) }) : X('x_vorbei')]), [{ id: 'ok', label: 'OK', run() { } }]); return true; }
  const n = vor(f), lines = [pn(X(f.br, n)), X('bs_gruss', n)], r = f.a + f.tag;
  sag(lines, [{ id: 'ja', label: X('bs_ja'), run: () => { if (o.f !== f || f.st !== 'frage') return; f.st = 'ja'; it.done = 1; it.read = 1; const l = [X(f.art === 'jb' ? 'bs_dank_jb' : r % 2 ? 'bs_dank1' : 'bs_dank2', n), X('x_steht', { datum: datum(f.tag, 1) })]; if (lieferanten().length === 3) l.push(X('bs_liefer')); setTimeout(() => sag(l), 80); safe(() => G.save()); } },
    { id: 'later', label: X('bs_spaeter'), run() { } },
    { id: 'nein', label: X('bs_nein'), run: () => { if (o.f !== f || f.st !== 'frage') return; it.done = 1; it.read = 1; o.f = null; setTimeout(() => sag([X(r % 2 ? 'bs_nein1' : 'bs_nein2', n)]), 80); safe(() => G.save()); } }]);
  return true; }

// ---------- Lieferanten (nur Namen, kein Geld) ----------
function lieferanten() { const s = S(), L = []; for (const tp of [['baeckerei', 'suesswaren', 'cafe'], ['florist', 'gaertnerei'], ['abfuellwerk', 'getraenkemarkt', 'brauerei']]) { let g = null; for (const t of tp) { g = s.b.filter(b => b.t === t && offen(b)).sort((a, b) => lvOf(b) - lvOf(a))[0]; if (g) break; } if (g) L.push(safe(() => SIM.bn(g), g.t)); } return L; }

// ---------- Der Abend ----------
// Modell-Koordinaten des Hotels (64 × 48, Tür vorn) → Welt; vier Drehungen wie SIM.doorOf
const rot = b => safe(() => SIM.rotOf(b), b.q || 0) & 3;
function W(b, mx, my) { const q = rot(b), p = q === 1 ? [48 - my, mx] : q === 2 ? [64 - mx, 48 - my] : q === 3 ? [my, 64 - mx] : [mx, my]; return [b.x * T + p[0], b.y * T + p[1]]; }
const TOR = [40, 47], PAAR = [[37.4, 44.8], [42.6, 44.8]];
const PLATZ = [[31, 47], [48.5, 45.8], [27.2, 45], [51, 41.5], [45.6, 41], [55.4, 42.4], [25.4, 41], [57.6, 45.4], [47.6, 37.8], [53, 37.6], [27.4, 37.2], [57.6, 38.6], [23.6, 45.6], [44.4, 36.4]];   // Vorfahrt vor dem Portal
const tuer = b => { const d = SIM.doorOf(b); return [d[0] * T + 8, d[1] * T + 11]; };
const unser = p => !!(p.act && (p.act.b33 || (p.act.then && p.act.then.b33)));
const wartet = p => unser(p) && p.st === 'out' && p.act.see;
const bisTick = h => { const s = S(); return s.tick + Math.max(1, Math.round((h - std()) * 6)); };
const heute = () => { const s = S(), o = s && s.ball33, f = o && o.f; return f && f.st === 'ja' && f.tag === s.day ? f : null; };
let RUFE = {}, rufT = '', ORT = '';   // wie oft heute gebeten (nicht gespeichert)
function gaeste(f) { const a = P(f.a), b = P(f.b), s = S(), h = hotel(), n = lvOf(h) >= 4 ? 26 : 18, pkt = new Map(), add = (id, v) => { if (id !== f.a && id !== f.b) pkt.set(id, Math.max(pkt.get(id) || 0, v)); };
  for (const p of [a, b]) { safe(() => { for (const id of FAM.kin(p)) add(id, 200); }); for (const k in p.rel || {}) if (p.rel[k] > 15) add(+k, p.rel[k]); }
  const ok = p => p && !p.main && !p.key /* Story-Figuren haben eigene Abende */ && (p.age || 0) >= 6 && p.home && !(p.verletzt > 0); let L = [...pkt].map(([id, v]) => [P(id), v]).filter(x => ok(x[0])).sort((x, y) => y[1] - x[1]).slice(0, n).map(x => x[0]);
  if (L.length < 10) for (const p of s.people) { if (L.length >= 10) break; if (ok(p) && (p.age || 0) >= 18 && p.id !== f.a && p.id !== f.b && !L.includes(p) && (p.home === a.home || p.job && (p.job === a.job || p.job === b.job))) L.push(p); }
  return L.map(p => p.id); }
const kann = p => p && p.st !== 'away' && !(p.verletzt > 0) && !(p.talkT > 0) && p.act && !['schlaf', 'arbeit', 'schule', 'bus'].includes(p.act.type) && p.act.akt !== 'sl' && !(p.act.then && ['arbeit', 'schule', 'bus'].includes(p.act.then.type));
// Gäste holt der Saal weder aus einem laufenden Fest noch aus dem Riesenrad (K2)
const gastFrei = p => { const A = p.act && (p.act.type === 'weg' ? p.act.then : p.act); return !(A && (A.type === 'fest' || A.fest)) && !safe(() => KRAFT33.radPaar(p.id), false); };
// lange Wege: das erste Stück fährt ein Taxi (nur wenn man weder Start noch Ausstieg gerade im Bild hat) – sonst kämen in großen Städten alle erst nach dem Fest an
const imBild = (x, y) => safe(() => { const V = G.view, q = V.toScreen(x, y, 0), a = q[0] - V.cam.x, c = q[1] - V.cam.y; return a > -12 && c > -12 && a < V.VW + 12 && c < V.VH + 24; }, false);
function kurz(p) { const n = clamp(Math.floor((H_FX - 0.3 - std()) * 13), 9, 32), L = p.path; if (!L || L.length <= n || imBild(p.x, p.y)) return; let i = L.length - n; while (i > 0 && imBild(L[i][0], L[i][1])) i--; if (i <= 0) return; p.x = L[i][0]; p.y = L[i][1]; p.path = L.slice(i); }
function hin(p, b, pos, h) { const act = { type: 'freizeit', until: bisTick(h), b33: 1 }, z = tuer(b);
  if (!pos) { PEOPLE.go(p, b, act); kurz(p); return; }
  act.aussen = 1; const d = SIM.doorOf(b), w = W(b, pos[0], pos[1]); PEOPLE.go(p, { see: 1, x: d[0], y: d[1] }, act); if (!p.path) p.path = []; if (!p.path.length) { p.x = z[0]; p.y = z[1]; } p.path.push([w[0], w[1]]); kurz(p); }
function rein(p, b, h) { p.path = [tuer(b)]; p.act = { type: 'weg', then: { type: 'freizeit', bid: b.id, until: bisTick(h), b33: 1 }, bid: b.id, until: S().tick + 30 }; p.st = 'walk'; }
function heim(p) { const b = hotel(); if (!unser(p)) return; if (p.st === 'in' || !b) { p.act.until = S().tick; if (p.st === 'walk') { p.path = []; p.st = 'out'; p.act = { type: 'warten', until: 0 }; } return; }
  if (p.st === 'walk') { p.act = { type: 'weg', then: { type: 'warten', until: 0 }, bid: 0, until: S().tick + 30 }; return; }
  p.path = [tuer(b)]; p.act = { type: 'weg', then: { type: 'warten', until: 0 }, bid: 0, until: S().tick + 30 }; p.st = 'walk'; }
function schluss(f) { for (const id of [f.a, f.b].concat(f.gast || [])) { const p = P(id); if (p) safe(() => heim(p)); } }
// Wirkung: genau einmal je Feier. Nur wer da ist oder auf dem Weg (still = Abend wurde übersprungen → alle Eingeladenen)
function wirkung(f, still) { if (f.fx) return; f.fx = 1; const o = ST(), a = P(f.a), b = P(f.b), h = hotel(), n = vor(f), L = (f.gast || []).map(P).filter(p => p && (still || unser(p))), laune = (p, v) => { p.mood = clamp((p.mood || 0) + v, -10, 10); }, rel = (x, y, v) => safe(() => { PEOPLE.relAdd(x, y, v); PEOPLE.relAdd(y, x, v); });
  for (const p of [a, b]) { laune(p, LAUNE[f.art]); p.glow = Math.max(p.glow || 0, 3); safe(() => PEOPLE.mem(p, f.art === 'hz' ? 'ball33hz' : 'ball33jb')); } rel(a, b, REL.paar);
  L.forEach((p, i) => { laune(p, LAUNE.gast); p.glow = Math.max(p.glow || 0, 1.5); safe(() => PEOPLE.mem(p, 'ball33g', { n: n.a + ' & ' + n.b })); rel(a, p, REL.gast); rel(b, p, REL.gast); if (i % 2) rel(L[i - 1], p, REL.tisch); });
  o.n++; const i = o.n; f.sz = i % 3 === 0 ? 4 : i % 3; f.da = L.length;   // stiller Wink (Szene 4) nur bei jeder dritten Feier
  const alb = f.art === 'jb' ? 'bs_alb4' : f.br === 'bs_hz3' ? 'bs_alb2' : i % 2 ? 'bs_alb1' : 'bs_alb3'; if (alb === 'bs_alb3') f.sz = 3; if (alb === 'bs_alb2') f.sz = 2;
  if (f.art === 'hz' || i === 1 || i % 5 === 0) safe(() => { const w = W(h, TOR[0], TOR[1] - 7); window.ALBUM && ALBUM.wunsch && ALBUM.wunsch('b33_' + f.tag, w[0], w[1], X(alb, n) + ' – ' + X(f.art === 'hz' ? 'bs_alb_hz' : 'bs_alb_jb', n)); });
  if (still) return; const w = W(h, TOR[0], TOR[1]); for (let k = 0; k < 34; k++) safe(() => SIM.addP('spark', w[0] + (Math.random() - 0.5) * 18, w[1] + (Math.random() - 0.5) * 8, { z: 8 + Math.random() * 10, vx: (Math.random() - 0.5) * 34, vy: (Math.random() - 0.5) * 18, vz: 14 + Math.random() * 24, g: 46, life: 1 + Math.random() * 0.6, col: ['#ffd27a', '#ff9ac0', '#fff6dc'][k % 3] }));
  safe(() => PEOPLE.bubble(a, 'herz', true)); }
function fertig(f) { const o = ST(), n = vor(f); schluss(f); o.l = { a: n.a, b: n.b, art: f.art, tag: f.tag }; o.alt.push(Math.min(f.a, f.b) + '-' + Math.max(f.a, f.b)); if (o.alt.length > 12) o.alt.shift(); if (f.art === 'hz') o.hz = [f.tag].concat(o.hz || []).slice(0, 4); /* für die Gazette: diese Hochzeit gab es wirklich */ o.f = null; }
function absagen(f, warum) { const o = ST(), n = vor(f), ja = f.st === 'ja'; briefZu(f); if (f.tag === S().day) schluss(f); o.f = null; if (ja && warum === 'haus') news('ball33', zwei('x_ausfall', n), 'brief'); }   // Paar fort oder getrennt: ganz still
const DRAUSSEN = 6;
// Hotel während der Feier versetzt: wer draußen steht oder unterwegs ist, geht zum neuen Portal
function umzug(f, b) { let n = 0; [f.a, f.b].concat(f.gast || []).forEach((id, i) => { const p = P(id); if (!p || !unser(p) || p.st === 'in') return; const a = p.act.see || (p.act.then && p.act.then.aussen); safe(() => hin(p, b, a ? (i < 2 ? PAAR[i] : PLATZ[n++] || null) : null, i > 1 && (p.age || 0) < 13 ? 21 : H_ENDE)); }); }
// Takt (sim.js, alle 10 Spielminuten): tut nur am Tag der Feier etwas
function takt() { const f = heute(); if (!f) return; const h = std(); if (h < H_RUF - 1) return; const b = saal(), s = S();
  if (!paarOk(f)) return absagen(f, 'paar'); if (!b && haus()) return;   /* Hotel wird gerade verschoben: Pause */ if (!b) return f.fx ? fertig(f) : absagen(f, 'haus');
  if (f.art === 'hz' && P(f.a).fam.st !== 'e') return absagen(f, 'paar');   // Trauung kam nicht zustande
  if (h >= H_ENDE) { wirkung(f); return fertig(f); }
  if (h < H_RUF) return; if (rufT !== s.day + ':' + f.pid) { rufT = s.day + ':' + f.pid; RUFE = {}; ORT = ''; }
  { const o = [b.x, b.y, rot(b)].join(); if (ORT && ORT !== o) umzug(f, b); ORT = o; }
  if (!f.gast.length) f.gast = gaeste(f); if (!f.zeile) { f.zeile = 1; news('ball33', zwei(f.art === 'hz' ? 'bs_abend_hz' : 'bs_abend_jb', vor(f)), 'herz', b); }
  const drin = h >= H_REIN, raus = p => p && unser(p) && ((p.st === 'out' && p.act.see) || (p.st === 'walk' && p.act.then && p.act.then.aussen)), ids = [f.a, f.b].concat(f.gast);
  let aus = f.gast.map(P).filter(raus).length;   /* abends bleiben immer mindestens fünf Gäste vor dem Portal */
  ids.forEach((id, i) => { const p = P(id); if (!p) return; const kind = i > 1 && (p.age || 0) < 13, bis = kind ? 21 : H_ENDE + 0.4;
    if (unser(p)) { if (drin && wartet(p) && h < bis - 0.5 && (i < 2 || aus > DRAUSSEN || (kind && aus > 5))) { rein(p, b, bis); if (i > 1) aus--; } return; }
    if (i < 2 && p.skip !== s.day) p.skip = s.day;   /* das Paar hat heute Abend frei */
    if (h > 21.3 || h > bis - 0.7 || (RUFE[id] || 0) >= 4 || !(i < 2 ? kann(p) || (p.st === 'in' && !(p.talkT > 0)) : kann(p) && gastFrei(p))) return; RUFE[id] = (RUFE[id] || 0) + 1; hin(p, b, drin ? null : i < 2 ? PAAR[i] : PLATZ[i - 2] || null, bis); });
  if (drin && h < 21.8) { const G0 = f.gast.map(P).filter(Boolean), L = G0.filter(p => unser(p) && p.st === 'in' && (p.age || 0) >= 16), wo = G0.filter(raus).map(p => p.path && p.path.length ? p.path[p.path.length - 1] : [p.x, p.y]), Z = PLATZ.filter(z => { const w = W(b, z[0], z[1]); return !wo.some(q => Math.hypot(q[0] - w[0], q[1] - w[1]) < 3); });
    const da0 = s.tick % 3 === 0 && L.length ? G0.filter(wartet) : [];
    if (da0.length >= DRAUSSEN) { const p = da0.sort((x, y) => (x.act.until || 0) - (y.act.until || 0) || x.id - y.id)[(s.tick / 3 | 0) % DRAUSSEN]; if (p) { rein(p, b, H_ENDE + 0.4); aus--; } }   /* Wechsel: einer geht tanzen, ein anderer kommt an die Luft */
    for (let k = 0; aus < DRAUSSEN && L.length > 2 && Z.length && k < 6; k++, aus++) { const p = L.splice((s.tick * 7 + k) % L.length, 1)[0], z = Z.splice((s.tick * 5) % Math.min(4, Z.length), 1)[0]; safe(() => { PEOPLE.leave(p); hin(p, b, z, H_ENDE); }); } }
  if (!f.fx && h >= H_FX && ((P(f.a).st === 'out' && P(f.b).st === 'out' && wartet(P(f.a)) && wartet(P(f.b))) || h >= H_REIN)) wirkung(f); }

// ---------- Gästebuch ----------
function gastTag() { const s = S(), o = ST(), g = o.gb, i = jz(s.day); if (g.s === i || s.day < o.ab + 2) return false; const art = jzArt(i), n = id => g.e.filter(x => x.id === id).length, L = GAST[art].slice().sort((a, b) => n(a) - n(b) || GAST[art].indexOf(a) - GAST[art].indexOf(b));
  g.s = i; g.e.push({ id: L[0], d: s.day }); if (g.e.length > 60) g.e.shift(); safe(() => G.debug.fame(2, 'gast')); news('ball33g', zwei('gb_stapel'), 'brief', hotel()); return true; }
// Tintenstempel zu jedem Gast (12 × 12 Pixel)
const PAL = { k: '#3a2a3e', b: '#4a5a9a', B: '#7a8ac8', r: '#a83a3e', R: '#d8706a', g: '#3f6e4a', G: '#78a878', y: '#c08a2a', Y: '#f0cc70', w: '#fdf6e0', s: '#8a8478', p: '#7a4a8a', n: '#7a5230' };
const STEMPEL = {
  gb1: ['..........k.', '.........kB.', '........kBk.', '.......kBk..', '......kBk...', '.....kBk....', '....kBk.....', '...kwk......', '...kk.......', '..k.........', '.bbb.bb.bbb.', '............'],
  gb2: ['............', '....kkkk....', '.kkkkssskkk.', '.kyysssssRk.', '.kkkkbbkkkk.', '.knnbBBbnnk.', '.knbBwBBbnk.', '.knbBBBBbnk.', '.knnbBBbnnk.', '.kkkkbbkkkk.', '............', '............'],
  gb3: ['.kk.........', 'krrk........', '.kkrk.......', '...ks.......', '....sk......', '.....sk.....', '......sk....', '.kkkk..sk...', 'kRRRRk..sk..', 'krrrrrkkkkk.', 'kkkkkkssssk.', '.ss...kkkkk.'],
  gb4: ['...kkkk.....', '..kssssk....', '.kswssssk...', '.kssssssk...', '.kyyyyyyk...', '..kkkkkk....', '...kBbk..p..', '...kBbk..pp.', '...kBbk..p.p', '...kBbk.pp..', '....kk..pp..', '............'],
  gb5: ['...kk..kk...', '..kwRkkwRk..', '..kwRkkwRk..', '..kwwkkwwk..', '..kwwwwwwk..', '..kwkwwkwk..', '..kwwRRwwk..', 'kkkkkkkkkkkk', '.kkkkkkkkkk.', '.krrrrrrrrk.', '.kkkkkkkkkk.', '..kkkkkkkk..'],
  gb6: ['............', '....kkkk....', '...kYYYYk...', '...kYwwYk...', '..kkkkkkkk..', '..kgG.kGgk..', '..kgk..kgk..', '..kgG.kGgk..', '..kgggyggk..', '..kggggggk..', '..kkkkkkkk..', '............'],
  gb7: ['.....r......', '....rrr.....', 'k..k.k.k..k.', '.kkkkkkkkkk.', '.....k......', '..BB.k.BBB..', '.BwwBkBwwwB.', 'BwwwwBwwwwwB', 'BwwwwwwwwwwB', '.BBBBBBBBBB.', '.....k......', '...kkkkk....'],
  gb8: ['.....kk.....', '....k..k....', '....k..k....', '.....kk.....', '..kkkbbkkk..', '.....bb.....', '.....bb.....', 'k....bb....k', 'kk...bb...kk', 'kbk..bb..kbk', '.kbbbbbbbbk.', '...kkkkkk...'],
  gb9: ['..kk..kk....', '.kwwkkwwk...', 'kwwwwwwwwk..', 'kwwwwwwwwk..', '.kwwwwwwk...', '..kwswswk...', '..kwswswk...', '..kkkkkkk...', '..krrrrrk...', '..kkkkkkk...', '............', '............'],
  gb10: ['.....kk.....', '.....kyk....', '....kyYk....', 'kkkkyyYYkkkk', '.kyyyYYYYyk.', '..kyyYYYyk..', '...kyYYYk...', '...kyYYYyk..', '..kyyykyyk..', '..kykk.kkyk.', '.kkk.....kk.', '............'] };
function stempel(id, px) { const M = STEMPEL[id]; if (!M) return ''; let r = ''; for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const c = M[y][x]; if (c && c !== '.') r += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" fill="' + PAL[c] + '"/>'; } return '<svg viewBox="0 0 12 12" width="' + px + '" height="' + px + '" shape-rendering="crispEdges" aria-hidden="true">' + r + '</svg>'; }
let seite = 0;
function buch(b, n) { css(); const o = ST(), E = o.gb.e, z = E.length; seite = clamp(n == null ? z - 1 : n, 0, Math.max(0, z - 1)); const e = E[seite];
  let h = '<h2>' + esc(X('gb_alb')) + '</h2><div class="body"><div class="b33buch">';
  if (!e) h += '<p class="b33leer">' + esc(X('x_gbLeer')) + '</p>';
  else { const mal = E.slice(0, seite + 1).filter(x => x.id === e.id).length, T0 = safe(() => window.t('s_sea' + jzArt(jz(e.d))), '') + ' ' + jahr(e.d);
    h += '<div class="b33kopf"><small>' + esc(T0) + ' · ' + esc(datum(e.d)) + '</small><small>' + (seite + 1) + ' / ' + z + '</small></div><p class="b33text">' + esc(X(e.id + '_text')) + '</p><div class="b33sig"><div><b>' + esc(X(e.id + '_name')) + '</b><small>' + esc(X(e.id + '_beruf')) + (mal > 1 ? ' · ' + esc(X('x_gbMal', { n: mal })) : '') + '</small></div><i>' + stempel(e.id, 60) + '</i></div>' +
      (TXT[e.id + '_frage'] ? '<div class="b33rand"><p>' + esc(pn(X(e.id + '_frage'))) + '</p><p>Rosie: ' + (en() ? '“' : '„') + esc(X(e.id + '_antw')) + (en() ? '”' : '“') + '</p></div>' : ''); }
  h += '</div></div><div class="row b33nav"><button class="ghost" id="b33vor"' + (seite > 0 ? '' : ' disabled') + ' aria-label="' + esc(X('x_gbNach')) + '"><i></i></button><button class="ghost" id="b33zu">' + esc(X('x_gbZu')) + '</button><button class="ghost" id="b33nach"' + (seite < z - 1 ? '' : ' disabled') + ' aria-label="' + esc(X('x_gbVor')) + '"><i></i></button></div>';
  ui._sheet('b33buch', h, null, 'kfit kfirma'); const $ = i => document.getElementById(i), blatt = k => { safe(() => window.SND && SND.play('klick')); buch(b, seite + k); };
  if ($('b33vor')) $('b33vor').onclick = () => blatt(-1); if ($('b33nach')) $('b33nach').onclick = () => blatt(1); if ($('b33zu')) $('b33zu').onclick = () => { if (S().b.includes(b)) ui.binfo(b); else ui.close(); }; }

// ---------- Tageswechsel ----------
function tag() { const s = S(); if (!s) return; const h = hotel(); let o = da(); if (!o && !(h && lvOf(h) >= 3)) return; o = ST();
  const f = o.f; if (f) { if (f.tag < s.day) { if (f.st === 'ja' && !f.fx && paarOk(f) && haus() && (f.art !== 'hz' || P(f.a).fam.st === 'e')) { if (!f.gast.length) f.gast = gaeste(f); wirkung(f, 1); } if (f.st === 'ja' && f.fx) fertig(f); else { briefZu(f); o.f = null; } }
    else if (!paarOk(f)) absagen(f, 'paar'); else if (!haus()) absagen(f, 'haus'); else if (f.st === 'frage' && f.tag <= s.day) { briefZu(f); o.f = null; } }
  if (!saal()) return; if (!(o.ab >= 0)) { o.ab = s.day; return; }   // am ersten Tag (auch nach dem Update) passiert nichts
  if (s.day <= o.ab) return; if (!o.f && anfrage()) return; if (!heute()) gastTag(); }
{ const alt = GB.nachEco; GB.nachEco = function () { const r = alt.apply(this, arguments); safe(tag); return r; }; }

// ---------- Gebäudekarte ----------
function block(b) { const o = da(), s = S(), f = o && o.f, n = f && vor(f), z = []; let live = '';
  if (f && f.st === 'ja') { z.push(X('bs_k_naechste', { a: n.a, b: n.b, datum: datum(f.tag, 1) })); const L = lieferanten(); if (L.length) z.push(X('x_liefer', { l: L.join(' · ') })); if (f.tag === s.day && f.fx) { live = X('bs_szene' + (f.sz || 1)); if (f.da) z.push(X('x_gebeten', { n: f.da })); } }
  else if (f) z.push(X('x_frage', n)); else z.push(X('bs_k_keine'));
  z.push(o && o.l ? X('bs_k_letzte', { a: o.l.a, b: o.l.b, datum: datum(o.l.tag) }) : X('bs_k_nie')); if (!f) z.push(X('bs_k_monat'));
  const e = o && o.gb.e[o.gb.e.length - 1]; if (e && s.day - e.d < 2) z.push(X('bs_k_gast', { gast: X(e.id + '_name'), beruf: X(e.id + '_beruf') }));
  return '<div class="b33"><b>' + esc(X('bs_k_titel')) + '</b>' + (live ? '<p class="b33live">' + esc(live) + '</p>' : '') + z.map(x => '<p>' + esc(x) + '</p>').join('') + '</div>'; }
let cssOk = 0;
function css() { if (cssOk) return; cssOk = 1; const c = document.createElement('style'); c.id = 'b33css'; c.textContent =
  '.b33{margin:4px 0 8px;padding:6px 10px 7px;border:2px solid #8a5a2a;background:linear-gradient(#fff4d8,#f7e2b4);color:#3a2412;box-shadow:inset 0 0 0 2px #fffaf0}.b33>b{display:block;font-weight:400;font-size:18px;color:#7a2230;border-bottom:1px dashed #c9a05a;margin-bottom:3px;padding-bottom:1px}#sheet .b33 p{margin:2px 0;font-size:15px;line-height:1.25;color:#3a2412;overflow-wrap:anywhere}#sheet .b33 p.b33live{color:#7a2230}' +
  '.b33buch{box-sizing:border-box;margin:14px auto 0;max-width:520px;padding:12px 16px 12px 24px;color:#33261c;background:linear-gradient(90deg,#d8bf8c 0,#f3e4c0 14px,#fbf1d8 40px,#fbf1d8 88%,#efdcb2 100%);border:2px solid #6b4a1c;box-shadow:inset 9px 0 8px -8px #6b4a1c,0 2px 0 #3a2412}' +
  '.b33kopf{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #c86a5a;padding-bottom:4px}#sheet .b33buch small{font-size:14px;color:#7a5c38}#sheet .b33buch .b33text{margin:8px 0 6px;font-size:18px;line-height:26px;color:#2e2f5e;background:repeating-linear-gradient(transparent 0 25px,#d9c9a0 25px 26px);overflow-wrap:anywhere}' +
  '.b33sig{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}.b33sig>div{min-width:0}.b33sig b{display:block;font-weight:400;font-size:20px;color:#2e2f5e}.b33sig i{flex:0 0 60px;transform:rotate(-7deg);opacity:.92}.b33sig svg{display:block}' +
  '#sheet .b33rand{margin-top:8px;padding:5px 9px;background:#fff8b8;border-left:3px solid #d8b83a;box-shadow:1px 2px 0 rgba(60,40,20,.25)}#sheet .b33rand p{margin:2px 0;font-size:15px;line-height:1.25;color:#4a3a1a}.b33leer{text-align:center;padding:26px 0}#sheet .b33buch .b33leer{color:#7a5c38}' +
  '#sheet .b33nav{flex-wrap:nowrap}#sheet .b33nav button{min-height:44px}#sheet .b33nav #b33zu{flex:1 1 auto}#sheet .b33nav #b33vor,#sheet .b33nav #b33nach{flex:0 0 56px;display:flex;align-items:center;justify-content:center}.b33nav i{display:block;width:0;height:0;border:8px solid transparent}#b33vor i{border-right:12px solid currentColor;border-left:0}#b33nach i{border-left:12px solid currentColor;border-right:0}' +
  '@media (max-height:480px) and (min-width:640px){.b33buch{max-width:640px;margin-top:14px;padding:8px 16px 8px 24px}.b33buch:has(.b33rand){display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);column-gap:16px;align-content:start}.b33buch .b33kopf{grid-column:1/-1}.b33buch .b33sig{grid-column:1}#sheet .b33buch .b33rand{grid-column:2;grid-row:2/4;align-self:start}' +
  '#sheet .b33buch .b33text{margin:5px 0 4px;font-size:16px;line-height:21px;background:repeating-linear-gradient(transparent 0 20px,#d9c9a0 20px 21px)}.b33sig i{flex-basis:46px}.b33sig svg{width:46px;height:46px}}';
  document.head.appendChild(c); }
function karte(b, o) { o.lines = o.lines || []; o.actions = o.actions || []; const lv = lvOf(b); if (lv < 3) { o.lines.push(X(lv < 2 ? 'bs_k_vor3' : 'bs_k_vor3b')); return; } if (b.closed) return;
  const d = da(), n = d ? d.gb.e.length : 0; o.actions.push({ id: 'b33buch', label: X('x_gbT') + (n ? ' (' + n + ')' : ''), fn: () => setTimeout(() => buch(b), 30) }); }
function anschluss() { if (!window.G || !G.buildingInfo || !window.ui || !ui.statPh || !window.STORY || !STORY.readPost) return false; css();
  if (!G.buildingInfo._b33) { const alt = G.buildingInfo; const w = function (b) { const o = alt.apply(this, arguments); try { if (o && b && b.t === 'hotel') karte(b, o); } catch (e) { console.warn('ballsaal33 karte', e); } return o; }; for (const k in alt) w[k] = alt[k];   /* Merker anderer Haken mitnehmen */ w._b33 = 1; G.buildingInfo = w; }
  if (!ui.statPh._b33) { const o = ui.statPh, w = function (b, col) { const h = o.apply(this, arguments); return !col && b && b.t === 'hotel' && lvOf(b) >= 3 && !b.closed ? h + safe(() => block(b), '') : h; }; for (const k in o) w[k] = o[k]; w._b33 = 1; ui.statPh = w; }
  if (!STORY._b33) { STORY._b33 = 1; const o = STORY.readPost; STORY.readPost = function (id) { if (lies(id)) return; return o.apply(this, arguments); }; }
  return true; }
{ let n = 0; (function an() { if (!safe(anschluss, false) && ++n < 160) setTimeout(an, 250); })(); }
// Gazette (momente.js, beim Druck): Ballsaal-Zeile nur, wenn die Feier stattfand; sonst eine kleine, ehrliche Zeile
const gzArt = d => { const o = da(), f = o && o.f; return (o && (o.hz || []).includes(d)) || (f && f.tag === d && f.fx) ? 'hochzeitB' : 'hochzeitK'; };
// Hochzeits-Meldung von familie.js: gleiche Meldung, nur der Ort ist das Grand
const gebucht = (a, b) => { const o = da(), f = o && o.f; return !!f && f.st === 'ja' && f.art === 'hz' && (b == null ? f.a === a || f.b === a : (f.a === a && f.b === b) || (f.a === b && f.b === a)); };
const belegt = id => { const o = da(), f = o && o.f; return !!f && (f.a === id || f.b === id); };   // Stadtleben fragt dieses Paar nicht auch noch nach dem Marktplatz
{ const alt = FAM.evText; FAM.evText = function (e, l) { if (e && e.k === 'hochzeit' && e.names && gebucht(e.a, e.b)) return X('x_hochzeit', { 0: e.names[0], 1: e.names[1] }, l || (en() ? 'en' : 'de')); return alt.apply(this, arguments); }; }
if (window.I18N) { for (const [k, x] of [['ball33hz', 'x_mem_hz'], ['ball33jb', 'x_mem_jb'], ['ball33g', 'x_mem_g']]) { I18N.de['s_m_' + k] = TXT[x][0]; I18N.en['s_m_' + k] = TXT[x][1]; } }

// ======================================================================================================
// Grafik: Blumenbogen, Laternen-Masten, Windlichter, tanzende Schatten (Punktmodelle über WART.K2), Lichterketten und Lichtschein
// ======================================================================================================
const WA = window.WART, K2 = WA && WA.K2;
if (K2) { const { def, lin, mulc } = K2, C = { weiss: lin('#f4eee0'), weissD: lin('#cfc4ac'), rosa: lin('#f2a0b4'), rose: lin('#d8506e'), wein: lin('#8e2c44'), gelb: lin('#ffd668'), blatt: lin('#3f7a42'), blatt2: lin('#5c9a50'), blattD: lin('#28522e'), gold: lin('#e0b448'), warm: lin('#ffb860'), glut: lin('#ffe6a8') };
  /* Rose: eine Farbe, etwa 2 × 2 Punkte, ein heller Tupfer oben links – aus der Nähe klar als Blüte lesbar, von weitem ruhig */
  const rose = (m, x, y, z, c, r) => { r = r || 1.12; m.ell(x, y, z, r, r * 0.8, r, o => { o.c = c; o.sp = 0.04; o.bias = 1.1; }); m.ell(x - r * 0.35, y + r * 0.75, z + r * 0.4, r * 0.42, r * 0.3, r * 0.42, o => { o.c = [Math.min(1, c[0] * 1.5 + 0.08), Math.min(1, c[1] * 1.5 + 0.08), Math.min(1, c[2] * 1.5 + 0.08)]; o.bias = 1.6; }); };
  const birne = (m, x, y, z, an) => m.ell(x, y, z, 0.45, 0.45, 0.5, o => { o.c = an ? C.glut : mulc(C.gelb, 0.6); if (an) o.e = mulc(C.warm, 2.4); o.bias = 0.9; });
  // Bogen: v = Licht an | Goldhochzeits-Farben << 1
  def('b33_bogen', 1, 1, 30, (m, v) => { const an = v & 1, F = v & 2 ? [C.weiss, C.gelb, C.weiss, C.gold] : [C.weiss, C.rosa, C.rose, C.weiss, C.wein], R = 6.4, zb = 9.5; let k = 0;
    for (const s of [-1, 1]) for (const dy of [-1, 1]) m.tube([8 + s * R, 8 + dy, 0], [8 + s * R, 8 + dy, zb], 0.45, o => { o.c = C.weiss; o.sp = 0.2; });
    for (const s of [-1, 1]) { for (let z = 1.6; z < zb; z += 2.2) m.tube([8 + s * R, 7, z], [8 + s * R, 9, z + 0.6], 0.3, o => { o.c = C.weissD; }); m.box(8 + s * R - 1.3, 6.6, 0, 8 + s * R + 1.3, 9.4, 1.4, o => { o.c = C.weissD; }, o => { o.c = C.blattD; }); }
    for (let i = 0; i <= 34; i++) { const a = Math.PI * i / 34; m.ell(8 - Math.cos(a) * R, 8, zb + Math.sin(a) * R * 0.92, 1.05, 1, 1.05, o => { o.c = i % 6 < 3 ? C.blatt : C.blattD; o.sp = 0.05; }); }   /* ruhiges Laub in zwei Tönen */
    for (const s of [-1, 1]) for (let z = 2.2, j = 0; z < zb; z += 1.1, j++) m.ell(8 + s * R, 8.3, z, 0.95, 0.9, 0.9, o => { o.c = j % 4 < 2 ? C.blatt : C.blattD; o.sp = 0.05; });
    for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; rose(m, 8 - Math.cos(a) * R, 9, zb + Math.sin(a) * R * 0.92, F[i % F.length], i === 3 ? 1.4 : 0); }   /* sieben Rosen im Bogen, vier je Seite im Wechsel */
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) rose(m, 8 + s * R, 9.1, 2.6 + i * 3.5, F[(i * 2 + (s > 0 ? 1 : 3)) % F.length]);
    for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; birne(m, 8 - Math.cos(a) * (R - 1.9), 9.2, zb + Math.sin(a) * (R - 1.9) * 0.92, an); }
    if (an) m.light(8, 10, 10, 26, C.warm, 0.5, 'lamp'); });
  // Mast mit Blumengirlande und Laterne: v = Licht | Farben << 1
  def('b33_mast', 1, 1, 30, (m, v) => { const an = v & 1, F = v & 2 ? [C.weiss, C.gelb] : [C.rosa, C.weiss, C.rose]; m.cyl(8, 8, 0.6, 0, 19, o => { o.c = C.weiss; o.sp = 0.15; }, o => { o.c = C.weissD; }); m.cyl(8, 8, 1.5, 0, 1.3, o => { o.c = C.weissD; }, o => { o.c = C.blattD; });
    for (let z = 2.4, i = 0; z < 17.5; z += 0.6, i++) { const a = z * 0.7; if (Math.cos(a) + Math.sin(a) < -0.5) continue; m.ell(8 + Math.cos(a) * 0.95, 8 + Math.sin(a) * 0.95, z, 0.6, 0.6, 0.6, o => { o.c = i % 8 < 5 ? C.blatt : C.blattD; o.sp = 0.05; }); }
    for (const [z, i] of [[5, 0], [9.6, 1], [14.2, 2]]) rose(m, 8.7, 8.9, z, F[i % F.length], 1.05); for (const [dx, dy, i] of [[-1.2, 1.5, 1], [1.5, -1.2, 0], [1.2, 1.2, 2]]) rose(m, 8 + dx, 8 + dy, 1.7, F[i % F.length], 1.1);
    m.box(7.1, 7.1, 19, 8.9, 8.9, 21.4, (o, u, z) => { const r = u < 0.4 || u > 1.5 || z < 0.4 || z > 2.2; o.c = r ? C.gold : C.glut; o.sp = r ? 0.6 : 0.3; if (!r && an) o.e = mulc(C.warm, 1.9); }, o => { o.c = C.gold; }); m.ell(8, 8, 21.9, 0.4, 0.5, 0.5, o => { o.c = C.gold; }); if (an) m.light(8, 8, 20, 26, C.warm, 0.5, 'lamp'); });
  // Windlicht am Kiesrand
  def('b33_licht', 1, 1, 8, (m, v) => { m.cyl(8, 8, 0.8, 0, 2.6, (o, u, z) => { o.c = z < 0.5 || z > 2.2 ? C.gold : C.glut; o.sp = 0.6; if ((v & 1) && z >= 0.5 && z <= 2.2) o.e = mulc(C.warm, 1.7); }, o => { o.c = C.warm; if (v & 1) o.e = mulc(C.warm, 1.2); }); }); }
// Tanzpaar als Schattenriss im Saalfenster: fertig gesetzte Punkte (4 × 6), mit der Wand geschert. sued = Wand läuft im Bild nach rechts unten, sonst nach rechts oben; ph = Drehschritt
const RISS = [['.M..', '.MW.', 'AMW.', '.MWA', '.MWW', '.M.W'], ['..M.', '.WM.', '.WMA', 'AWM.', 'WWM.', 'W.M.']], RC = {};
function riss(sued, ph) { const key = sued * 2 + ph; if (RC[key]) return RC[key]; const w = 4, h = 8, n = w * h, sp = { w, h, ax: 2, ay: 7, alb: new Float32Array(n * 3), nrm: new Float32Array(n * 3), emi: new Float32Array(n * 3), dep: new Float32Array(n).fill(-1e9), spec: new Float32Array(n), lights: [], smoke: [], steam: [], fogE: [] };
  RISS[ph].forEach((z, y) => { for (let x = 0; x < w; x++) if (z[x] !== '.') { const k = (y + (sued ? x >> 1 : 1 - (x >> 1))) * w + x, c = z[x] === 'M' ? [0.03, 0.022, 0.03] : z[x] === 'W' ? [0.12, 0.03, 0.045] : [0.07, 0.03, 0.035]; for (let i = 0; i < 3; i++) { sp.alb[k * 3 + i] = c[i]; sp.emi[k * 3 + i] = c[i] * 0.35; } sp.nrm[k * 3 + 1] = 0.7; sp.nrm[k * 3 + 2] = 0.7; sp.dep[k] = 0; } });
  return RC[key] = sp; }
const MAST = [[23, 46.6], [57.4, 46.6]], WL = [[29, 34.6], [45.4, 33.8], [51.5, 46.4], [28.4, 46.6]];
let ITEMS = [], API = null, IDX = 0, BILD = '', AN = 0;
// sichtbar? Vorderseite (+Y im Modell) zeigt nur bei Drehung 0 und 3 zur Kamera, die Ostseite (+X) bei 0 und 1, die Westseite (−X) bei 2 und 3
const vorn = q => q === 0 || q === 3, ost = q => q < 2;
function bereit() { const f = heute(); if (!f || !K2) return null; const h = std(); if (h < H_DEKO || h >= H_ENDE + 0.5) return null; const b = saal(); return b ? { f, b, h, q: rot(b) } : null; }
function sammeln(Z) { const { f, b, h, q } = Z, an = h >= H_LICHT ? 1 : 0, v = an | (f.art === 'jb' ? 2 : 0), ph = Math.floor(performance.now() / 620), tanz = h >= H_REIN && f.fx, key = [b.id, b.x, b.y, q, v, tanz ? ph : 0].join(); if (key === BILD) return; BILD = key; AN = an; ITEMS = [];
  const add = (id, vv, p, d) => { const w = W(b, p[0], p[1]); ITEMS.push({ id, v: vv, x: w[0], y: w[1], d: w[0] + w[1] + (d || 0), o: { b33_bogen: 13, b33_mast: 18, b33_paar: 9 }[id] || 2 }); };   // o: Höhe des Bildes für den Tiefenvergleich mit Hauswänden (Tiefe dort = X + Y + Z)
  add('b33_bogen', v, TOR, 1); for (const p of MAST) add('b33_mast', v, p); for (const p of WL) add('b33_licht', an, p);
  if (tanz) { const L = []; if (vorn(q)) for (const x of [6.8, 11.4, 16]) L.push([x, 41.4, q === 0]); if (ost(q)) for (const y of [30.6, 34.8, 39]) L.push([19.4, y, q === 1]); else for (const y of [31.6, 37]) L.push([3.6, y, q === 3]);
    L.forEach((p, i) => { if ((ph + i * 2) % 7 < 1) return; add('b33_paar', 0, p, 3); const it = ITEMS[ITEMS.length - 1]; it.sp = riss(p[2] ? 1 : 0, (ph + i) & 1); it.z = 3.4; }); }   /* ab und zu ist ein Fenster leer */
  ITEMS.sort((x, y) => x.d - y.d); }
function anfang(api) { const Z = bereit(); if (!Z) { BILD = ''; return null; } sammeln(Z); API = api; IDX = 0; API.q = Z.q; return davor; }
function davor(dep) { while (IDX < ITEMS.length && ITEMS[IDX].d <= dep) { const it = ITEMS[IDX++]; try { const sp = it.sp || WA.model(it.id, it.v, API.q), x = it.sp ? it.x : it.x - 8, y = it.sp ? it.y : it.y - 8; if (!sp) continue; if (sp._k) sp._k = null;   /* Nahansicht: gleich das normale Bild nehmen (der Bau-Thread kennt b33_* nicht, sonst fehlt der Bogen dort minutenlang halb) */
    const X0 = Math.round(API.OX + x - y - sp.ax), Y0 = Math.round(API.OY + (x + y) / 2 - (it.z || 0) - sp.ay);
  if (X0 - API.cx > API.VW + 8 || Y0 - API.cy > API.VH + 8 || X0 + sp.w - API.cx < -8 || Y0 + sp.h - API.cy < -8) continue; API.spr(sp, X0, Y0, API.cx, API.cy, it.d + it.o); } catch (e) { /* Bild nie stören */ } } }
function licht(dyn, toScreen, cx, cy, dark) { const Z = bereit(); if (!Z || Z.h < H_LICHT) return; const nk = Math.min(1, dark || 0); if (nk < 0.06) return; const { b, h } = Z, t = performance.now(), saalK = h >= H_REIN - 0.5 ? 1 : 0.55, w = 0.94 + 0.06 * Math.sin(t / 700);
  const L = (mx, my, z, r, c, i) => { const p = W(b, mx, my), s = toScreen(p[0], p[1], z); dyn.push([Math.round(s[0] - cx), Math.round(s[1] - cy), r, c, i * nk]); };
  L(11.5, 44, 5, 34, [1.6, 1.05, 0.5], 0.34 * saalK * w); L(22.5, 35, 5, 26, [1.6, 1.05, 0.5], 0.3 * saalK * w); L(11.5, 34.5, 19, 34, [1.6, 1.15, 0.6], 0.3 * saalK * w);   // Saal: Fenster und Glaslaterne
  L(TOR[0], TOR[1] - 1, 8, 30, [1.5, 1, 0.6], 0.24); for (const p of MAST) L(p[0], p[1], 20, 20, [1.5, 1.05, 0.55], 0.24); for (const p of WL) L(p[0], p[1], 2, 9, [1.5, 0.95, 0.45], 0.4); }
// Lichterketten: einmal je Funkel-Phase in eine kleine Zwischenfläche gebacken, je Bild nur ein Kopieren
const PHASEN = 3; let KC = { key: '', c: [] };
function kette(g, A, B, n, sag, Q) { let px = null, py = null; for (let i = 0; i <= n; i++) { const k = i / n, p = W(Q.b, A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k), s = Q.ts(p[0], p[1], A[2] + (B[2] - A[2]) * k - Math.sin(k * Math.PI) * sag), X0 = Math.round(s[0] - Q.x), Y0 = Math.round(s[1] - Q.y);
    if (!Q.ohne && px != null) { g.globalAlpha = Q.an && Q.nk > 0.3 ? 0.3 : 0.4; g.fillStyle = '#4a3e30'; const m = Math.max(1, Math.abs(X0 - px), Math.abs(Y0 - py)); for (let j = 0; j < m; j++) g.fillRect(Math.round(px + (X0 - px) * j / m), Math.round(py + (Y0 - py) * j / m), 1, 1); }
    if (i > 0 && i < n && i % 2 === 0) { const hell = Q.an && ((i >> 1) * 5 + Q.ph * 2) % 6 === 0; g.globalAlpha = Q.an ? 0.7 + 0.3 * Q.nk : 0.85; g.fillStyle = Q.an ? (hell ? '#ffffff' : ['#ffe6a8', '#ffc890', '#ffd6dc'][(i >> 1) % 3]) : '#c8b890'; g.fillRect(X0, Y0 + 1, 1, 1); if (Q.an && Q.nk > 0.3) { g.globalAlpha = (hell ? 0.4 : 0.22) * Q.nk; g.fillRect(X0 - 1, Y0 + 1, 3, 1); g.fillRect(X0, Y0, 1, 3); } }
    px = X0; py = Y0; } g.globalAlpha = 1; }
function ketten(g, q, Q) { const top = [40, 47, 15.6], [m0, m1] = MAST.map(p => [p[0], p[1], 19]);
  if (vorn(q)) { kette(g, m0, top, 14, 2.6, Q); kette(g, top, m1, 14, 2.6, Q); kette(g, m0, [28.6, 35, 11.6], 12, 2, Q); kette(g, m1, [52, 28.6, 18], 14, 2.6, Q); Q.ohne = 1; kette(g, [4, 41.2, 16.4], [19, 41.2, 16.4], 12, 0.8, Q); }
  Q.ohne = 1; if (q === 0) kette(g, [19.2, 41, 16.4], [19.2, 30, 16.4], 10, 0.8, Q); }
const KW = 132, KH = 112;   // reicht für das ganze Grundstück (64 × 48 → 112 breit, 56 + 19 hoch)
function draw(g, toScreen, cx, cy, VW, VH, dark) { const Z = bereit(); if (!Z || !vorn(Z.q)) return; const c = W(Z.b, 32, 24), s = toScreen(c[0], c[1], 0), x = Math.round(s[0]) - KW / 2, y = Math.round(s[1]) - 64; if (x - cx > VW || y - cy > VH || x + KW < cx || y + KH < cy) return;
  const an = Z.h >= H_LICHT, nk = Math.round(Math.min(1, dark || 0) * 8) / 8, key = [Z.b.id, Z.b.x, Z.b.y, Z.q, an, nk].join(); if (KC.key !== key) KC = { key, c: [] };
  const ph = an ? Math.floor(performance.now() / 560) % PHASEN : 0; let k = KC.c[ph]; if (!k) { k = KC.c[ph] = document.createElement('canvas'); k.width = KW; k.height = KH; ketten(k.getContext('2d'), Z.q, { b: Z.b, ts: toScreen, x, y, an, nk, ph }); }
  g.drawImage(k, Math.round(x - cx), Math.round(y - cy)); }
// Moment-Musik (audio.js): vorhandene Aufnahme, nur wenn der Ort im Bild ist
function musik() { const f = heute(); if (!f || !f.fx) return null; const h = std(), b = saal(); return b && h >= H_FX && h < H_ENDE ? { pos: W(b, 30, 42), kind: f.art === 'hz' ? 'hochzeit' : 'romantisch' } : null; }

window.BALLSAAL33 = { feiert: p => !!p && unser(p), TXT, ST, tag, takt, lies, buch, block, suche, anfrage, wirkung, gastTag, paarOk, saal, heute, lieferanten, gebucht, gzArt, belegt, tagBelegt: d => { const o = da(), f = o && o.f; return !!f && f.st === 'ja' && f.tag === d; }, musik, anfang, licht, draw, W, STEMPEL, get gzK() { return [[TXT.x_gz_t[0], TXT.x_gz0[0], TXT.x_gz_t[1], TXT.x_gz0[1]]]; }, get gz() { return [[TXT.x_gz_t[0], TXT.x_gz[0], TXT.x_gz_t[1], TXT.x_gz[1]]]; }, get on() { const o = da(); return !!(o && o.f && o.f.st === 'ja' && o.f.tag === S().day); } };
})();
