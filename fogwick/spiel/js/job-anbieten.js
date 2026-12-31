// Fogwick 1985 – „Job anbieten“ (Konzept: /home/claude/konzept/Job anbieten.md, Etappen 1–3). Marker 32-JOB, LW3-4 (Lehrstelle anbieten, Stufe/Anspruch). window.JOBA
// Etappe 1: fester Knopf „Job anbieten“ in der Akten-Knopfzeile (ab Bekannter), Liste aller Betriebe mit freier Stelle
//           (Traumjob mit Stern nur bei bekanntem Wunsch, dann Interessen, dann Entfernung), Bestätigung im selben Fenster,
//           Vormerken bei vollen Betrieben, unter 18: „Für später vormerken“ ab 16.
// Etappe 2: Antwort aus festen Punkten (Ja ab 4, freudig ab 8 oder Traumjob), Nein immer mit genau einem Grund und nie mit Abzug,
//           1 Angebot je Person und Tag, Herzen nur 1× in 28 Tagen, Erinnerung „jo“ (GED), Minus-Konto-Zeile mit zwei Wegen.
// Etappe 3: Abschnitt „Als Pächter“ (ab Freund, Einlage, Will), Weg „erst Angestellter, später Pächter“ (L.aj: 10 Tage → 14 gute Tage
//           → Brief ins Postfach, nie ein Fenster), Pacht-Übergabe mit Album-Foto + Zeitungszeile.
// Schutz: angenommene Stellen setzen L.vj → LW.fest(p) → wegWechsel/hire setzen die Person nicht um.
// Spielstand (alles optional, beim ersten Zugriff angelegt): p.lw.ja (Tag des letzten Angebots) · p.lw.an {bid: Grund} · p.lw.jv {b,t,d,sp,k}
//   (Vormerkung frei gewählter Betrieb / für später) · p.lw.jh (Tag der letzten Herz-Gabe) · p.lw.jm (war beim Einstellen im Minus)
//   · p.lw.aj { b, d, at (Arbeitstage), lt (gute Tage), k (0–3), bd (Brief-Tag), nein, such, pa } – Haken für die Lehrzeit (Lebenswege 2).
(function (root) {
'use strict';
const W = root, G = () => W.G, S = () => W.G && W.G.S, SIM = () => W.SIM, PE = () => W.PEOPLE, LWm = () => W.LW;
const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
const en = () => W.LANG === 'en';
const day = () => (S() ? S().day || 0 : 0);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? o[k] : m));
const pById = id => safe(() => SIM().personById(+id), null);
const bOf = id => (id ? safe(() => SIM().bOf(id), null) : null);
const DB = b => safe(() => SIM().DB(b) || {}, {});
const bn = b => safe(() => SIM().bn(b), b ? b.t : '');
const fmt = n => Math.round(n).toLocaleString(en() ? 'en-US' : 'de-DE');
const pName = s => safe(() => (typeof W.pName === 'function' ? W.pName(s) : String(s).replace(/\{name\}/g, '')), String(s).replace(/\{name\}/g, ''));
const CFG = { ja: 4, freude: 8, kurz: 12, weit: 30, zufrieden: 20, herz: 28, vorAb: 16, lvJob: 1, lvPacht: 3, aj1: 10, aj2: 14, ajMin: 24, ajPerf: 0.85, ajNein: 28, pachtTage: 14, lehre: 24 };   // [S]

// ------------------------------------------------------------------------------------------------ Texte DE / EN
const L = (de, en) => ({ de, en });
const T = {
  knopf: L('Job anbieten', 'Offer a job'), knopfSp: L('Für später vormerken', 'Reserve for later'), knopfSpK: L('Vormerken', 'Reserve'), kennen: L('erst kennenlernen', 'get to know first'), schule: L('Geht noch zur Schule.', 'Still at school.'),
  titel: L('Job anbieten', 'Offer a job'), titelSp: L('Für später vormerken', 'Reserve for later'),
  hinweis: L('Frag doch mal, welche Arbeit gefällt.', 'Why not ask what kind of work they’d like?'), frag: L('Fragen', 'Ask'),
  heute: L('Für heute hast du {n} schon gefragt. Morgen gern wieder.', 'You’ve already asked {n} today. Try again tomorrow.'),
  spH: L('{n} geht noch zur Schule. Merk eine Stelle vor – mit 18 bekommt {n} sie zuerst.', '{n} is still at school. Reserve a job – at 18, {n} gets it first.'),
  hTraum: L('Traumjob', 'Dream job'), hInt: L('Passt zu den Interessen', 'Fits their interests'), hRest: L('Weitere freie Stellen', 'Other open jobs'), hVoll: L('Gerade voll ({n})', 'Full right now ({n})'),
  hAlle: L('Betriebe', 'Businesses'), keine: L('Gerade ist nirgends eine Stelle frei.', 'No job is open anywhere right now.'),
  frei: L('{n} frei', '{n} open'), voll: L('voll', 'full'), min: L('{n} Min.', '{n} min'), felder: L('{n} Felder', '{n} tiles'), da: L('arbeitet hier', 'works here'),
  w_passt: L('könnte passen', 'might fit'), w_nicht: L('eher nicht', 'probably not'), w_freut: L('würde sich freuen', 'would be glad'), w_zuliebe: L('macht es dir zuliebe', 'would do it for you'),
  frJob: L('{n} bei {b} anstellen?', 'Hire {n} at {b}?'), frVm: L('{b} für {n} vormerken?', 'Reserve {b} for {n}?'), frPa: L('{n} {b} als Pächter anbieten?', 'Offer {n} the lease of {b}?'), frPaF: L('{n} {b} als Pächterin anbieten?', 'Offer {n} the lease of {b}?'),
  folge: L('Die Stelle bei {a} wird frei.', 'The job at {a} opens up.'), ja: L('Ja, fragen', 'Yes, ask'), ab: L('Abbrechen', 'Cancel'),
  vm: L('vormerken', 'reserve'), vmIst: L('Vorgemerkt: {b}', 'Reserved: {b}'), vmSp: L('Mit 18 zuerst dran: {b}', 'First in line at 18: {b}'), vmX: L('Vormerkung lösen', 'Cancel reservation'),
  vmH: L('Wird dort eine Stelle frei, bekommt {n} sie zuerst.', 'When a job opens there, {n} gets it first.'),
  hPa: L('Als Pächter', 'As a tenant'), paLock: L('ab Freund', 'from Friend'), paLockT: L('Einen Laden vertraut man jemandem an, den man gut kennt.', 'You trust a shop to someone you know well.'),
  paB18: L('18 oder älter', '18 or older'), paBFr: L('Ihr seid Freunde', 'You are friends'), paBEin: L('Einlage selbst zahlen', 'Pays the stake themselves'), paBWill: L('Will einen eigenen Laden – das sagt die Antwort', 'Wants a shop of their own – the answer will tell'),
  paEin: L('Einlage {g} G', 'Stake {g} G'), paLeer: L('steht leer', 'empty'), paStadt: L('Stadtbetrieb – du gibst ihn dann ab', 'Town business – you hand it over'),
  paVN: L('Vorher: Gewinn und Kosten bei der Stadt. Nachher: Ertrag geht an {n}, du bekommst die Pacht.', 'Before: profit and costs stay with the town. After: earnings go to {n}, you get the rent.'),
  paKeine: L('Gerade gibt es keinen freien Laden zum Pachten.', 'There is no shop free to lease right now.'), paFehlt: L('es fehlen {g} G', '{g} G short'),
  minus: L('Im Minus: {g} G', 'In the red: {g} G'), minusH: L('Geld hilft einmal, Arbeit hilft dauerhaft.', 'Money helps once, work helps for good.'), umschlag: L('Umschlag schicken', 'Send an envelope'),
  zeileH: L('Arbeit vermitteln', 'Find them work'), zeileT: L('Öffnet die Liste aller Betriebe mit freier Stelle.', 'Opens the list of all businesses with an open job.'),
  ajH: L('Erst angestellt, später Pächter', 'First employed, then tenant'), aj0: L('Angekommen', 'Settled in'), aj1: L('Kann den Laden', 'Knows the shop'), aj2: L('Mein Laden', 'My shop'), aj2b: L('Eigener Laden gesucht', 'Looking for a shop'),
  ajTage: L('{n} von {m} Tagen', '{n} of {m} days'), ajGut: L('{n} von {m} guten Tagen', '{n} of {m} good days'), ajSpart: L('spart auf die Einlage: {a} / {b} G', 'saving for the stake: {a} / {b} G'), ajBrief: L('hat dir geschrieben', 'has written to you'), ajNein: L('bleibt gern angestellt', 'happy to stay employed'),
  ajSagt: L('Was {n} so sagt', 'What {n} says'),
  sagStress: L('„Ich bin gerade ziemlich durch. Das wird wieder.“', '“I’m pretty worn out right now. It’ll pass.”'), sagLaune: L('„Mir fehlt gerade der Schwung.“', '“I’m a bit low on steam lately.”'), sagZu: L('„Die Schicht ist mir manchmal zu lang. Ich gewöhn mich dran.“', '“The shift is long some days. I’m getting used to it.”'),
  sagGeschlossen: L('„Wenn der Laden zu ist, kann ich nichts zeigen.“', '“When the place is closed, there’s nothing to show.”'),
  toastVm: L('{n} hat die vorgemerkte Stelle bei {b} bekommen.', '{n} got the reserved job at {b}.'), toastPa: L('{n} führt jetzt {b}.', '{n} now runs {b}.'),
  briefT: L('{n} hat eine Frage zu „{b}“', '{n} has a question about “{b}”'),
  brief1: L('Ich arbeite jetzt seit {t} Tagen bei {b}. Ich kenne jede Ecke, jede Schraube und die Stammkundschaft beim Namen.', 'I’ve been working at {b} for {t} days now. I know every corner, every screw and the regulars by name.'),
  brief1h: L('Ich kenne jeden Automaten in der Halle beim Namen. Und welcher bei Regen hakt.', 'I know every machine in the hall by name. And which one jams when it rains.'),
  brief2: L('Die Einlage von {g} G hab ich mir zusammengespart. Darf ich den Laden als Pächter führen?', 'I’ve saved up the {g} G stake. May I run the place as its tenant?'),
  brief2f: L('Die Einlage von {g} G hab ich mir zusammengespart. Darf ich den Laden als Pächterin führen?', 'I’ve saved up the {g} G stake. May I run the place as its tenant?'),
  brief3: L('Danke, dass du mich damals gefragt hast, {name}. Ein Nein ist auch in Ordnung – dann bleib ich gern dabei.', 'Thank you for asking me back then, {name}. A no is fine too – then I’ll gladly stay on.'),
  briefStadt: L('Bisher ist es ein Stadtbetrieb: Der Ertrag ginge dann an mich, die Stadt bekäme die Pacht.', 'Right now it’s a town business: the earnings would go to me, the town would get the rent.'),
  bJa: L('Ja, übergeben', 'Yes, hand it over'), bSp: L('Später', 'Later'), bNein: L('Nein, angestellt bleiben', 'No, stay employed'),
  bFehlt: L('{n} fehlen noch {g} G – frag später noch einmal.', '{n} is still {g} G short – ask again later.'), bWeg: L('Das geht gerade nicht mehr: {b} ist schon vergeben.', 'That’s no longer possible: {b} is already taken.'),
  newsF: L('Neue Chefin in {b}: {n}', 'New boss at {b}: {n}'), newsM: L('Neuer Chef in {b}: {n}', 'New boss at {b}: {n}'),
  album: L('{n} vor {b} – der erste Tag als Pächter', '{n} outside {b} – first day as tenant'), albumF: L('{n} vor {b} – der erste Tag als Pächterin', '{n} outside {b} – first day as tenant'),
};
// Antworten je Ton (stimme.js: s schüchtern · f forsch · t trocken · h herzlich · g grantig · v verträumt). {name} nur beim freudigen Ja.
const FREUDE = {
  s: L('„{b}“? Wirklich ich? … Ja. Sehr gern sogar. Danke, {name}.', '“{b}”? Really me? … Yes. Very much so. Thank you, {name}.'),
  f: L('{b}? Da sag ich nicht Nein! Morgen früh steh ich vor der Tür, {name}.', '{b}? I won’t say no to that! I’ll be at the door first thing tomorrow, {name}.'),
  t: L('{b}. Hm. Das ist tatsächlich genau das, was ich wollte. Danke, {name}.', '{b}. Hm. That is actually exactly what I wanted. Thanks, {name}.'),
  h: L('Oh, {name}! {b} – das ist ja wunderbar. Ich freu mich riesig.', 'Oh, {name}! {b} – that’s wonderful. I’m over the moon.'),
  g: L('{b}? … Na schön, ich geb’s zu: Das ist gut. Danke, {name}.', '{b}? … Fine, I admit it: that’s good. Thanks, {name}.'),
  v: L('{b} … davon hab ich schon geträumt. Ja, {name}, unbedingt.', '{b} … I’ve dreamed about that. Yes, {name}, absolutely.'),
  '': L('Ja, gern! {b} passt richtig gut zu mir. Danke, {name}.', 'Yes, gladly! {b} suits me really well. Thanks, {name}.'),
};
const JA = {
  s: L('Na gut … ich probier’s. Wenn sie mich dort wollen.', 'All right … I’ll give it a try. If they’ll have me.'),
  f: L('Warum nicht? Ich probier’s mal bei {b}.', 'Why not? I’ll give {b} a go.'),
  t: L('Gut. Arbeit ist Arbeit. Ich fang bei {b} an.', 'Fine. Work is work. I’ll start at {b}.'),
  h: L('Das ist lieb von dir. Ich probier’s bei {b}.', 'That’s kind of you. I’ll give {b} a try.'),
  g: L('Hmpf. Na gut. Aber nur, weil du fragst.', 'Hmph. All right. But only because you asked.'),
  v: L('{b} … warum eigentlich nicht. Ich probier’s.', '{b} … why not, really. I’ll try.'),
  '': L('Na gut, ich probier’s.', 'All right, I’ll give it a try.'),
};
const VM_JA = L('Wenn dort was frei wird? Abgemacht. Ich warte gern.', 'When something opens up there? Deal. I’ll happily wait.');
const VM_SP = L('Wenn ich mit der Schule fertig bin? Abgemacht!', 'When I’m done with school? Deal!');
const PA_JA = L('Ein eigener Laden … {b}? Ja. Ich pass gut darauf auf, {name}.', 'A place of my own … {b}? Yes. I’ll take good care of it, {name}.');
const NEIN = {   // genau ein Grund – der wichtigste
  edu: L('Dafür fehlt mir der Abschluss. Das wäre dem Laden gegenüber nicht fair.', 'I don’t have the diploma for that. It wouldn’t be fair to the place.'),
  laune: L('Heute nicht. Frag mich an einem besseren Tag.', 'Not today. Ask me on a better day.'),
  fest: L('Danke, aber ich bin genau da, wo ich hinwollte.', 'Thanks, but I’m right where I wanted to be.'),
  zufrieden: L('Ich bin gern bei {a}. Lass mich da mal.', 'I like it at {a}. Let me stay there.'),
  weit: L('Das ist mir zu weit weg. Ohne Auto komm ich da kaum hin.', 'That’s too far for me. Without a car I can hardly get there.'),
  passt: L('Das ist nicht so meins. Aber danke, dass du an mich denkst.', 'That’s not really for me. But thanks for thinking of me.'),
  verantwortung: L('Ein eigener Laden? Das ist mir zu viel Verantwortung.', 'A shop of my own? That’s too much responsibility for me.'),
  geld: L('Die Einlage hab ich nicht. Erst muss ich sparen.', 'I don’t have the stake. I need to save first.'),
  d_laerm: L('Das ist nichts für mich, ich kann mit Lärm nicht.', 'That’s not for me, I can’t stand the noise.'),
  d_nachtlaerm: L('Bis spät in die Nacht? Da bin ich längst im Bett.', 'Until late at night? I’m long in bed by then.'),
  d_frueh: L('So früh aufstehen? Da bin ich nicht zu gebrauchen.', 'Getting up that early? I’m no use at that hour.'),
  d_trubel: L('Zu viel Trubel. Da werd ich ganz kribbelig.', 'Too much bustle. It makes me jittery.'),
  d_abgas: L('Den ganzen Tag Abgase? Nein, danke.', 'Fumes all day long? No, thank you.'),
  d_einsam: L('Den ganzen Tag allein hinterm Tresen? Das halt ich nicht aus.', 'Alone behind the counter all day? I couldn’t bear it.'),
  d_stau: L('Den ganzen Tag Autos und Hupen? Das ist nicht meins.', 'Cars and honking all day? Not for me.'),
  d_sitzen: L('Den ganzen Tag stillsitzen? Da werd ich verrückt.', 'Sitting still all day? I’d go mad.'),
  d_spuk: L('Da drin soll’s nicht ganz geheuer sein. Ohne mich.', 'They say that place isn’t quite right. Count me out.'),
};
const MEM = {   // Erinnerungen (Reiter „Erinnerungen“) – i18n-Schlüssel s_m_…
  s_m_joLohn: L('Die erste Lohntüte ging komplett an die Bank. Die zweite gehörte mir.', 'The first pay packet went straight to the bank. The second one was mine.'),
  s_m_joA: L('fühlt sich bei {b} angekommen', 'feels settled in at {b}'), s_m_joK: L('kennt {b} inzwischen in- und auswendig', 'knows {b} inside out by now'),
  s_m_joNein: L('hat ein Angebot abgelehnt ({b})', 'turned down an offer ({b})'),
};
const GEDTX = { de: { gd_a_jo: 'Die Stelle in {b}, {w}.', gd_21: 'Weißt du noch, wie du mir die Stelle in {b} angeboten hast? Das vergess ich dir nicht.', gd_22: 'Ohne dein Angebot damals stünde ich heute nicht bei {b}.' },
  en: { gd_a_jo: 'The job at {b}, {w}.', gd_21: 'Remember when you offered me the job at {b}? I won’t forget that.', gd_22: 'Without your offer back then, I wouldn’t be at {b} today.' } };
/* LW3-4-TEXT Anfang: Lehrstelle anbieten (16–17, Lehre-Weg), Stufe/Anspruch in der Liste */
const T4 = {
  knopfL: L('Lehrstelle anbieten', 'Offer an apprenticeship'), knopfLK: L('Lehrstelle', 'Apprenticeship'), titelL: L('Lehrstelle anbieten', 'Offer an apprenticeship'),
  lH: L('{n} sucht eine Lehrstelle. Zwei Jahre Lehre, dann gibt es den Gesellenbrief.', '{n} is looking for an apprenticeship: two years, then the journeyman papers.'),
  hL: L('Hier ist eine Lehrstelle frei', 'Open apprenticeships'), keineL: L('Im Moment hat kein Betrieb eine Lehrstelle frei.', 'No business has an apprenticeship open right now.'),
  frL: L('{n} eine Lehrstelle bei {b} anbieten?', 'Offer {n} an apprenticeship at {b}?'), zL: L('Lehre als {f} · 2 Jahre, dann Gesellenbrief', 'Apprentice {f} · 2 years, then journeyman papers'),
  lehreAls: L('Lehre als {f}', 'apprentice {f}'), als: L('als {r}', 'as {r}'),
  lJa: L('Eine richtige Lehrstelle? Bei {b}? Und ob! Danke, {name}.', 'A real apprenticeship? At {b}? You bet! Thank you, {name}.'),
  lJa2: L('Gut, ich fang bei {b} an. Ich geb mein Bestes.', 'All right, I’ll start at {b}. I’ll give it my best.'),
  lToast: L('{n} beginnt eine Lehre bei {b}.', '{n} starts an apprenticeship at {b}.'),
  stufe: L('Lieb gemeint – aber dort finge ich weiter unten an als hier.', 'Kind of you – but I’d be starting lower there than I am here.')
};
/* LW3-4-TEXT Ende */
NEIN.stufe = T4.stufe;   /* LW3-4 */
const tx = (o, v) => fill(o ? (en() ? o.en : o.de) : '', v);
const sex = p => (p && (p.sex || (p.look && p.look.sex))) || 'm';

// ------------------------------------------------------------------------------------------------ Grundlagen
const story = p => !p || p.main || p.key || p.pate || p.story;
const lw = p => { const M = LWm(); if (!p) return null; if (M && M.init) return safe(() => M.init(p), p.lw || null); return p.lw || (p.lw = {}); };
const lvl = p => safe(() => LWm().lvlK(p), Math.min(5, Math.floor(Math.max(p.favMax || 0, p.fav || 0) / 20)));
const archJobs = p => safe(() => ((PE().ARCH[p.arch]) || {}).jobs || [], []);
const wunsch = p => { const L0 = p.lw; if (L0 && L0.zf) return L0.wf || ''; if (p.jobT && safe(() => SIM().BDEF[p.jobT], null)) return p.jobT; return archJobs(p).find(t => safe(() => SIM().BDEF[t], null)) || ''; };
const wunschBekannt = p => !!(p.lw && p.lw.wk);
const jobsOf = b => DB(b).jobs || 0;
const istBetrieb = b => !!b && jobsOf(b) > 0 && !DB(b).cap && !b.closed && !b.ohneWeg && b.betrieb !== 'leer';
const stelleFrei = b => istBetrieb(b) && (b.staff || 0) < jobsOf(b);
const leaseOk = b => !!b && !!DB(b).lease && !b.closed && !b.ohneWeg;
const dist = (p, b) => { const h = bOf(p.home); return h ? Math.abs(b.x - h.x) + Math.abs(b.y - h.y) : 0; };
const MC = { d: -1, h: 0, m: new Map() };   // Wegzeit-Speicher je Tag (die Liste zeichnet alle 0,7 s neu)
const minOf = (p, b) => { const h = bOf(p.home); if (!h || !W.WEG || !W.WEG.minutes) return null; if (MC.d !== day()) { MC.d = day(); MC.m.clear(); } const k = h.id + ':' + b.id + ':' + (p.auto ? 1 : 0); if (MC.m.has(k)) return MC.m.get(k);
  let m = safe(() => W.WEG.minutes(h, b, { car: !!p.auto }).min, null); m = m == null || !isFinite(m) ? null : Math.round(m); if (MC.m.size > 4000) MC.m.clear(); MC.m.set(k, m); return m; };
const need = b => { const n = Math.round((SIM() && SIM().preisVon ? SIM().preisVon(b) /* 71-ERTRAG */ : DB(b).cost || 0) * 0.04), w = W.WOHL ? safe(() => W.WOHL.betrag(n), n) : n; return Math.round(w * ((b.pl != null ? b.pl : 1) === 2 ? 1.6 : 1)); };
const edu = p => (W.BILDUNG ? safe(() => W.BILDUNG.eduOf(p), 1) : 1);
const keyReq = b => (W.BILDUNG ? safe(() => W.BILDUNG.keyReq(b), 0) : 0);
const tageIm = p => { const L0 = p.lw; return L0 && L0.jd && L0.jd.id === p.job ? day() - L0.jd.s : 0; };
const fest = p => !!(p.lw && p.lw.vj && p.lw.vj === p.job) || (!!p.job && (bOf(p.job) || {}).t === wunsch(p));

/* LW3-4: Lehrstelle anbieten – wer mit 16 den Lehre-Weg gewählt hat und noch keine Stelle hat (oder erst seit ≤ 12 Tagen dort ist) */
const lbAn = () => !!(W.LB && W.LB.an4 && W.LB.an4());
function lehreSucht(p) { if (!lbAn() || !W.WG || !W.WG.lehreAn || !p || (p.age || 0) < 16 || (p.age || 0) >= 18 || p.wgFort || p.internat || p.stu) return false; const L0 = p.lehre;
  return !!(L0 && (!L0.b || (!L0.sp && day() - (L0.d0 != null ? L0.d0 : L0.d || 0) <= 12))); }
function lehrOk(b) { const d = DB(b); if (!istBetrieb(b) || ['public', 'living', 'deco', 'roads'].includes(d.cat)) return false; if (keyReq(b) >= 2) return false; return !!safe(() => W.WG.fachOf(b), ''); }
const fachN = b => safe(() => W.WG.fachName(W.WG.fachOf(b)), '');
// Ausschluss (Konzept 2.1 / 8): Hauptfiguren, Schlüsselleute, Rentner, Warteschlange, Studierende, Pächter
function wer(p) {
  if (!p || story(p) || p.gone) return 'aus'; if (p.role === 'rentner' || (p.age || 0) >= 63) return 'aus'; if (p.pacht || p.stu) return 'aus';
  if ((S().queue || []).some(q => (q.members || []).includes(p) || (q.members || []).some(m => m && m.id === p.id))) return 'aus';
  if (lehreSucht(p)) return 'lehre';   /* LW3-4: 16–17 auf dem Lehre-Weg ohne Stelle → Lehrstelle anbieten */
  if ((p.age || 0) < 18 || p.role === 'schueler') return (p.age || 0) >= CFG.vorAb ? 'spaeter' : 'schule';
  return p.role === 'erwachsen' ? 'job' : 'aus';
}
// Abneigung ↔ Betrieb: welcher Abneigungs-Schlüssel trifft diesen Betrieb? (Tabellen wie sim.js DISLIKE / DISLIKE_T)
const DIS_I = { ruhe: 'laerm', natur: 'abgas', lesen: 'laerm', tiere: 'abgas', duester: 'kitsch', sport: 'sitzen', tanz: 'langeweile', klatsch: 'einsam', kunst: 'grau', essen: 'hunger', arcade: 'frueh', film: 'langeweile', angeln: 'trubel', kegeln: 'einsam', trinken: 'sperrstunde', shopping: 'leer', autos: 'stau', basteln: 'wegwerfen', musik: 'stille' };
const DIS_T = { fruehaufsteher: 'nachtlaerm', nachtaktiv: 'frueh', morgenmuffel: 'frueh', geizig: 'miete', eigenbroetler: 'trubel', angsthase: 'spuk', reizbar: 'warten', gewohnheitstier: 'wandel', pflichtbewusst: 'chaos', rebell: 'regeln', tierlieb: 'abgas', geniesser: 'hunger' };
function abneigung(p, b) {
  const ks = []; for (const k of p.traits || []) if (DIS_T[k]) ks.push(DIS_T[k]); for (const k of p.interests || []) if (DIS_I[k]) ks.push(DIS_I[k]);   // wie sim.js dislikesOf (ohne Personen-Info je Zeile)
  if (!ks.length) return ''; const d = DB(b), fx = d.fx || {}, sh = d.shift || [8, 17], op = d.open || sh;
  const hit = { laerm: (fx.L || 0) >= 2, nachtlaerm: (op[1] || 0) >= 22, frueh: (sh[0] || 8) <= 6, trubel: (d.exp || 0) >= 14 || d.cat === 'fun', abgas: (fx.A || 0) >= 1 || ['tankstelle', 'werkstatt', 'spedition', 'autohaendler'].includes(b.t),
    einsam: jobsOf(b) <= 1, stau: ['tankstelle', 'autohaendler', 'taxi', 'spedition'].includes(b.t), sitzen: ['rathaus', 'sparkasse', 'bank', 'postoffice', 'library'].includes(b.t), spuk: !!b.spuk };
  return ks.find(k => hit[k]) || '';
}

// ------------------------------------------------------------------------------------------------ Die Antwort: feste Punkte (Konzept 3)
function bewerte(p, b, opt) {
  opt = opt || {}; const L0 = lw(p) || {}, lv = lvl(p), w = wunsch(p), d = DB(b), r = { pts: 0, nein: '', traum: false, int: false, plus: [], minus: [] };
  const add = (k, v) => { r.pts += v; (v > 0 ? r.plus : r.minus).push([k, v]); };
  const an = !opt.spaeter && !opt.pacht && !opt.lehre && lbAn() ? safe(() => W.LB.anspruch(p, b), null) : null; r.an = an;   /* LW3-4: Stufe und Anspruch */
  if (an) { if (!an.ok && !safe(() => S().people.some(o => o !== p && o.job === b.id && W.LB.pflichtOk(o, b)), false)) r.nein = 'edu'; }   // Pflicht-Beruf: Betrieb fiele auf 80 %
  else if (!opt.spaeter && !opt.lehre) { const q = keyReq(b); if (q && edu(p) < q && !safe(() => S().people.some(o => o !== p && o.job === b.id && edu(o) >= q), false)) r.nein = 'edu'; }   // Schlüsselstelle: Betrieb fiele auf 90 %
  if (!r.nein && (p.mood || 0) < -5) r.nein = 'laune';
  if (w && b.t === w) { add('traum', 5); r.traum = true; }
  if ((d.tags || []).some(x => (p.interests || []).includes(x))) { add('int', 3); r.int = true; }
  if (archJobs(p).includes(b.t)) add('arch', 2);
  if (!p.job) add('ohne', 3);
  if (an && an.ok) { if (an.cur >= 0 && an.r < an.cur) add('stufe', -3); else if (an.r >= 2) add('stufeOk', 2); }   /* LW3-4: passende Stufe +2, unter der eigenen −3 */
  if (opt.lehre && p.lehre && p.lehre.w === b.id) add('fam', 3);
  if ((p.geld || 0) < 0 || (p.why || []).some(x => x.k === 'geldnot')) add('minus', 2);
  if (lv) add('lv', lv);
  const fe = dist(p, b); if (fe <= CFG.kurz) add('kurz', 1); else if (fe > CFG.weit && !p.auto) { const m = minOf(p, b); if (m == null || m > 25) add('weit', -2); }
  if (!opt.pacht && fest(p) && p.job !== b.id) add('fest', -6);
  else if (!opt.pacht && p.job && tageIm(p) >= CFG.zufrieden && (p.mood || 0) >= 1) add('zufrieden', -2);
  const ab = abneigung(p, b); if (ab) { add('d_' + ab, -4); r.dis = ab; }
  r.ja = !r.nein && r.pts >= CFG.ja; r.art = !r.ja ? 'nein' : r.traum || r.pts >= CFG.freude ? 'freude' : 'ja';
  r.zuliebe = r.ja && r.pts - lv < CFG.ja;
  if (!r.ja && !r.nein) { const m = r.minus.slice().sort((a, c) => a[1] - c[1])[0]; r.nein = m ? m[0] : 'passt'; }
  void L0; return r;
}
function wort(p, r) {   // Einschätzung nur so genau, wie die Nähe erlaubt
  const lv = lvl(p); if (lv < 2) return ''; if (lv === 2) return tx(r.ja ? T.w_passt : T.w_nicht);
  if (!r.ja) return tx(T.w_nicht); if (r.art === 'freude') return tx(T.w_freut); if (r.zuliebe) return tx(T.w_zuliebe); return tx(T.w_passt);
}
function neinText(p, k, b) { const o = NEIN[k] || NEIN.passt; return tx(o, { a: bOf(p.job) ? bn(bOf(p.job)) : '', b: b ? bn(b) : '' }); }
function tonOf(p) { const t = W.STIMME ? safe(() => W.STIMME.ton(p), '') : ''; return 'sfthgv'.includes(t) && t ? t : ''; }
const herzOk = L0 => L0.jh == null || day() - L0.jh >= CFG.herz;

// ------------------------------------------------------------------------------------------------ Zustand der Anzeige (nur Sitzung)
const ui0 = { frage: null, ant: {}, voll: 0 };   // frage {pid, bid, art} · ant[pid] = {pid, d, art, txt, bid} (letzte Antwort heute, je Person)

// ------------------------------------------------------------------------------------------------ Aktionen
function einstellen(p, b, art, still) {   // Ja: Stelle setzen + Wirkung (auch für Vormerkungen)
  const L0 = lw(p), alt = bOf(p.job), m0 = p.mood || 0, f0 = p.fav || 0, fm0 = p.favMax || 0, minus = (p.geld || 0) < 0, ho = herzOk(L0);
  let ok = false; try { ok = SIM().jobSetzen(p, b); } catch (e) { ok = false; } if (!ok) return false;
  const M = LWm(); if (M && M.stelleGeschafft) safe(() => M.stelleGeschafft(p, b)); else { L0.vj = b.id; L0.jd = { id: b.id, s: day() }; }   // Siegel „Arbeit“/„Wunsch-Arbeit“, L.vj (Schutz)
  L0.vj = b.id; L0.vm = null; L0.jv = null; if (!L0.jd || L0.jd.id !== b.id) L0.jd = { id: b.id, s: day() };
  if (art === 'freude') { p.mood = clamp(m0 + 2, -10, 10); if (!ho) { p.fav = f0; p.favMax = Math.max(fm0, f0); } else L0.jh = day(); }
  else { p.mood = clamp(m0 + 0.5, -10, 10); const c = M && M.deckel ? safe(() => M.deckel(p), 79) : 79; p.fav = ho ? Math.max(f0, Math.min(c, f0 + 1)) : f0; p.favMax = Math.max(fm0, p.fav); if (ho) L0.jh = day(); }
  if (minus) { safe(() => PE().relief(p, 20)); L0.jm = 1; }
  if (DB(b).lease && b.betrieb !== 'leer' && (p.ziel === 'laden' || p.ziel === 'karriere' || wunsch(p) === b.t)) L0.aj = { b: b.id, d: day(), at: 0, lt: 0, k: 0 };   // Weg „erst Angestellter, später Pächter“
  else if (L0.aj && L0.aj.k < 3) delete L0.aj;
  safe(() => W.GED && W.GED.tat(p, 'jo', { t: b.t }));
  if (alt && alt !== b) safe(() => SIM().bubble(p, art === 'freude' ? 'herz' : 'nett', !still));
  safe(() => G().debug.stat('jobAngebotJa'));
  return true;
}
function lehreStellen(p, b, art) {   /* LW3-4: Lehre über werdegang.js (Rolle, Stelle, Fach), Wirkung wie beim Job-Angebot; der Spieler als Glücksfall */
  if (!lehreSucht(p) || !lehrOk(b) || !stelleFrei(b)) return false; const L0 = lw(p), m0 = p.mood || 0, f0 = p.fav || 0, ho = herzOk(L0), alt = p.lehre.b;
  if (alt && alt !== b.id) { p.lehre.b = 0; }
  let ok = false; try { ok = W.WG.lehreAn(p, b); } catch (e) { ok = false; } if (!ok) { if (alt) p.lehre.b = alt; return false; }
  p.lehre.sp = 1; L0.vj = b.id; L0.jd = { id: b.id, s: day() };
  p.mood = clamp(m0 + (art === 'freude' ? 2 : 1), -10, 10); if (ho) { const M = LWm(), c = M && M.deckel ? safe(() => M.deckel(p), 79) : 79; p.fav = Math.max(f0, Math.min(c, f0 + (art === 'freude' ? 2 : 1))); p.favMax = Math.max(p.favMax || 0, p.fav); L0.jh = day(); }
  safe(() => W.GED && W.GED.tat(p, 'jo', { t: b.t })); safe(() => SIM().bubble(p, 'herz', false)); safe(() => G().debug.stat('jobLehre'));
  const s0 = S(), z = s0.lw3n || (s0.lw3n = {}); z.joba_lehre = (z.joba_lehre || 0) + 1; return true; }
function frageStellen(p, b, art) {   // art: job · vm · pacht → Antwort { art, txt }
  const L0 = lw(p), d = day(); if (L0.ja === d) return null; L0.ja = d; L0.an = L0.an || {};
  const sp = wer(p) === 'spaeter', r = bewerte(p, b, { spaeter: sp, pacht: art === 'pacht', lehre: art === 'lehre' }), t = tonOf(p), ab = { pid: p.id, d, bid: b.id };
  safe(() => G().debug.stat('jobAngebot'));
  if (art === 'pacht') {
    const will = p.ziel === 'laden' || (p.ziel === 'karriere' && wunsch(p) === b.t) || (p.job === b.id && tageIm(p) >= CFG.pachtTage) || !!(L0.aj && L0.aj.b === b.id && L0.aj.k >= 2);
    let k = r.nein === 'laune' ? 'laune' : !will ? 'verantwortung' : (p.geld || 0) < need(b) ? 'geld' : '';
    if (!k && !uebergabe(p, b)) k = 'geld';
    if (k) { L0.an[b.id] = k; return Object.assign(ab, { art: 'nein', txt: neinText(p, k, b) }); }
    delete L0.an[b.id]; return Object.assign(ab, { art: 'freude', txt: pName(tx(PA_JA, { b: bn(b) })) });
  }
  if (!r.ja) { L0.an[b.id] = r.nein; for (const k in L0.an) if (!bOf(+k)) delete L0.an[k]; if (Object.keys(L0.an).length > 8) delete L0.an[Object.keys(L0.an)[0]];
    if (r.nein === 'fest' && wunsch(p)) L0.wk = 1;   // ein Nein ist eine kleine Erkenntnis: der Wunsch wird bekannt
    if (r.dis) { L0.dk = L0.dk || []; if (!L0.dk.includes(r.dis)) L0.dk.push(r.dis); }
    return Object.assign(ab, { art: 'nein', txt: neinText(p, r.nein, b) }); }
  delete L0.an[b.id];
  if (art === 'lehre') { if (!lehreStellen(p, b, r.art)) { L0.ja = -1; return null; } return Object.assign(ab, { art: r.art, txt: r.art === 'freude' ? pName(tx(T4.lJa, { b: bn(b) })) : tx(T4.lJa2, { b: bn(b) }) }); }   /* LW3-4 */
  if (art === 'vm') { L0.jv = { b: b.id, t: b.t, d, sp: sp ? 1 : 0, k: r.art }; safe(() => SIM().bubble(p, 'nett', false)); return Object.assign(ab, { art: 'ja', txt: tx(sp ? VM_SP : VM_JA) }); }
  if (!einstellen(p, b, r.art)) { L0.ja = -1; return null; }
  return Object.assign(ab, { art: r.art, txt: r.art === 'freude' ? pName(tx(FREUDE[t], { b: bn(b) })) : tx(JA[t], { b: bn(b) }) });
}
function uebergabe(p, b, vonBrief) {   // Pacht an genau diese Person (bauaPacht), auch aus einem Stadtbetrieb
  if (!leaseOk(b) || p.pacht || (b.betrieb !== 'leer' && b.betrieb !== 'stadt')) return false;
  const st = b.betrieb === 'stadt'; if (st) b.betrieb = 'leer';
  let ok = false; try { ok = SIM().bauaPacht(b, p); } catch (e) { ok = false; }
  if (!ok) { if (st) b.betrieb = 'stadt'; return false; }
  const L0 = lw(p); if (st) delete b.schild; if (wunsch(p) === b.t && b.pq != null) b.pq = Math.min(1.3, b.pq + 0.05);   // Wunschberuf-Pächter: spürbar, nicht stark
  L0.vj = b.id; L0.jv = null; if (L0.aj && L0.aj.b === b.id) { L0.aj.k = 3; L0.aj.pa = day(); } else L0.aj = { b: b.id, d: day(), at: 0, lt: 0, k: 3, pa: day(), direkt: 1 };
  if (L0.aj.at >= CFG.lehre && !b.jaR) { b.jaR = 1; safe(() => G().debug.fame(1, 'jobAngebot')); }   // langjährige Angestellte: +1 Ruf, einmal je Betrieb
  const f = sex(p) === 'f', d = DB(b), x = (b.x + (d.w || 1) / 2) * 16, y = (b.y + (d.h || 1) / 2) * 16, nm = safe(() => PE().name(p), p.first);
  safe(() => W.ALBUM && (W.ALBUM.wunsch || W.ALBUM.snap)('joba_' + p.id + '_' + b.id, x, y, tx(f ? T.albumF : T.album, { n: p.first, b: bn(b) })));
  safe(() => W.NEWS && W.NEWS.add({ k: 'joba32', cat: 'antrag', ic: 'brief', col: 'gruen', t: (o => ({ de: fill(o.de, { b: bn(b), n: nm }), en: fill(o.en, { b: bn(b), n: nm }) }))(f ? T.newsF : T.newsM) }));   /* LW3-9: zweisprachig */
  safe(() => G().debug.stat(vonBrief ? 'jobPachtBrief' : 'jobPacht'));
  return true;
}

// ------------------------------------------------------------------------------------------------ Vormerkungen (Haken: LW.vorrang läuft in sim.js hire() vor der Automatik)
function vorrang() {
  const s = S(); if (!s || !s.people) return;
  for (const p of s.people) { const L0 = p.lw; if (!L0 || !L0.jv) continue; const V = L0.jv;
    if (story(p) || p.pacht || p.role === 'rentner') { L0.jv = null; continue; }
    if (p.role !== 'erwachsen' || (p.age || 0) < 18 || p.stu) continue;   // wartet (Schule, Studium)
    let b = bOf(V.b); if (!b || b.t !== V.t || b.closed) { const h = bOf(p.home); b = s.b.filter(x => x.t === V.t && stelleFrei(x)).sort((a, c) => (h ? Math.abs(a.x - h.x) + Math.abs(a.y - h.y) - Math.abs(c.x - h.x) - Math.abs(c.y - h.y) : 0))[0] || null; }
    if (!b || p.job === b.id || !stelleFrei(b)) { if (b && p.job === b.id) L0.jv = null; continue; }
    if (!einstellen(p, b, V.k === 'freude' ? 'freude' : 'ja', true)) continue;
    safe(() => { if (W.ui && W.ui.toast && !s.fresh) W.ui.toast(tx(T.toastVm, { n: p.first, b: bn(b) })); });
  }
}

// ------------------------------------------------------------------------------------------------ Tageswechsel: Lohn tilgt, Lehrweg zählt, Brief ins Postfach
function brief(p, b) {
  const g = need(b), f = sex(p) === 'f', o = { n: p.first, b: bn(b), t: p.lw.aj.at, g: fmt(g) };
  const lines = [tx(b.t === 'spielhalle' ? T.brief1h : T.brief1, o), tx(f ? T.brief2f : T.brief2, o)]; if (b.betrieb === 'stadt') lines.push(tx(T.briefStadt)); lines.push(pName(tx(T.brief3)));
  const it = safe(() => G().post.add({ kind: 'antrag', joba: 'pacht', pid: p.id, bid: b.id, who: safe(() => PE().name(p), p.first), title: tx(T.briefT, o), lines }), null);
  if (!it) return false; p.lw.aj.bd = day(); safe(() => SIM().bubble(p, 'idee', true)); safe(() => W.SND && W.SND.play('brief')); return true;
}
function wartet(p, b) {   // leaseDay-Haken: wer im Lehrweg steckt, pachtet keinen fremden Laden, solange der eigene Betrieb frei werden kann
  const A = p && p.lw && p.lw.aj; if (!A || A.k >= 3 || A.b === b.id || p.job !== A.b) return false; const e = bOf(A.b); if (!e || !leaseOk(e) || (e.betrieb !== 'leer' && e.betrieb !== 'stadt')) return false;
  return !(A.nein != null && day() - A.nein < CFG.ajNein);
}
const offenBrief = () => (S().post || []).some(x => x.joba && !x.done);
function tag() {
  const s = S(); if (!s || !s.people) return; const d = day(); let briefDa = (s.post || []).filter(x => x.joba && !x.done).length >= 2;   /* 32-JOB2: nicht mehr 1 offener Brief für die ganze Stadt, sondern höchstens 2 – je Tag 1 neuer */
  for (const p of s.people) { const L0 = p.lw; if (!L0) continue;
    if (L0.jm && (p.geld || 0) >= 0) { delete L0.jm; safe(() => PE().mem(p, 'joLohn')); }
    const A = L0.aj; if (!A) continue;
    if (p.pacht) { if (p.pacht === A.b && A.k < 3) { A.k = 3; A.pa = d; } continue; }
    if (A.k >= 3) continue;
    const b = bOf(A.b); if (!b || p.job !== A.b || story(p)) { if (!b || L0.vj !== A.b) delete L0.aj; continue; }
    if (safe(() => SIM().workDay(p), true)) A.at++;
    if (A.k >= 1) { let pf = 0.86; try { pf = SIM().perf(p); } catch (e) { pf = 0.86; } const lauf = !b.closed && !b.ohneWeg && (b.leistung == null || b.leistung >= 0.45);
      if (pf >= CFG.ajPerf && (p.stress || 0) <= 60 && lauf) { A.lt++; A.w = ''; } else A.w = (p.stress || 0) > 60 ? 'sagStress' : !lauf ? 'sagGeschlossen' : (p.mood || 0) < 0 ? 'sagLaune' : 'sagZu'; }
    if (A.k === 0 && A.at >= CFG.aj1) { A.k = 1; safe(() => PE().mem(p, 'joA', { t: b.t })); siegelLW(p, b); }
    else if (A.k === 1 && A.lt >= CFG.aj2) { A.k = 2; safe(() => PE().mem(p, 'joK', { t: b.t })); siegelLW(p, b); }
    if (A.k !== 2) continue;
    if (b.betrieb === 'pacht' && b.paechter !== p.id) { A.such = 1; p.wantLease = b.t; continue; }   // Kapitel 3 heißt dann „Eigener Laden gesucht“ (leaseDay +8)
    A.such = 0;
    if (briefDa || A.at < CFG.ajMin || (A.nein != null && d - A.nein < CFG.ajNein) || (A.bd != null && (s.post || []).some(x => x.joba && x.pid === p.id && !x.done))) continue;
    if ((b.betrieb === 'leer' || b.betrieb === 'stadt') && (p.geld || 0) >= need(b) && brief(p, b)) briefDa = true;
  }
}
function siegelLW(p, b) {   // 32-JOB2: ein Lehrweg-Schritt siegelt das nächste passende Arbeits-Kapitel im Lebensbuch (zählt fürs Lebensziel und den Herzen-Deckel)
  const M = LWm(); if (!M || !M._siegel || !M.KAP || !M.curSet) return; const set = safe(() => M.curSet(p), ''), c = M.KAP[set] || [], L0 = p.lw; if (!L0 || !L0.kap) return;
  for (let i = 0; i < 3; i++) if (!L0.kap[i] && ['fach', 'job', 'wunsch', 'dabei', 'rund'].includes(c[i])) { safe(() => M._siegel(p, i, b)); return; }
}
// Brief lesen (Hülle um STORY.readPost wie ziel-leiter.js): Ja / Später / Nein – Nein kostet nichts
function lies(id) {
  const s = S(), it = s && (s.post || []).find(x => x.id === id); if (!it || !it.joba) return false; safe(() => G().post.read(id));
  const p = pById(it.pid), b = bOf(it.bid), look = p ? safe(() => PE().lookNow(p), null) : null, ch = [];
  if (!it.done && p && b) {
    ch.push({ id: 'ja', label: tx(T.bJa), run: () => { const L0 = lw(p); if (p.pacht || !leaseOk(b) || (b.betrieb !== 'leer' && b.betrieb !== 'stadt')) { it.done = 1; safe(() => W.ui.toast(tx(T.bWeg, { b: bn(b) }))); return; }
      if ((p.geld || 0) < need(b)) { safe(() => W.ui.toast(tx(T.bFehlt, { n: p.first, g: fmt(need(b) - (p.geld || 0)) }))); return; }
      if (uebergabe(p, b, true)) { it.done = 1; it.read = 1; void L0; } } });
    ch.push({ id: 'later', label: tx(T.bSp), run() { } });
    ch.push({ id: 'nein', label: tx(T.bNein), run: () => { it.done = 1; it.read = 1; const L0 = lw(p); if (L0.aj) L0.aj.nein = day(); } });
  } else ch.push({ id: 'ok', label: 'OK', run() { } });
  safe(() => W.STORY.say({ who: it.who, portraitLook: look, lines: it.lines, mood: 'idee', letter: true, choices: ch }));
  return true;
}
function wrapRead() { const St = W.STORY; if (!St || !St.readPost || St._joba) return !!(St && St._joba); const o = St.readPost; St._joba = 1; St.readPost = function (id) { if (lies(id)) return; return o.apply(this, arguments); }; return true; }
function wrapVorrang() { const M = LWm(); if (!M || !M.vorrang || M.vorrang._joba) return !!(M && M.vorrang && M.vorrang._joba); const o = M.vorrang, w = function () { const r = o.apply(this, arguments); try { vorrang(); } catch (e) { console.warn('JOBA vorrang', e); } return r; }; w._joba = 1; M.vorrang = w; return true; }

// ------------------------------------------------------------------------------------------------ Bilder (gezeichnet, keine System-Emojis)
const IMG = {};
function pix(id, rows, pal) { if (IMG[id]) return IMG[id]; try { const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (!pal[ch]) return; g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); })); IMG[id] = c.toDataURL(); } catch (e) { IMG[id] = ''; } return IMG[id]; }
const imgKoffer = () => pix('koffer', ['...kkkk...', '...k..k...', 'kkkkkkkkkk', 'kbbbbbbbbk', 'kbhhhhhhbk', 'kbbbyybbbk', 'kkkkyykkkk', 'kbbbbbbbbk', 'kbbbbbbbbk', 'kkkkkkkkkk'], { k: '#3a2008', b: '#a8642a', h: '#d08a44', y: '#ffd23a' });
const imgSchloss = () => pix('schloss', ['..kkkk..', '.k....k.', '.k....k.', 'kkkkkkkk', 'kyyyyyyk', 'kyyk.yyk', 'kyyk.yyk', 'kyyyyyyk', 'kkkkkkkk'], { k: '#5a3a10', y: '#e8b84a', '.': '' });
const imgSchl = () => pix('schluessel', ['.kkk......', 'kyyyk.....', 'ky.ykkkkkk', 'kyyyyyyyyk', '.kkk.k.k.k', '.....k.k..'], { k: '#5a3a10', y: '#ffd23a' });
const imgHaken = () => pix('haken', ['......g', '.....gG', 'g...gG.', 'Gg.gG..', '.GgG...', '..G....'], { g: '#6fd08a', G: '#2f6a2c' });
const imgKreuz = () => pix('kreuz', ['r....r', 'Rr..rR', '.RrrR.', '.rRRr.', 'rR..Rr', 'R....R'], { r: '#ff8a7a', R: '#9a3018' });
const sternImg = () => safe(() => LWm().sternImg(), '');
const sealImg = (st, ic) => safe(() => LWm().sealImg(st, ic), '');

// ------------------------------------------------------------------------------------------------ Akte: Knopf, Liste, Zeile
let cssOk = false;
function css() { if (cssOk || !W.document) return; cssOk = true; const st = document.createElement('style'); st.id = 'joba-css';
  st.textContent = '.ja-i{width:calc(18px * var(--fzg,1));height:calc(18px * var(--fzg,1));image-rendering:pixelated;vertical-align:-3px}#kfrow button[data-a="joba"] img{margin-right:3px}#kfrow button[data-a="joba"].lk{opacity:.75}'
    + '.ja-h{margin:6px 0 2px;font-size:calc(15px * var(--fzg,1));letter-spacing:.03em;color:var(--brass-hi)}.ja-h small{opacity:.8}'
    + '.ja-l{display:flex;flex-direction:column;gap:4px}.ja-r{display:flex;align-items:center;gap:8px;width:100%;min-height:calc(48px * var(--fzg,1));padding:3px 8px;text-align:left;border-radius:6px}.ja-r.traum{border-color:#d89a18!important;box-shadow:inset 0 0 0 2px #ffd23a;background:#fff3c4}'
    + '.ja-r>img{flex:none;width:calc(40px * var(--fzg,1));height:calc(40px * var(--fzg,1));object-fit:contain;image-rendering:pixelated}.ja-r .ja-t{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;line-height:1.1}'
    + '.ja-r .ja-t b{font-weight:400;font-size:calc(16px * var(--fzg,1));overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ja-r .ja-t small{font-size:calc(13px * var(--fzg,1));opacity:.85;overflow-wrap:anywhere}.ja-r .ja-t i{font-style:normal;font-size:calc(13px * var(--fzg,1));color:#2f6a2c}.ja-r .ja-t i.no{color:#9a3018}.ja-r .ja-t em{font-style:italic;font-size:calc(13px * var(--fzg,1));opacity:.75}'
    + '.ja-r .ja-s{flex:none;width:calc(18px * var(--fzg,1));height:calc(18px * var(--fzg,1));image-rendering:pixelated}.ja-r[disabled]{opacity:.6}.ja-vm{flex:none;min-height:36px;padding:2px 8px;font-size:calc(14px * var(--fzg,1))}'
    + '.ja-row{display:flex;align-items:center;gap:6px}.ja-row .ja-r{flex:1 1 auto;min-width:0}'
    + '.ja-q{margin:4px 0 6px;padding:6px 8px;border:2px solid #c9a46a;border-radius:8px;background:#fbefd0}.ja-q p{margin:0 0 5px;font-size:calc(16px * var(--fzg,1));line-height:1.2}.ja-q .row{display:flex;flex-wrap:wrap;gap:6px}.ja-q .row button{flex:1 1 40%;min-height:40px}'
    + '.ja-ans{margin:4px 0 6px;padding:6px 10px;border-left:4px solid #c9a46a;background:#fff6dc;font-size:calc(16px * var(--fzg,1));line-height:1.25}.ja-ans.nein{border-color:#c0604a}.ja-ans.freude{border-color:#4a9a4a}.ja-ans b{font-weight:400;color:var(--brass-hi)}'
    + '.ja-note{margin:3px 0;font-size:calc(14px * var(--fzg,1));opacity:.85;line-height:1.2}.ja-note button{margin-left:6px;min-height:34px;padding:1px 8px}'
    + '.ja-cond{list-style:none;margin:2px 0 4px;padding:0;font-size:calc(14px * var(--fzg,1));line-height:1.25}.ja-cond li{display:flex;gap:6px;align-items:center}.ja-cond img{width:12px;height:12px;image-rendering:pixelated;flex:none}'
    + '.ja-aj{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:4px 0}.ja-aj div{display:flex;flex-direction:column;align-items:center;text-align:center;line-height:1.05;min-width:0}.ja-aj img{width:40px;height:40px;image-rendering:pixelated}.ja-aj b{font-weight:400;font-size:calc(14px * var(--fzg,1));color:var(--brass-hi);overflow-wrap:anywhere}.ja-aj small{font-size:calc(12px * var(--fzg,1));opacity:.85;overflow-wrap:anywhere}.ja-aj .grau b{opacity:.6;color:var(--ink)}'
    + '.ja-z{margin:6px 0 2px}.ja-z .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:3px}.ja-z .row button{flex:1 1 40%;min-height:38px}'
    + '@media (max-width:420px){.ja-r{gap:6px;padding:3px 6px}.ja-r>img{width:32px;height:32px}}';
  document.head.appendChild(st); }
function knopf(row, id, ftab, setTab) {   // aus ui.js: fester Knopf in #kfrow
  if (!row) return; const p = pById(id); if (!p) return; const w = wer(p); if (w === 'aus') return; css();
  const b = document.createElement('button'); b.dataset.a = 'joba'; b.type = 'button';
  if (w === 'schule') { b.className = 'ghost lk'; b.disabled = true; b.innerHTML = '<img class="ja-i" alt="" src="' + imgKoffer() + '">' + esc(tx(T.schule)); row.appendChild(b); return; }
  const lk = lvl(p) < CFG.lvJob; b.className = 'ghost' + (ftab === 'job' ? ' on' : '') + (lk ? ' lk' : '');
  b.innerHTML = '<img class="ja-i" alt="" src="' + (lk ? imgSchloss() : imgKoffer()) + '">' + esc(tx(w === 'lehre' ? (W.innerWidth < 640 ? T4.knopfLK : T4.knopfL) : w === 'spaeter' ? (W.innerWidth < 640 ? T.knopfSpK : T.knopfSp) : T.knopf)) + (lk ? ' <small>' + esc(tx(T.kennen)) + '</small>' : '');
  if (lk) b.disabled = true; else b.onclick = () => { ui0.frage = null; setTab(ftab === 'job' ? '' : 'job'); };
  row.appendChild(b);
}
const titel = id => { const p = pById(id), w = p && wer(p); return w === 'lehre' ? tx(T4.titelL) : w === 'spaeter' ? tx(T.titelSp) : tx(T.titel); };
function zeile(p, b, r, opt) {   // eine Zeile je Betrieb
  const d = DB(b), m = minOf(p, b), fe = dist(p, b), weg = m != null ? tx(T.min, { n: m }) : tx(T.felder, { n: fe }), vi = safe(() => W.VIERTEL.of(b.id).name, '') || '';
  const frei = jobsOf(b) - (b.staff || 0), L0 = p.lw || {}, gr = L0.an && L0.an[b.id], heute = L0.ja === day();
  const grund = gr && r && !r.ja && (r.nein === gr || (gr === 'passt' && !r.ja)) ? neinText(p, gr, b) : '';
  if (gr && !grund) delete L0.an[b.id];   // Grund gilt nicht mehr
  const ws = r ? wort(p, r) : '', th = safe(() => W.ui._bm.thumb(b.t), ''), st = opt.stern ? '<img class="ja-s" alt="" src="' + sternImg() + '">' : '';
  const an = r && r.an, anT = opt.lehre ? tx(T4.lehreAls, { f: fachN(b) }) : an ? (an.ok ? tx(T4.als, { r: en() ? an.t.charAt(0).toLowerCase() + an.t.slice(1) : an.t }) : an.t) : '';   /* LW3-4: „als Geselle“ · „braucht Matura“ */
  const sub = [vi, weg, opt.vollZ ? tx(T.voll) : opt.pacht ? (b.betrieb === 'stadt' ? tx(T.paStadt) : tx(T.paLeer)) : tx(T.frei, { n: frei }), anT].filter(Boolean).join(' · ');
  const pa = opt.pacht ? '<i class="' + ((p.geld || 0) < need(b) ? 'no' : '') + '">' + esc(tx(T.paEin, { g: fmt(need(b)) })) + ((p.geld || 0) < need(b) ? ' · ' + esc(tx(T.paFehlt, { g: fmt(need(b) - Math.max(0, p.geld || 0)) })) : '') + '</i>' : '';
  const dis = heute || opt.dis ? ' disabled' : '', act = opt.act || 'job';
  const btn = '<button class="ghost ja-r' + (opt.stern ? ' traum' : '') + '" data-jaw="' + act + ':' + b.id + '"' + dis + '>' + (th ? '<img alt="" src="' + th + '">' : '') + '<span class="ja-t"><b>' + esc(bn(b)) + '</b><small>' + esc(sub) + '</small>' + pa + (ws ? '<i class="' + (r && !r.ja ? 'no' : '') + '">' + esc(ws) + '</i>' : '') + (grund ? '<em>' + esc(grund) + '</em>' : '') + '</span>' + st + '</button>';
  let h = opt.vm ? '<div class="ja-row">' + btn.replace('data-jaw="' + act, 'data-jaw="vm') + '</div>' : btn;
  const F = ui0.frage; if (F && F.pid === p.id && F.bid === b.id && F.art === (opt.vm ? 'vm' : act)) h += frageHtml(p, b, F.art);
  return h;
}
function frageHtml(p, b, art) {
  const alt = bOf(p.job), f = sex(p) === 'f', o = { n: p.first, b: bn(b), a: alt ? bn(alt) : '' };
  let q = art === 'lehre' ? tx(T4.frL, o) : art === 'vm' ? tx(T.frVm, o) : art === 'pacht' ? tx(f ? T.frPaF : T.frPa, o) : tx(T.frJob, o), z = '';
  if (art === 'lehre') z = tx(T4.zL, { f: fachN(b) });   /* LW3-4 */
  if (art === 'job' && alt && alt !== b) z = tx(T.folge, o); if (art === 'vm') z = tx(T.vmH, o); if (art === 'pacht' && b.betrieb === 'stadt') z = tx(T.paVN, o);
  return '<div class="ja-q"><p><b>' + esc(q) + '</b>' + (z ? '<br><small>' + esc(z) + '</small>' : '') + '</p><div class="row"><button class="pri" data-jaq="ja">' + esc(tx(T.ja)) + '</button><button class="ghost" data-jaq="ab">' + esc(tx(T.ab)) + '</button></div></div>';
}
function ajHtml(p) {   // kleiner Lebensweg „Erst angestellt, später Pächter“
  const A = p.lw && p.lw.aj; if (!A || A.direkt) return ''; const b = bOf(A.b); if (!b) return ''; const lv = lvl(p);
  const st = i => (A.k > i ? 'siegel' : A.k === i && lv >= 2 ? 'bild' : 'grau'), ic = ['koffer', 'hammer', 'schluessel'];
  const t2 = A.such && A.k < 3 ? tx(T.aj2b) : tx(T.aj2), sub = [tx(T.ajTage, { n: Math.min(A.at, CFG.aj1), m: CFG.aj1 }), A.k >= 1 ? tx(T.ajGut, { n: Math.min(A.lt, CFG.aj2), m: CFG.aj2 }) : '',
    A.k >= 3 ? '' : (S().post || []).some(x => x.joba && x.pid === p.id && !x.done) ? tx(T.ajBrief) : A.nein != null && day() - A.nein < CFG.ajNein ? tx(T.ajNein) : A.k >= 2 && !A.such ? tx(T.ajSpart, { a: fmt(Math.max(0, p.geld || 0)), b: fmt(need(b)) }) : ''];
  let h = '<h3 class="ja-h">' + esc(tx(T.ajH)) + ' <small>· ' + esc(bn(b)) + '</small></h3><div class="ja-aj">' + [tx(T.aj0), tx(T.aj1), t2].map((n, i) => '<div class="' + st(i) + '"><img alt="" src="' + sealImg(st(i), ic[i]) + '"><b>' + esc(st(i) === 'grau' && lv < 2 ? '…' : n) + '</b><small>' + esc(sub[i] || '') + '</small></div>').join('') + '</div>';
  if (A.w && A.k >= 1 && A.k < 3 && lv >= 2 && T[A.w]) h += '<p class="ja-note"><b>' + esc(tx(T.ajSagt, { n: p.first })) + ':</b> ' + esc(tx(T[A.w])) + '</p>';
  return h;
}
function liste(p) {   // Betriebe sortiert: Traumjob → Interessen → Entfernung; volle getrennt
  const s = S(), w = wunsch(p), wk = wunschBekannt(p), sp = wer(p) === 'spaeter', frei = [], voll = [];
  for (const b of s.b) { if (!istBetrieb(b) || b.id === p.job || b.paechter === p.id) continue; if (b.t === 'hof' && b.id !== p.home && jobsOf(b) <= 1) continue; (stelleFrei(b) ? frei : voll).push(b); }
  const key = b => (wk && b.t === w ? 0 : 2) + (((DB(b).tags || []).some(x => (p.interests || []).includes(x))) ? 0 : 1);
  const srt = a => a.sort((x, y) => key(x) - key(y) || dist(p, x) - dist(p, y) || x.id - y.id);
  return { frei: srt(frei), voll: srt(voll), sp, w, wk };
}
function html(id) {
  const p = pById(id); if (!p) return ''; css(); const w0 = wer(p); if (w0 === 'aus' || w0 === 'schule' || lvl(p) < CFG.lvJob) return '<p class="mut sm">' + esc(tx(w0 === 'schule' ? T.schule : T.kennen)) + '</p>';
  const L0 = lw(p), d = day(), A = ui0.ant[p.id]; let h = '';
  if (A && A.pid === p.id && A.d === d) h += '<p class="ja-ans ' + A.art + '"><b>' + esc(p.first) + ':</b> ' + esc(en() ? '“' + A.txt + '”' : '„' + A.txt + '“') + '</p>';
  else if (L0.ja === d) h += '<p class="ja-note">' + esc(tx(T.heute, { n: p.first })) + '</p>';
  h += ajHtml(p);
  const Li = liste(p);
  if (!Li.wk && Li.w) h += '<p class="ja-note">' + esc(tx(T.hinweis)) + '<button class="ghost" data-jago="ask">' + esc(tx(T.frag)) + '</button></p>';
  if (L0.jv) { const vb = bOf(L0.jv.b); h += '<div class="ja-q"><p><b>' + esc(tx(L0.jv.sp ? T.vmSp : T.vmIst, { b: vb ? bn(vb) : '' })) + '</b><br><small>' + esc(tx(T.vmH, { n: p.first })) + '</small></p><div class="row"><button class="ghost" data-jaq="vmx">' + esc(tx(T.vmX)) + '</button></div></div>'; }
  if (w0 === 'lehre') {   /* LW3-4: Lehrstelle anbieten – nur Betriebe mit freier Stelle, die ausbilden */
    const lb = Li.frei.filter(lehrOk); h += '<p class="ja-note">' + esc(tx(T4.lH, { n: p.first })) + '</p><h3 class="ja-h">' + esc(tx(T4.hL)) + '</h3><div class="ja-l">';
    for (const b of lb) h += zeile(p, b, bewerte(p, b, { lehre: 1 }), { stern: Li.wk && b.t === Li.w, act: 'lehre', lehre: 1 });
    return h + (lb.length ? '' : '<p class="ja-note">' + esc(tx(T4.keineL)) + '</p>') + '</div>';
  }
  if (Li.sp) {   // unter 18: alle Betriebe (frei oder voll) zum Vormerken
    h += '<p class="ja-note">' + esc(tx(T.spH, { n: p.first })) + '</p><h3 class="ja-h">' + esc(tx(T.hAlle)) + '</h3><div class="ja-l">';
    for (const b of Li.frei.concat(Li.voll).sort((x, y) => ((Li.wk && x.t === Li.w) ? 0 : 1) - ((Li.wk && y.t === Li.w) ? 0 : 1))) h += zeile(p, b, bewerte(p, b, { spaeter: 1 }), { stern: Li.wk && b.t === Li.w, act: 'vm', dis: !!L0.jv });
    return h + '</div>';
  }
  const sec = (k, arr, o) => { if (!arr.length) return ''; let x = '<h3 class="ja-h">' + esc(tx(T[k], o)) + '</h3><div class="ja-l">'; for (const b of arr) x += zeile(p, b, bewerte(p, b), { stern: Li.wk && b.t === Li.w }); return x + '</div>'; };
  const tr = Li.frei.filter(b => Li.wk && b.t === Li.w), it = Li.frei.filter(b => !tr.includes(b) && (DB(b).tags || []).some(x => (p.interests || []).includes(x))), rest = Li.frei.filter(b => !tr.includes(b) && !it.includes(b));
  h += sec('hTraum', tr) + sec('hInt', it) + sec('hRest', rest); if (!Li.frei.length) h += '<p class="ja-note">' + esc(tx(T.keine)) + '</p>';
  if (Li.voll.length) { h += '<h3 class="ja-h"><button class="ghost" data-jaq="voll" style="min-height:34px;padding:1px 10px">' + (ui0.voll === p.id ? '▾ ' : '▸ ') + esc(tx(T.hVoll, { n: Li.voll.length })) + '</button></h3>';
    if (ui0.voll === p.id) { h += '<div class="ja-l">'; for (const b of Li.voll) h += zeile(p, b, bewerte(p, b), { stern: Li.wk && b.t === Li.w, vollZ: 1, vm: 1, dis: !!L0.jv }); h += '</div>'; } }
  // Als Pächter (Konzept 4)
  h += '<h3 class="ja-h">' + esc(tx(T.hPa)) + (lvl(p) < CFG.lvPacht ? ' <small>· ' + esc(tx(T.paLock)) + '</small>' : '') + '</h3>';
  if (lvl(p) < CFG.lvPacht) return h + '<p class="ja-note"><img class="ja-i" alt="" src="' + imgSchloss() + '"> ' + esc(tx(T.paLockT)) + '</p>';
  const pb = S().b.filter(b => leaseOk(b) && (b.betrieb === 'leer' || b.betrieb === 'stadt') && !b.eigen).sort((x, y) => (x.betrieb === 'leer' ? 0 : 1) - (y.betrieb === 'leer' ? 0 : 1) || ((Li.wk && x.t === Li.w) ? 0 : 1) - ((Li.wk && y.t === Li.w) ? 0 : 1) || dist(p, x) - dist(p, y));
  const ck = (ok, t) => '<li><img alt="" src="' + (ok ? imgHaken() : imgKreuz()) + '">' + esc(t) + '</li>';
  h += '<ul class="ja-cond">' + ck((p.age || 0) >= 18, tx(T.paB18)) + ck(true, tx(T.paBFr)) + ck(pb.some(b => (p.geld || 0) >= need(b)), tx(T.paBEin)) + '<li><img alt="" src="' + imgSchl() + '" style="width:14px;height:9px">' + esc(tx(T.paBWill)) + '</li></ul>';
  if (!pb.length) return h + '<p class="ja-note">' + esc(tx(T.paKeine)) + '</p>';
  h += '<div class="ja-l">'; for (const b of pb.slice(0, 12)) h += zeile(p, b, null, { pacht: 1, act: 'pacht', stern: Li.wk && b.t === Li.w, dis: (p.geld || 0) < need(b) }); return h + '</div>';
}
function zeileArbeit(id) {   // Reiter „Arbeit & Geld“: Minus-Zeile mit zwei Wegen + Verweis auf die Liste (ersetzt „Stelle vermitteln“)
  const p = pById(id); if (!p) return ''; const w = wer(p); if (w === 'aus' || w === 'schule' || lvl(p) < CFG.lvJob) return ''; css();
  let h = '';
  if ((p.geld || 0) < 0 && w === 'job') h += '<div class="ja-z"><h3>' + esc(tx(T.minus, { g: '−' + fmt(-p.geld) })) + '</h3><p class="ja-note">' + esc(tx(T.minusH)) + '</p><div class="row">' + (W.FOERDER ? '<button class="ghost" data-jago="wish">' + esc(tx(T.umschlag)) + '</button>' : '') + '<button class="pri" data-jago="job"><img class="ja-i" alt="" src="' + imgKoffer() + '"> ' + esc(tx(T.knopf)) + '</button></div></div>';
  else h += '<div class="ja-z"><h3>' + esc(tx(T.zeileH)) + '</h3><p class="ja-note">' + esc(tx(T.zeileT)) + '</p><div class="row"><button class="pri" data-jago="job"><img class="ja-i" alt="" src="' + imgKoffer() + '"> ' + esc(tx(w === 'lehre' ? T4.knopfL : w === 'spaeter' ? T.knopfSp : T.knopf)) + '</button></div></div>';
  return h + ajHtml(p);
}
function bind(box, id, go) {   // Klicks im Akten-Fenster; go(ftab|null) zeichnet neu
  if (!box) return; const p = pById(id); if (!p) return; const klick = () => safe(() => W.SND && W.SND.play('klick'));
  box.querySelectorAll('[data-jago]').forEach(b => b.onclick = ev => { ev.stopPropagation(); klick(); ui0.frage = null; go(b.dataset.jago); });
  box.querySelectorAll('[data-jaw]').forEach(b => b.onclick = ev => { ev.stopPropagation(); if (b.disabled) return; klick(); const [art, bid] = b.dataset.jaw.split(':'); const F = ui0.frage;
    ui0.frage = F && F.pid === p.id && F.bid === +bid && F.art === art ? null : { pid: p.id, bid: +bid, art }; go(null); });
  box.querySelectorAll('[data-jaq]').forEach(b => b.onclick = ev => { ev.stopPropagation(); klick(); const k = b.dataset.jaq, F = ui0.frage;
    if (k === 'voll') { ui0.voll = ui0.voll === p.id ? 0 : p.id; return go(null); }
    if (k === 'vmx') { const L0 = lw(p); L0.jv = null; return go(null); }
    if (k === 'ab' || !F) { ui0.frage = null; return go(null); }
    const bb = bOf(F.bid); ui0.frage = null; if (!bb) return go(null);
    const a = frageStellen(p, bb, F.art); if (a) { ui0.ant[p.id] = a; safe(() => W.SND && W.SND.play(a.art === 'nein' ? 'klick' : 'star')); }
    const sh = document.getElementById('sheet'); go(null); safe(() => { const q = sh && sh.querySelector('.ja-ans'); if (q) q.scrollIntoView({ block: 'nearest' }); }); });
}

// ------------------------------------------------------------------------------------------------ Start
function texte() {
  if (W.I18N && W.I18N.de && !W.I18N.de.s_m_joLohn) for (const k in MEM) { W.I18N.de[k] = MEM[k].de; W.I18N.en[k] = MEM[k].en; }
  if (W.STTXT && W.STTXT.de && !W.STTXT.de.gd_a_jo) { Object.assign(W.STTXT.de, GEDTX.de); Object.assign(W.STTXT.en, GEDTX.en); }
}
let hooked = false;
function boot() {
  texte(); const a = wrapRead(), b = wrapVorrang();
  if (!hooked && W.G && W.G.on) { hooked = true; W.G.on('event', e => { if (e && e.type === 'day') { try { tag(); } catch (x) { console.warn('JOBA tag', x); } } }); }
  if (!(a && b && hooked)) setTimeout(boot, 300);
}
boot();
root.JOBA = { knopf, html, titel, zeile: zeileArbeit, bind, bewerte, frageStellen, einstellen, uebergabe, vorrang, tag, lies, wer, wunsch, need, liste, /* LW3-4 */ T4, lehreSucht, lehreStellen, lehrOk,
  lehrzeit: p => !!(p && p.lw && p.lw.aj && p.lw.aj.at >= CFG.lehre),   // Haken für Lebenswege 2 (Lehrzeit: pq +0,10, Polster halbiert)
  wartet, CFG, _ui: ui0 };
})(typeof window !== 'undefined' ? window : globalThis);
