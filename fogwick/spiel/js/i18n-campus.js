// Fogwick – 29-SCHULE Texte: Hauptschule/Gymnasium, Volksschule-Namen, College-Gelände, Studienjahr, Halls. Original Englisch (Eigennamen/Schilder englisch).
// Spiel-Schlüssel (s_…) gehen in I18N.de/en; Laufzeit-Texte über window.CTX(k, vars) (schulen.js, campus.js, bildung.js).
(() => {
'use strict';
const DE = {
  s_b_hauptschule: 'Fogwick Junior High', s_b_hauptschule_2: 'Fogwick Junior High · Klassentrakt', s_b_hauptschule_3: 'Fogwick Junior High · Turnhalle', s_b_hauptschule_4: 'Fogwick High School',
  s_d_hauptschule: 'Hauptschule für alle von 12 bis 17. Großer Schulhof, Fahnenmast, später Turnhalle und Labor. Stufe 4 wird zum Gymnasium: dann macht etwa die Hälfte Matura.',
  s_req_kap2: 'ab Kapitel 2', s_req_kap3: 'ab Kapitel 3', s_req_hs_vs2: 'braucht eine Volksschule auf Stufe 2', s_req_hs_jug: 'braucht 6 Jugendliche (12–17) im Ort', s_req_cp_hs: 'braucht eine Hauptschule',
  s_b_campusfl: 'College', s_d_campusfl: 'Zwei Tipps, mindestens 3 breit: ein Gelände, das von der Trade School zum College-Campus wächst. Junge Leute kommen, lernen – und manche bleiben.', s_fl_campus: 'College',
  s_auy_campus: 'Studenten'
};
const EN = {
  s_b_hauptschule: 'Fogwick Junior High', s_b_hauptschule_2: 'Fogwick Junior High · new wing', s_b_hauptschule_3: 'Fogwick Junior High · gym', s_b_hauptschule_4: 'Fogwick High School',
  s_d_hauptschule: 'Junior high for everyone from 12 to 17. Big schoolyard, flagpole, later a gym and a lab. Level 4 becomes the high school: then half of them graduate with a diploma.',
  s_req_kap2: 'from Chapter 2', s_req_kap3: 'from Chapter 3', s_req_hs_vs2: 'needs an elementary school at level 2', s_req_hs_jug: 'needs 6 teenagers (12–17) in town', s_req_cp_hs: 'needs a junior high',
  s_b_campusfl: 'College', s_d_campusfl: 'Two taps, at least 3 wide: grounds that grow from a trade school into a college campus. Young people come, learn – and some stay.', s_fl_campus: 'College',
  s_auy_campus: 'students'
};
// Laufzeit-Texte
const TX = {
  de: {
    vs: 'Volksschule', school: 'Fogwick School', elem: 'Fogwick Elementary', junior: 'Fogwick Junior High', high: 'Fogwick High School', bus: 'Riverbend School', college: 'Fogwick Valley College',
    vsLv2: '{n} · zweistöckig', vsLv3: '{n} · mit Turnhalle', vsLv4: '{n} · Neubau', vsD0: 'Alle Kinder von 6 bis 17 lernen hier, solange es keine Hauptschule gibt. Bringt Bildung und Ansehen.',
    vsD1: 'Volksschule für Kinder von 6 bis 11. Die Großen gehen in die Fogwick Junior High.',
    platz: 'Plätze {n}/{m}', pendeln: ' · {k} fahren mit dem Bus', schonung: ' · Schonfrist noch {d} Tage', alter: 'Schüler {a}', matura: 'Stellen für Matura im Ort: {s} · Abgänger nächstes Jahr: {g}',
    hsBriefT: 'Die Großen brauchen eine eigene Schule', hsBrief1: 'In der Dorfschule sitzen jetzt {n} Jugendliche mit den Kleinen in einem Raum. Die Lehrerin sagt, sie kommen kaum noch nach.',
    hsBrief2: 'Ab sofort kannst du eine Hauptschule bauen: die Fogwick Junior High. Ganz ausgebaut wird sie zum Gymnasium. Rosie',
    gutT: 'Ein Gutschein vom Schulamt', gut1: 'Unsere alte Schule hat sich als Gymnasium einen Namen gemacht. Sie darf weiter Matura vergeben, bis eine eigene High School steht.',
    gut2: 'Das Schulamt schenkt dir dafür den Bau der Hauptschule: Stufe 1 kostenlos. Rosie', gutOk: 'Gutschein eingelöst: Die Fogwick Junior High kostet nichts.',
    kapT: 'Die Schulen sind voller als gedacht', kap1: 'In manchen Klassen sitzen mehr Kinder, als Plätze da sind. 30 Tage lang drücken wir ein Auge zu.', kap2: 'Danach fahren die Überzähligen mit dem Bus nach Riverbend. Ein Ausbau schafft Platz. Rosie',
    // College
    st1: 'Valley Trade School', st2: 'Valley College', st3: 'Valley College mit Uhrturm', st4: 'Fogwick Valley College',
    cpStud: 'Studenten: {n} von {m} Plätzen · {a} von außerhalb', cpHall: 'Halls: {h} · Zimmer {b}/{c}', cpHall0: 'Noch keine Hall: eine Studentenbude bis 6 Felder vom Gelände wird zur Hall.',
    cpGrads: 'Abschlüsse bisher: {g}', cpNext: 'Nächste Stufe: {t}', cpTafel: 'Bewerber-Tafel in {d} Tagen', cpWelc: 'Welcome Week in {d} Tagen', cpAbs: 'Abschlussfeier in {d} Tagen', cpLauf: 'Studienjahr läuft · Abschlussfeier in {d} Tagen',
    g2: '300 Einwohner und die Fogwick High School', g3: '10 Abschlüsse und eine Bücherei', g4: '450 Einwohner nach dem großen Finale', gPop: 'noch {n} Einwohner', gHs4: 'Hauptschule Stufe 4 fehlt', gGrad: 'noch {n} Abschlüsse', gLib: 'Bücherei fehlt', gFin: 'nach dem Finale',
    tafel: 'Bewerber-Tafel am Bus-Halt: Herbst-Jahrgang {n} Bewerber · {z} Zimmer frei', welcome: 'Welcome Week! {n} Neue fürs {c}: {a} kommen mit dem Bus, {l} aus Fogwick.', welcome0: 'Welcome Week: Dieses Jahr fängt niemand neu an – es fehlen Zimmer oder Bewerber.',
    absT: 'Class of {y}', abs1: '{n} haben heute am {c} ihren Abschluss gefeiert. Die Hüte flogen über den Rasen.', abs2: '{s} bleiben in Fogwick, {w} fahren heim. Wer eine Stelle und eine Wohnung hat, bleibt.', absToast: 'Abschlussfeier: {n} Abschlüsse · {s} bleiben',
    cpBriefT: 'Was kommt nach der Schule?', cpBrief1: 'Die Jungen fragen, was nach der Matura kommt. Riverbend ist weit, und wer weggeht, kommt selten wieder.',
    cpBrief2: 'Wir könnten selbst etwas aufbauen: ein College-Gelände, zuerst eine kleine Trade School. Zieh die Fläche im Baumenü, mindestens 3 Felder breit. Rosie',
    hall: 'Hall', wird: 'wird zur Hall: {n}', stu: 'studiert am {c} (Jahrgang {y})', stuAus: 'studiert am {c}, kommt aus {o}', klasse: 'Class of {y}',
    lageCampus: 'College', bewerber: 'Bewerber', aus: 'Riverbend'
  },
  en: {
    vs: 'Elementary school', school: 'Fogwick School', elem: 'Fogwick Elementary', junior: 'Fogwick Junior High', high: 'Fogwick High School', bus: 'Riverbend School', college: 'Fogwick Valley College',
    vsLv2: '{n} · two storeys', vsLv3: '{n} · with gym', vsLv4: '{n} · new building', vsD0: 'All children from 6 to 17 learn here until there is a junior high. Brings education and renown.',
    vsD1: 'Elementary school for children from 6 to 11. The older ones go to Fogwick Junior High.',
    platz: 'Places {n}/{m}', pendeln: ' · {k} take the bus', schonung: ' · grace period {d} more days', alter: 'Pupils {a}', matura: 'Jobs for diploma holders in town: {s} · graduating next year: {g}',
    hsBriefT: 'The big kids need a school of their own', hsBrief1: 'The village school now has {n} teenagers in one room with the little ones. The teacher says she can barely keep up.',
    hsBrief2: 'You can now build a junior high: Fogwick Junior High. Fully built, it becomes the high school. Rosie',
    gutT: 'A voucher from the school board', gut1: 'Our old school made a name for itself as a high school. It may keep handing out diplomas until a proper high school stands.',
    gut2: 'In return the school board pays for the junior high: level 1 for free. Rosie', gutOk: 'Voucher redeemed: Fogwick Junior High costs nothing.',
    kapT: 'The schools are fuller than we thought', kap1: 'Some classes have more children than seats. For 30 days we’ll turn a blind eye.', kap2: 'After that, the extra pupils take the bus to Riverbend. Upgrading makes room. Rosie',
    st1: 'Valley Trade School', st2: 'Valley College', st3: 'Valley College with clock tower', st4: 'Fogwick Valley College',
    cpStud: 'Students: {n} of {m} places · {a} from out of town', cpHall: 'Halls: {h} · rooms {b}/{c}', cpHall0: 'No hall yet: a dorm within 6 tiles of the grounds becomes a hall.',
    cpGrads: 'Graduates so far: {g}', cpNext: 'Next level: {t}', cpTafel: 'Applicant board in {d} days', cpWelc: 'Welcome Week in {d} days', cpAbs: 'Graduation in {d} days', cpLauf: 'School year running · graduation in {d} days',
    g2: '300 residents and Fogwick High School', g3: '10 graduates and a library', g4: '450 residents after the big finale', gPop: '{n} more residents', gHs4: 'junior high level 4 missing', gGrad: '{n} more graduates', gLib: 'library missing', gFin: 'after the finale',
    tafel: 'Applicant board at the bus stop: fall class {n} applicants · {z} rooms free', welcome: 'Welcome Week! {n} new students at {c}: {a} arrive by bus, {l} from Fogwick.', welcome0: 'Welcome Week: nobody starts this year – rooms or applicants are missing.',
    absT: 'Class of {y}', abs1: '{n} graduated today at {c}. The caps flew over the lawn.', abs2: '{s} stay in Fogwick, {w} head home. Whoever has a job and a home stays.', absToast: 'Graduation: {n} graduates · {s} stay',
    cpBriefT: 'What comes after school?', cpBrief1: 'The young ones ask what comes after their diploma. Riverbend is far, and those who leave rarely come back.',
    cpBrief2: 'We could build something ourselves: college grounds, starting with a small trade school. Drag the area in the build menu, at least 3 tiles wide. Rosie',
    hall: 'Hall', wird: 'becomes a hall: {n}', stu: 'studies at {c} (class of {y})', stuAus: 'studies at {c}, from {o}', klasse: 'Class of {y}',
    lageCampus: 'College', bewerber: 'Applicants', aus: 'Riverbend'
  }
};
const en = () => window.LANG === 'en' || (document.documentElement && document.documentElement.lang === 'en');
window.CTX = (k, v) => { let s = (en() ? TX.en : TX.de)[k]; if (s == null) s = TX.de[k] || k; if (v) for (const q in v) s = s.split('{' + q + '}').join(v[q]); return s; };
window.CTX.both = (k, v) => { const f = L => { let s = TX[L][k] || k; if (v) for (const q in v) s = s.split('{' + q + '}').join(v[q]); return s; }; return { de: f('de'), en: f('en') }; };
if (window.I18N) { Object.assign(I18N.de, DE); Object.assign(I18N.en, EN); }
})();
