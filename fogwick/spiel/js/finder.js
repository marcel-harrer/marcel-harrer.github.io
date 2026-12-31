// finder.js – „Finder“: Gebäude der eigenen Stadt suchen (Lupe links unter dem Ziel-Schild)
// Suchfeld mit Sofort-Vorschlägen (Synonyme DE+EN), Kategorie-Chips, Ergebnisliste mit Stufe, Viertel, Bewohnern/Angestellten,
// geschätzten Einnahmen pro Tag (Ampel) – sortierbar. Tipp: Kamera fährt hin + Markierung, Fenster bleibt offen. Zweiter Tipp: Gebäudefenster
// (direkt über ui.binfo – klappt auch, wenn Leute vor einem kleinen Gebäude stehen).
// Ändert keine fremde Datei: nutzt nur G/SIM, ui.binfo/ui.close/ui._bm, VIERTEL.of, G.focus/G.clientOf/G.cine.get/G.zoom.
// Einnahmen: eigene Schätzung nach denselben Formeln wie sim.js bookDay (+ Verkäufe aus Kunden gestern), weil b.earned dort pro Buchung
// ohne Tagesanteil hochzählt (zu groß).
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const L = () => (window.LANG === 'en' ? 'en' : 'de');
  const LSg = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, LSs = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } };
  const TX = {
    de: { open: 'Gebäude suchen', ph: 'Suchen … z. B. Arzt, Essen, Disco', close: 'Schließen', all: 'Alle', wohnen: 'Wohnen', laeden: 'Läden', essen: 'Essen', dienste: 'Dienste', freizeit: 'Freizeit', betriebe: 'Betriebe',
      sum: '{n} Gebäude', sum1: '1 Gebäude', sumL: '{n} Läden', sumL1: '1 Laden', avg: 'Ø {g} G/Tag', sE: 'Einnahmen', sN: 'Name', sD: 'Nähe', lv: 'Stufe {n}', res: '{n}/{c} Bewohner', staff: '{n}/{c} Angestellte',
      none: 'Nichts gefunden. Versuch es z. B. mit „Laden“, „Essen“ oder „Haus“.', empty: 'Hier steht noch nichts davon.', leer: 'Leerlauf: kein Betreiber', zu: 'Geschlossen', noStaff: 'Leerlauf: kein Personal', noRes: 'Leer: niemand wohnt hier',
      dienst: 'Dienst', perDay: '{g} G/Tag', openB: 'Öffnen', tip: 'Tippen: hinfahren · nochmal tippen: öffnen', unter: 'Unterhalt', tGeb: 'Gebäude', tBew: 'Bewohner', phP: 'Name suchen …', pAll: 'Alle', arm: 'arm', knapp: 'bescheiden', normal: 'Mittelstand', wohlhabend: 'wohlhabend', reich: 'reich', kind: 'Kind', sO: 'Ort', ohneV: 'ohne Viertel', pGr4: 'Klassen: bescheiden ab {a} G · Mittelstand ab {b} G · wohlhabend ab {c} G · reich ab {d} G', oZ: '{n} Erwachsene · Ø {g} G', oZ1: '1 Erwachsener · Ø {g} G', sS: 'Erspartes', sA: 'Alter', pSum: '{n} Bewohner', pSum1: '1 Bewohner', pAvg: 'Ø Erspartes {g} G', pAvgK: 'Ø Konto {g} G', pGr: 'Wohlstand der Erwachsenen nach Erspartem: arm unter {a} G · normal ab {a} G · wohlhabend ab {b} G · reich ab {c} G', alt: '{n} J.', wohnt: 'wohnt: {h}', ohneW: 'ohne Wohnung', mehr: 'Weitere laden … (noch {n})', tipP: 'Tippen: zur Person · nochmal tippen: Akte', noneP: 'Niemand mit diesem Namen.', schule: 'Schule', rente: 'Rente', ohneJ: 'sucht Arbeit', mayor: 'Bürgermeisterin', akte: 'Akte', pinned: 'Angepinnt', rest: 'Alle Treffer', pin: 'Anpinnen', unpin: 'Lösen', pinMax: 'Höchstens 12 Stecknadeln', pinW: 'Stecknadeln in der Stadt', an: 'an', aus: 'aus', ok: 'läuft gut', mid: 'geht so', bad: 'läuft schlecht',
      fBtn: 'Filter', fBtnN: 'Filter ({n})', wBtn: 'Warum?', fBack: '‹ Zur Liste ({n})', fReset: 'Zurücksetzen', pSumF: '{n} von {m} Bewohnern', fAlter: 'Alter', fVon: 'von', fBis: 'bis', fRolle: 'Lebensabschnitt', fWohl: 'Wohlstand', fWart: 'Wohnart', fSit: 'Wohnsituation', fArb: 'Arbeit', fZuf: 'Zufriedenheit', fViertel: 'Viertel', fAge1: '{a} J.', fAge2: '{a}–{b} J.', fAgeA: 'ab {a} J.', fAgeB: 'bis {b} J.', fRm: 'Filter entfernen: {x}',
      r_kind: 'Kleinkind (unter 6)', r_schueler: 'Schüler (6–17)', r_jung: 'Studentenalter (18–29)', r_erw: 'Erwachsen (30+)', r_rentner: 'Rentner', a_ohne: 'sucht Arbeit', a_schule: 'Schule', a_rente: 'Rente', a_amt: 'Rathaus',
      wT: 'Warum? – {n} Bewohner', wT1: 'Warum? – 1 Bewohner', wLeer: 'Niemand im Filter.', wNof: '{a} von {b}', wStud: 'Warum (nicht) im Studentenheim?', wSen: 'Warum (nicht) im Seniorenheim?', wHeimS: 'Studentenheime: {h} · freie Plätze {f} von {c}', wHeimN: 'Seniorenheime: {h} · freie Wohnungen {f} von {c}', wKeinS: 'Es gibt noch kein Studentenheim.', wKeinN: 'Es gibt noch kein Seniorenheim.',
      ws_drin: 'wohnen schon dort', ws_schueler: 'noch Schüler (unter 18) – ins Heim ziehen sie erst ab 18', ws_alt: '30 oder älter – das Studentenheim ist nur für 18- bis 29-Jährige', ws_hh: 'leben als Paar oder mit eigenen Kindern – ein Heimzimmer ist für 1 Person, Paare bleiben zusammen', ws_knapp: 'wohnen allein oder in WG, Geld knapp oder zu eng – ziehen nach und nach ins günstige Heim', ws_knappS: 'wohnen allein oder in WG, kaum Geld – ziehen mit Sozial-Abschlag (halbe Miete) nach und nach ins Heim', ws_kein: 'kein Studentenheim gebaut', ws_voll: 'Heim voll – 0 freie Plätze', ws_teuer: 'Heimmiete zu hoch für ihr Geld', ws_eltern: 'wohnen bei den Eltern – ziehen nach und nach ins Heim (höchstens 2 am Tag, schneller, je näher das Heim an der Schule liegt)', ws_elternS: 'wohnen bei den Eltern, wenig Geld – ziehen mit Sozial-Abschlag (halbe Miete) nach und nach ins Heim', wNah2: 'Schule ganz nah', wNah1: 'Schule in der Nähe', wNah0: 'weit weg von der Schule – Auszüge selten', ws_gut: 'eigene Wohnung passt und Geld reicht – kein Grund fürs Heim', ws_zg: 'passen nicht zur Zielgruppe',
      wn_drin: 'wohnen schon dort', wn_jung: 'unter 58 und nicht in Rente – das Heim ist nur für Senioren', wn_hh: 'Haushalt zu groß – eine Heimwohnung ist für höchstens 2', wn_kein: 'kein Seniorenheim gebaut', wn_voll: 'Heim voll – keine freie Wohnung', wn_teuer: 'Heimmiete zu hoch für ihr Geld', wn_bleibt: 'bleiben daheim – ins Heim zieht man erst mit 78+, allein lebend (zuerst zu den Kindern)', wn_kann: 'dürften einziehen – passiert am nächsten Geburtstag (40 %), wenn kein Kind Platz hat',
      wSit: 'Wohnsituation', wArb: 'Arbeit', wArbL: '{n} suchen Arbeit · {f} freie Stellen in der Stadt', wArb0: 'Alle Erwachsenen im Filter haben Arbeit.', wArbK: 'Niemand im Erwerbsalter im Filter.', wZuf: 'Zufriedenheit', wZufL: '{n} sind bedrückt oder am Boden', wZuf0: 'Niemand ist bedrückt.', wGrund: 'häufigste Gründe: {g}', wFam: 'Familie', wFamL: '{n} von {b} ohne Familie im Ort (keine Eltern, Kinder oder Partner hier)', wFam0: 'Alle haben Familie im Ort.', wFamK: '{n} Kinder ohne Erwachsenen in der Wohnung – Rosie sucht eine Pflegefamilie' },
    en: { open: 'Find buildings', ph: 'Search … e.g. doctor, food, disco', close: 'Close', all: 'All', wohnen: 'Homes', laeden: 'Shops', essen: 'Food', dienste: 'Services', freizeit: 'Leisure', betriebe: 'Works',
      sum: '{n} buildings', sum1: '1 building', sumL: '{n} shops', sumL1: '1 shop', avg: 'avg {g} G/day', sE: 'Income', sN: 'Name', sD: 'Nearby', lv: 'Level {n}', res: '{n}/{c} residents', staff: '{n}/{c} staff',
      none: 'Nothing found. Try “shop”, “food” or “house”.', empty: 'None of these in town yet.', leer: 'Idle: no operator', zu: 'Closed', noStaff: 'Idle: no staff', noRes: 'Empty: nobody lives here',
      dienst: 'Service', perDay: '{g} G/day', openB: 'Open', tip: 'Tap: go there · tap again: open', unter: 'upkeep', tGeb: 'Buildings', tBew: 'Residents', phP: 'Search name …', pAll: 'All', arm: 'poor', knapp: 'modest', normal: 'middle class', wohlhabend: 'well-off', reich: 'rich', kind: 'child', sO: 'Home', ohneV: 'no district', pGr4: 'Classes: modest from {a} G · middle class from {b} G · well-off from {c} G · rich from {d} G', oZ: '{n} adults · avg {g} G', oZ1: '1 adult · avg {g} G', sS: 'Savings', sA: 'Age', pSum: '{n} residents', pSum1: '1 resident', pAvg: 'avg savings {g} G', pAvgK: 'avg balance {g} G', pGr: 'Wealth of adults by savings: poor below {a} G · average from {a} G · well-off from {b} G · rich from {c} G', alt: 'age {n}', wohnt: 'lives: {h}', ohneW: 'no home', mehr: 'Load more … ({n} left)', tipP: 'Tap: go to person · tap again: file', noneP: 'Nobody with that name.', schule: 'school', rente: 'retired', ohneJ: 'looking for work', mayor: 'Mayor', akte: 'File', pinned: 'Pinned', rest: 'All results', pin: 'Pin', unpin: 'Unpin', pinMax: 'At most 12 pins', pinW: 'Pins in town', an: 'on', aus: 'off', ok: 'doing well', mid: 'so-so', bad: 'doing badly',
      fBtn: 'Filter', fBtnN: 'Filter ({n})', wBtn: 'Why?', fBack: '‹ Back to list ({n})', fReset: 'Reset', pSumF: '{n} of {m} residents', fAlter: 'Age', fVon: 'from', fBis: 'to', fRolle: 'Stage of life', fWohl: 'Wealth', fWart: 'Home type', fSit: 'Housing', fArb: 'Work', fZuf: 'Happiness', fViertel: 'District', fAge1: 'age {a}', fAge2: 'age {a}–{b}', fAgeA: 'age {a}+', fAgeB: 'up to {b}', fRm: 'Remove filter: {x}',
      r_kind: 'Toddler (under 6)', r_schueler: 'Pupil (6–17)', r_jung: 'Student age (18–29)', r_erw: 'Adult (30+)', r_rentner: 'Retired', a_ohne: 'looking for work', a_schule: 'school', a_rente: 'retired', a_amt: 'Town hall',
      wT: 'Why? – {n} residents', wT1: 'Why? – 1 resident', wLeer: 'Nobody matches the filter.', wNof: '{a} of {b}', wStud: 'Why (not) in the student dorm?', wSen: 'Why (not) in the retirement home?', wHeimS: 'Student dorms: {h} · free places {f} of {c}', wHeimN: 'Retirement homes: {h} · free flats {f} of {c}', wKeinS: 'There is no student dorm yet.', wKeinN: 'There is no retirement home yet.',
      ws_drin: 'already live there', ws_schueler: 'still pupils (under 18) – they can move into the dorm from 18', ws_alt: '30 or older – the dorm is only for ages 18 to 29', ws_hh: 'live as a couple or with their own children – a dorm room is for 1 person, couples stay together', ws_knapp: 'live alone or in a flat share, short of money or cramped – move into the cheap dorm bit by bit', ws_knappS: 'live alone or in a flat share, hardly any money – move in bit by bit with the welfare discount (half rent)', ws_kein: 'no student dorm built', ws_voll: 'dorm full – 0 free places', ws_teuer: 'dorm rent too high for their money', ws_eltern: 'live with their parents – move into the dorm bit by bit (at most 2 a day, faster the closer the dorm is to a school)', ws_elternS: 'live with their parents, little money – move in bit by bit with the welfare discount (half rent)', wNah2: 'school right next door', wNah1: 'school nearby', wNah0: 'far from any school – few move in', ws_gut: 'own home is fine and money is enough – no reason for the dorm', ws_zg: 'not the target group',
      wn_drin: 'already live there', wn_jung: 'under 58 and not retired – the home is for seniors only', wn_hh: 'household too big – a flat there fits at most 2', wn_kein: 'no retirement home built', wn_voll: 'home full – no free flat', wn_teuer: 'rent there too high for their money', wn_bleibt: 'stay at home – people only move in at 78+, living alone (first to their children)', wn_kann: 'could move in – happens on the next birthday (40 %) if no child has room',
      wSit: 'Housing', wArb: 'Work', wArbL: '{n} looking for work · {f} open jobs in town', wArb0: 'All adults in the filter have work.', wArbK: 'Nobody of working age in the filter.', wZuf: 'Happiness', wZufL: '{n} are downcast or at rock bottom', wZuf0: 'Nobody is downcast.', wGrund: 'main reasons: {g}', wFam: 'Family', wFamL: '{n} of {b} without family in town (no parents, children or partner here)', wFam0: 'Everyone has family in town.', wFamK: '{n} children without an adult at home – Rosie is looking for a foster family' },
  };
  /* 31-WUNSCH2: Reiter „Firma“ */
  Object.assign(TX.de, { tFir: 'Firma', firLock: 'Gründe zuerst eine Firma – dann siehst du hier alles über sie.', phF: 'Firma suchen …', fSum: '{n} Firmen', fSum1: '1 Firma', fHeute: 'heute', fGestern: 'gestern', fWoche: '7 Tage',
    fUms: 'Umsatz', fGew: 'Gewinn', fBetr: '{n} Betriebe', fBetr1: '1 Betrieb', fMa: '{n}/{c} Mitarbeiter', fStufe: 'Firma Stufe {n}', fRang: '', fLief: 'Lieferkette', fPart: 'Partner-Firma', fKeine: 'keine Lieferkette', fNpc: 'Firmen der Bewohner (Vergleich)', fNpc0: 'Noch keine Bewohner-Firma im Ort.',
    fInh: 'Inhaber: {n}', fProTag: '{g} G/Tag', fWarn: 'Warnung', fTip: 'Tippen: hinfahren · nochmal tippen: öffnen', fStadt: 'Anteil Stadt', fVon: 'bezieht von', fAn: 'liefert an' });
  Object.assign(TX.en, { tFir: 'Company', firLock: 'Found a company first – then you will see everything about it here.', phF: 'Search company …', fSum: '{n} companies', fSum1: '1 company', fHeute: 'today', fGestern: 'yesterday', fWoche: '7 days',
    fUms: 'Turnover', fGew: 'Profit', fBetr: '{n} businesses', fBetr1: '1 business', fMa: '{n}/{c} staff', fStufe: 'Company level {n}', fRang: '', fLief: 'Supply chain', fPart: 'Partner company', fKeine: 'no supply chain', fNpc: 'Residents\u2019 companies (comparison)', fNpc0: 'No resident company in town yet.',
    fInh: 'Owner: {n}', fProTag: '{g} G/day', fWarn: 'Warning', fTip: 'Tap: go there · tap again: open', fStadt: 'Town share', fVon: 'buys from', fAn: 'supplies' });
  const tr = (k, p) => { let s = TX[L()][k] || TX.de[k] || k; for (const q in (p || {})) s = s.split('{' + q + '}').join(p[q]); return s; };
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, L() === 'en' ? ',' : '.');

  // ---------- Kategorien (Chips) ----------
  const CH = {
    wohnen: ['wohnwagen', 'huette', 'siedlung', 'studentenheim', 'seniorenheim', 'bungalow', 'reihenhaus'],
    laeden: ['kiosk', 'gemischt', 'baeckerei', 'metzgerei', 'supermarkt', 'baumarkt', 'moebelhaus', 'videothek', 'grossmarkt', 'tankstelle', 'waschsalon', 'werkstatt', 'autohaendler', 'landmaschinen'],
    essen: ['imbiss', 'eisdiele', 'cafe', 'wirtshaus', 'baeckerei', 'metzgerei'],
    dienste: ['polizei', 'arzt', 'feuerwehr', 'sparkasse', 'rathaus', 'bushalt', 'kindergarten', 'schule', 'friedhof', 'taxi'],
    freizeit: ['rollschuh', 'minigolf', 'spielhalle', 'kino', 'disco', 'bowling', 'park', 'spielplatz'],
    betriebe: ['hof', 'feld', 'huehner', 'muehle', 'molkerei', 'saegewerk', 'schreinerei', 'steinbruch', 'baufirma', 'spedition'],
  };
  const CHIPS = ['all', 'wohnen', 'laeden', 'essen', 'dienste', 'freizeit', 'betriebe'];
  // ---------- Synonyme DE + EN (zusätzlich zu den echten Namen aus i18n, die automatisch dazukommen) ----------
  const SYN = {
    wohnwagen: 'wohnwagen camper caravan trailer trailerpark wohnmobil mobilheim', huette: 'hütte holzhütte blockhaus cabin hut log',
    siedlung: 'siedlung siedlungshaus mietshaus wohnblock tenement apartment flat wohnung', studentenheim: 'student studenten studentenbude wg studentenheim dorm digs uni',
    seniorenheim: 'senioren seniorenheim altersheim altenheim pflegeheim rentner oma opa senior retirement elderly', bungalow: 'bungalow flachdach villa',
    reihenhaus: 'reihenhaus row rowhouse townhouse terrace', hof: 'hof bauernhof bauer farm farmer landwirt', feld: 'feld acker getreide weizen field crop wheat',
    huehner: 'hühner huhn eier hühnerhof hen hens chicken eggs', muehle: 'mühle windmühle mehl mill windmill flour', molkerei: 'molkerei milch käse dairy milk cheese',
    landmaschinen: 'landmaschinen traktor trecker tractor machinery dealer', kiosk: 'kiosk zeitung zeitschrift trafik newsstand news magazine',
    gemischt: 'gemischtwaren krämer greißler tante emma general store', baeckerei: 'bäcker bäckerei brot semmel kuchen bakery bread baker bun cake',
    metzgerei: 'metzger metzgerei fleischer fleisch wurst butcher meat sausage', supermarkt: 'supermarkt kaufladen lebensmittel einkaufen markt mart grocery groceries supermarket food store',
    baumarkt: 'baumarkt garten werkzeug heimwerker diy hardware garden tools', moebelhaus: 'möbel möbelhaus möbelladen sofa furniture',
    videothek: 'video videothek film filme kassette vhs verleih rental tape movies', grossmarkt: 'großmarkt grosshandel großhandel lager wholesale wholesaler warehouse',
    imbiss: 'imbiss imbissbude würstel pommes burger fastfood snack stand fries', eisdiele: 'eis eisdiele eiswagen eiscafe ice cream gelato',
    cafe: 'café cafe kaffee kaffeehaus kuchen coffee coffeehouse', wirtshaus: 'wirtshaus gasthaus gasthof kneipe bar pub lokal restaurant bier inn tavern beer',
    rollschuh: 'rollschuh rollschuhplatz rollerskates roller rink skates skating', minigolf: 'minigolf golf mini putt',
    spielhalle: 'spielhalle automaten spielautomat arcade games video games flipper pinball', kino: 'kino autokino film filme drive-in drivein cinema movie movies theater',
    disco: 'disco diskothek tanzschuppen tanzen club nachtclub party dance dancing nightclub', bowling: 'kegelbahn kegeln bowling skittle skittles alley',
    spedition: 'spedition fuhrhof lkw laster transport haulage truck trucks lorry freight', autohaendler: 'autohändler gebrauchtwagen auto autos car cars dealer used car lot',
    werkstatt: 'werkstatt garage mechaniker reparatur schrauber auto mechanic repair garage tinkerer', taxi: 'taxi taxistand cab',
    tankstelle: 'tanke tankstelle benzin sprit diesel gas station petrol fuel', waschsalon: 'waschsalon wäscherei waschen wäsche laundromat laundry wash',
    polizei: 'polizei polizist polizeiposten sheriff wache gendarm police cop cops station', arzt: 'arzt ärztin doktor doc praxis arztpraxis krankenhaus spital klinik kranke gesundheit hospital doctor clinic medic health nurse',
    feuerwehr: 'feuerwehr feuer löschhütte brand fire firefighters firehouse station brigade', sparkasse: 'bank sparkasse geld kredit konto savings money loan finance',
    park: 'park grünanlage wiese garden green', spielplatz: 'spielplatz schaukel rutsche kinder playground swing kids children',
    kindergarten: 'kindergarten kita kinder krippe nursery preschool kids', schule: 'schule volksschule grundschule lehrer schüler school primary teacher pupils',
    friedhof: 'friedhof grab gräber kirche graveyard cemetery grave', saegewerk: 'sägewerk säge holz bretter sawmill lumber wood timber',
    schreinerei: 'schreinerei tischlerei schreiner tischler holzwerkstatt carpenter joinery woodshop workshop', steinbruch: 'steinbruch steine stein quarry stone rock',
    baufirma: 'baufirma bauhof bau baustelle bauarbeiter builder builders construction yard', rathaus: 'rathaus bürgermeister bürgermeisterin rosie gemeinde amt town hall mayor city council',
    bushalt: 'bus bushaltestelle haltestelle station busstop bus stop',
  };
  // Sammelwörter → ganze Gruppen
  const GROUP = [
    ['laden läden geschäft geschäfte shop shops store stores shopping einkaufen kaufen', 'laeden'],
    ['essen trinken hunger gastro gastronomie lokal food eat eating drink restaurant restaurants dinner lunch', 'essen'],
    ['wohnen wohnhaus wohnhäuser häuser haus heim zuhause wohnung home homes house houses living residential', 'wohnen'],
    ['dienst dienste amt ämter öffentlich service services public civic', 'dienste'],
    ['freizeit spaß spass vergnügen unterhaltung fun leisure entertainment', 'freizeit'],
    ['betrieb betriebe industrie fabrik firma landwirtschaft works industry factory farmland business', 'betriebe'],
  ];
  const norm = s => window.SUCHWORT ? SUCHWORT.norm(s) : String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´]/g, '').replace(/[^a-z0-9 ]+/g, ' ');
  let IDX = null;
  function index() {
    if (IDX) return IDX; IDX = {}; const I = window.I18N || {};
    const ids = new Set(Object.keys(SYN)); for (const k in CH) for (const t of CH[k]) ids.add(t); const SW = window.SUCHWORT; if (SW) for (const k in SW.SYN) ids.add(k);   // SUCHE
    for (const id of ids) {
      let w = (SYN[id] || '') + ' ' + id + ' ' + (SW && SW.SYN[id] || '');
      for (const l of ['de', 'en']) for (const p of ['s_b_', 'b_', 'w_b_', 'u_b_']) { const v = (I[l] || {})[p + id]; if (v) w += ' ' + v; }
      const d = window.G && G.BDEF && G.BDEF[id]; if (d && d.lvs) for (let i = 1; i <= d.lvs.length; i++) for (const l of ['de', 'en']) { const v = (I[l] || {})['s_b_' + id + '_' + i]; if (v) w += ' ' + v; }
      IDX[id] = norm(w).split(/\s+/).filter(Boolean);
    }
    return IDX;
  }
  // Treffer für eine Suche: Map typ → Güte (3 Wortanfang, 2 enthalten, 1 Gruppenwort)
  function matchTypes(q) {
    const words = norm(q).split(/\s+/).filter(Boolean), out = {}; if (!words.length) return null; const ix = index();
    for (const id in ix) {
      let tot = 0;
      for (const w of words) {
        let best = 0; for (const s of ix[id]) { if (s === w || (w.length >= 2 && s.startsWith(w))) { best = 3; break; } if (w.length >= 3 && s.includes(w)) best = Math.max(best, 2); }
        if (!best && window.SUCHWORT && SUCHWORT.wordScore(w, ix[id])) best = 1;   // SUCHE: 1 Tippfehler
        if (!best) for (const [g, k] of GROUP) if (CH[k].includes(id) && norm(g).split(' ').some(s => s === w || (w.length >= 3 && s.startsWith(w)))) { best = 1; break; }
        if (!best) { tot = 0; break; } tot += best;
      }
      if (tot) out[id] = tot;
    }
    return out;
  }

  // Viertel-Namen: einmal je Aufbau der Liste holen (nicht je Zeile)
  let vMap = null, vT = 0;
  function vName(id) { const now = performance.now(); if (!vMap || now - vT > 400) { vT = now; vMap = new Map(); try { for (const v of (window.VIERTEL && VIERTEL.list()) || []) for (const bid of v.buildings || []) vMap.set(bid, v.name); } catch (e) { /* egal */ } } return vMap.get(id) || ''; }
  let colL = '', colC = null; const coll = () => { if (colL !== L()) { colL = L(); colC = new Intl.Collator(colL); } return colC; };

  // ---------- Daten je Gebäude ----------
  const D = b => { try { return SIM.DB(b); } catch (e) { return (G.BDEF || {})[b.t] || {}; } };
  function bName(b) {
    if (b.eigName) return String(b.eigName);   /* 32-NAME: eigener Name */
    const d = G.BDEF[b.t] || {}, I = window.I18N || {};
    if (b.lv > 1 && d.lvs) { const k = 's_b_' + b.t + '_' + Math.min(b.lv, d.lvs.length), v = (I[L()] || {})[k] || (I.de || {})[k]; if (v) return v; }
    try { return ui._bm.bName(b.t); } catch (e) { return b.t; }
  }
  const typeName = t => { try { return ui._bm.bName(t); } catch (e) { return t; } };
  function info(b, cnt) {
    const S = G.S, d = D(b), MD = G.MONTH_DAYS || SIM.MONTH_DAYS || 4, ECO = 2, tw = (S.tax ? S.tax.gewerbe : 15) / 15, tg = (S.tax ? S.tax.grund : 10) / 10;
    const res = cnt.res[b.id] || 0, st = cnt.job[b.id] || 0; let inc = null, pot = 0, note = '', kind = 'ok';
    if (d.cap && d.miete) {
      const units = d.units || 1; let r = 0, full = 0; for (let u = 0; u < units; u++) { const n = (cnt.unit[b.id] || {})[u] || 0; r += n > 0 ? d.miete / units / MD * (n >= 2 ? 1 : 0.8) * (b.mf || 1) : 0; full += d.miete / units / MD * (b.mf || 1); }
      inc = r * tg * ECO; pot = full * tg * ECO; if (!res) { note = tr('noRes'); kind = 'idle'; }
    } else if (d.gewinn) {
      const dg = d.gewinn * (SIM.zf ? SIM.zf(b) : 1); /* 71-ERTRAG */ pot = dg / MD * tw * ECO;
      if (b.closed) { inc = 0; note = tr('zu'); kind = 'idle'; } else if (b.betrieb === 'leer') { inc = 0; note = tr('leer'); kind = 'idle'; } else if (b.betrieb === 'pacht') inc = dg * 0.55 / MD * tw * ECO;
      else {
        const Lv = d.jobs ? (b.leistung != null ? b.leistung : Math.min(1, st / d.jobs)) : 1, base = d.exp ? (d.werbe ? 0.5 : 0.4) : 1;
        inc = dg / MD * base * Lv * (b.brach ? 0 : 1) * (b.absatz != null ? b.absatz : 1) * tw * ECO;
        if (d.exp) inc += (b.custY || b.cust || 0) * dg * 0.6 / (MD * d.exp) * tw * ECO * (b.supF || 1);
        if (d.jobs && !st) { note = tr('noStaff'); kind = 'idle'; }
      }
    } else if (b.closed) { note = tr('zu'); kind = 'idle'; }
    if (d.gewinn && !b.closed && b.betrieb !== 'leer' && SIM.bStat) { try { const s2 = SIM.bStat(b); if (s2 && (s2.inD || s2.upD)) inc = (s2.inD || 0) - (s2.upD || 0); } catch (e) { /* egal */ } }   // LADEN: gleiche Zahl wie „Läden & Betriebe“ (STAT)
    const amp = inc == null ? '' : kind === 'idle' || pot <= 0 ? 'bad' : inc / pot >= 0.6 ? 'ok' : inc / pot >= 0.3 ? 'mid' : 'bad';
    const vn = vName(b.id);
    return { b, d, name: bName(b), type: typeName(b.t), lv: b.lv || 1, lvMax: (G.BDEF[b.t] && G.BDEF[b.t].lvs ? G.BDEF[b.t].lvs.length : 1), res, cap: d.cap || 0, st, jobs: d.jobs || 0, inc, amp, note, up: d.up ? d.up / MD : 0, viertel: vn };
  }

  // ---------- Stecknadeln (S.pins im aktiven Spielstand, max. 12, gelöschte Gebäude fallen still weg) ----------
  const PMAX = 12;
  let pinChk = ''; function pins() { const S = G.S; if (!S) return []; if (!Array.isArray(S.pinB)) { const ok0 = new Set(S.b.map(b => b.id)), pp = new Set((S.people || []).map(p => p.id)); S.pinB = Array.isArray(S.pins) ? S.pins.filter(id => ok0.has(id) && !pp.has(id)) : []; }   /* 32-PINFIX: Gebäude-Nadeln eigen (S.pinB), S.pins gehört den angehefteten Personen */  const sig = S.b.length + ':' + S.nextId + ':' + S.pinB.length; if (sig === pinChk) return S.pinB; pinChk = sig; const ok = new Set(S.b.map(b => b.id)); if (S.pinB.some(id => !ok.has(id))) S.pinB = S.pinB.filter(id => ok.has(id)); return S.pinB; }
  function togglePin(id) { const P = pins(), i = P.indexOf(id); if (i >= 0) P.splice(i, 1); else { if (P.length >= PMAX) { try { ui.toast(tr('pinMax')); } catch (e) { /* egal */ } return; } P.push(id); } try { window.SND && SND.play && SND.play('klick'); } catch (e) { /* egal */ } render(true); overlay(); }
  const pinWorld = () => LSg('fogwick_fipinw', '1') === '1';
  let pinUrl = '';
  function pinImg() {
    if (pinUrl) return pinUrl; const c = document.createElement('canvas'); c.width = 10; c.height = 14; const x = c.getContext('2d'), p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    p(3, 0, 4, 1, '#5a1010'); p(2, 1, 6, 1, '#5a1010'); p(1, 2, 8, 4, '#5a1010'); p(2, 6, 6, 1, '#5a1010'); p(3, 7, 4, 1, '#5a1010');
    p(3, 1, 4, 1, '#e8485a'); p(2, 2, 6, 4, '#d0303f'); p(3, 6, 4, 1, '#a01c28'); p(3, 2, 2, 2, '#ff9aa2'); p(3, 2, 1, 1, '#fff6da');
    p(4, 8, 2, 4, '#3a3a44'); p(4, 8, 1, 4, '#c8c8d4'); p(4, 12, 1, 2, '#8a8a96');
    pinUrl = c.toDataURL(); return pinUrl;
  }

  // ---------- Pixel-Lupe (selbst gezeichnet, 16×16) ----------
  let lupeUrl = '';
  function lupe() {
    if (lupeUrl) return lupeUrl; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'), p = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    // Griff (Holz, schräg)
    for (let i = 0; i < 5; i++) { p(9 + i, 9 + i, 2, 2, '#5a3010'); p(9 + i, 9 + i, 1, 1, '#a86a32'); }
    p(14, 14, 2, 2, '#3a1c08');
    // Messing-Ring
    const ring = [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [2, 1], [8, 1], [1, 2], [9, 2], [0, 3], [10, 3], [0, 4], [10, 4], [0, 5], [10, 5], [0, 6], [10, 6], [0, 7], [10, 7], [1, 8], [9, 8], [2, 9], [8, 9], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10]];
    for (const [a, b] of ring) p(a, b, 1, 1, '#7a4a10');
    const inner = [[3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [2, 2], [8, 2], [1, 3], [9, 3], [1, 4], [9, 4], [1, 5], [9, 5], [1, 6], [9, 6], [1, 7], [9, 7], [2, 8], [8, 8], [3, 9], [4, 9], [5, 9], [6, 9], [7, 9]];
    for (const [a, b] of inner) p(a, b, 1, 1, b < 5 ? '#f6c843' : '#d89a2a');
    // Glas
    p(3, 2, 5, 7, '#9fd4e0'); p(2, 3, 7, 5, '#9fd4e0'); p(5, 5, 3, 3, '#7ab8c8'); p(6, 4, 2, 4, '#7ab8c8'); p(3, 3, 2, 1, '#fffaf0'); p(3, 4, 1, 1, '#fffaf0');
    lupeUrl = c.toDataURL(); return lupeUrl;
  }

  // Reiter-Bildchen (Pixel): Häuschen und Kopf
  let icoH = '', icoP = '', icoF = '', icoL = '';   /* 31-WUNSCH2: icoF Firma (Fabrik), icoL Schloss */
  function icons() {
    if (icoH) return; const mk = f => { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'); f((a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); }); return c.toDataURL(); };
    icoH = mk(p => { p(5, 0, 2, 1, '#5a3010'); p(3, 1, 6, 1, '#5a3010'); p(1, 2, 10, 1, '#5a3010'); p(0, 3, 12, 1, '#5a3010'); p(2, 1, 8, 2, '#c8502a'); p(1, 3, 10, 1, '#a83a1c'); p(1, 4, 10, 8, '#5a3010'); p(2, 4, 8, 7, '#f1dcab'); p(5, 7, 2, 4, '#8a5228'); p(3, 5, 2, 2, '#6fb0d0'); p(7, 5, 2, 2, '#6fb0d0'); });
    icoF = mk(p => { p(0, 5, 12, 7, '#5a3010'); p(1, 6, 10, 5, '#d8b070'); p(1, 1, 3, 5, '#5a3010'); p(2, 2, 1, 4, '#a83a1c'); p(4, 3, 4, 3, '#5a3010'); p(8, 3, 4, 3, '#5a3010'); p(5, 4, 2, 2, '#d8b070'); p(9, 4, 2, 2, '#d8b070'); p(2, 7, 2, 2, '#6fb0d0'); p(5, 7, 2, 2, '#6fb0d0'); p(8, 7, 2, 2, '#6fb0d0'); p(5, 9, 2, 2, '#8a5228'); p(2, 0, 2, 1, '#9a9a9a'); });
    icoL = mk(p => { p(3, 0, 6, 1, '#5a4a30'); p(2, 1, 2, 4, '#5a4a30'); p(8, 1, 2, 4, '#5a4a30'); p(1, 5, 10, 7, '#5a3010'); p(2, 6, 8, 5, '#e0b040'); p(5, 7, 2, 3, '#5a3010'); });
    icoP = mk(p => { p(3, 0, 6, 1, '#3a2410'); p(2, 1, 8, 2, '#6a3a18'); p(2, 3, 8, 4, '#3a2410'); p(3, 3, 6, 4, '#f0c8a0'); p(4, 4, 1, 1, '#3a2410'); p(7, 4, 1, 1, '#3a2410'); p(5, 6, 2, 1, '#c06050'); p(1, 8, 10, 4, '#3a2410'); p(2, 8, 8, 4, '#4f7ab0'); p(5, 8, 2, 2, '#f0c8a0'); });
  }

  // ---------- Aussehen ----------
  function css() {
    if ($('fi-css')) return; const s = document.createElement('style'); s.id = 'fi-css';
    s.textContent = '#fi-btn{position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:110px;z-index:6;width:50px;height:50px;min-height:0;padding:0;border-radius:50%;border:3px solid var(--wood,#8a5228);background:var(--pap,#f7e8c4);box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 2px 0 var(--papL,#fff6dc),inset 0 -4px 0 var(--papD,#e3c98f),0 4px 0 2px rgba(45,22,6,.45);display:flex;align-items:center;justify-content:center}'
      + '#fi-btn img{width:32px;height:32px;image-rendering:pixelated;pointer-events:none}#fi-btn:active{transform:translateY(3px) scale(.94);box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 2px 0 var(--papL,#fff6dc)}'
      + '#fi-card{position:fixed;z-index:60;display:flex;flex-direction:column;gap:6px;box-sizing:border-box;padding:8px;background:linear-gradient(var(--pap,#f7e8c4),#f1dcab);border:4px solid var(--wood,#8a5228);border-radius:14px;box-shadow:0 0 0 2px var(--woodD,#5a3010),inset 0 3px 0 var(--papL,#fff6dc),0 6px 0 2px rgba(45,22,6,.4),0 10px 22px rgba(30,15,4,.45);color:var(--ink2,#3a2410);font-family:inherit;user-select:none;-webkit-user-select:none;touch-action:manipulation}'
      + '#fi-card .fi-top{display:flex;gap:6px;align-items:center;flex:none}#fi-card .fi-top img{width:28px;height:28px;image-rendering:pixelated;flex:none}'
      + '#fiq{flex:1;min-width:0;font:inherit;font-size:16px!important;padding:7px 10px;border:2px solid #8a5a2b;border-radius:10px;background:#fffaf0;color:#3a2410;-webkit-user-select:text;user-select:text;touch-action:manipulation}#fiq::placeholder{color:#9a7a52}'
      + '#fi-x{flex:none;width:44px;height:44px;min-height:0;padding:0;font-size:20px;line-height:1;border-radius:10px;border:2px solid #8a5228;background:#fbecc8;color:#5a3010;box-shadow:0 3px 0 rgba(120,70,20,.3)}'
      + '#fi-card .fi-chips{display:flex;gap:5px;overflow-x:auto;flex:none;scrollbar-width:none;padding-bottom:2px}#fi-card .fi-chips::-webkit-scrollbar{display:none}'
      + '#fi-card .fi-chips button{flex:none;min-height:36px;padding:2px 11px;font-size:15px;border-radius:18px;border:2px solid #c9a46a;background:#fbecc8;color:#4a2a12;box-shadow:none;white-space:nowrap}#fi-card .fi-chips button.on{background:#7a4a10;border-color:#5a3010;color:#fff6da}'
      + '#fi-card .fi-sug{display:flex;gap:5px;overflow-x:auto;flex:none;scrollbar-width:none}#fi-card .fi-sug::-webkit-scrollbar{display:none}#fi-card .fi-sug:empty{display:none}'
      + '#fi-card .fi-sug button{flex:none;min-height:32px;padding:1px 9px;font-size:14px;border-radius:6px;border:2px dashed #b08850;background:#fff6da;color:#5a3010;box-shadow:none;white-space:nowrap}#fi-card .fi-sug button.on{border-style:solid;border-color:#7a4a10;background:#f6e0a0}'
      + '#fi-card .fi-sum{display:flex;align-items:center;gap:6px;flex:none;font-size:14px;color:#5a3a1a}#fi-card .fi-sum span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#fi-card .fi-sort{display:flex;flex:none;border:2px solid #c9a46a;border-radius:8px;overflow:hidden}#fi-card .fi-sort button{min-height:32px;padding:0 8px;font-size:13px;border:0;border-radius:0;background:#fbecc8;color:#4a2a12;box-shadow:none}#fi-card .fi-sort button+button{border-left:2px solid #c9a46a}#fi-card .fi-sort button.on{background:#7a4a10;color:#fff6da}'
      + '#fi-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;flex-direction:column;gap:5px;padding:5px;background:#fff6da;border:2px solid #8a5228;border-radius:10px}'
      + '#fi-list .fi-fn{flex:none;width:100%;min-height:44px;padding:6px 10px;text-align:left;font:inherit;font-size:15px;color:#4a2a12;border:2px solid #8a5228;border-radius:9px;background:#fff6da;box-shadow:0 2px 0 rgba(120,70,20,.22)}'   // SUCHE
      + '#fi-list .fi-r{display:grid;grid-template-columns:44px minmax(0,1fr) auto 34px;cursor:pointer;box-sizing:border-box;gap:2px 8px;align-items:center;width:100%;min-height:54px;padding:4px 6px;text-align:left;border:2px solid #c9a46a;border-radius:9px;background:#fbecc8;color:#4a2a12;box-shadow:0 2px 0 rgba(120,70,20,.22);font-size:14px;flex:none}'
      + '#fi-list .fi-r.sel{border-color:#7a4a10;background:#fff2c8;box-shadow:0 0 0 3px #f6c843}'
      + '#fi-list .fi-r .pic{grid-row:1/3;width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:#6a9a55;border:2px solid #4a2a12;border-radius:6px;overflow:hidden}#fi-list .fi-r .pic img{max-width:40px;max-height:40px;image-rendering:pixelated}'
      + '#fi-list .fi-r b{font-weight:400;font-size:16px;line-height:1.1;color:#4a2a12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#fi-list .fi-r small{grid-column:2;font-size:12.5px;line-height:1.15;color:#6b4a28;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#fi-list .fi-r .inc{grid-column:3;grid-row:1/3;display:flex;flex-direction:column;align-items:flex-end;gap:3px;font-size:14px;white-space:nowrap;color:#3a2410}'
      + '#fi-list .fi-r .inc i{display:inline-block;width:10px;height:10px;margin-right:4px;border:2px solid #3a2410;border-radius:2px;vertical-align:-1px}#fi-list .fi-r .inc i.ok{background:#5fc25a}#fi-list .fi-r .inc i.mid{background:#f0c232}#fi-list .fi-r .inc i.bad{background:#e0483a}'
      + '#fi-list .fi-r .inc em{font-style:normal;font-size:12px;color:#a8321f;max-width:128px;white-space:normal;text-align:right;line-height:1.1}#fi-list .fi-r .inc .mut{font-size:12px;color:#7a6a52}'
      + '#fi-list .fi-r .go{min-height:30px;padding:0 10px;font-size:14px;border-radius:7px;border:2px solid #5a3010;background:#7a4a10;color:#fff6da;box-shadow:0 2px 0 #3a1c08}'
      + '#fi-list .fi-r .pin{grid-column:4;grid-row:1/3;width:34px;height:40px;min-height:0;padding:0;display:flex;align-items:center;justify-content:center;border:2px solid #c9a46a;border-radius:7px;background:#fff6da;box-shadow:none}#fi-list .fi-r .pin img{width:15px;height:21px;image-rendering:pixelated;opacity:.38;filter:grayscale(1)}#fi-list .fi-r .pin.on{border-color:#a01c28;background:#ffe2dc}#fi-list .fi-r .pin.on img{opacity:1;filter:none}'
      + '#fi-list .fi-r.pd{border-color:#c0606a}#fi-list h4{margin:2px 2px -1px;font-weight:400;font-size:14px;color:#7a4a10;display:flex;align-items:center;gap:6px;flex:none}#fi-list h4 img{width:10px;height:14px;image-rendering:pixelated}'
      + '#fi-pw{flex:none;width:36px;height:36px;min-height:0;padding:0;display:flex;align-items:center;justify-content:center;border:2px solid #c9a46a;border-radius:8px;background:#fbecc8;box-shadow:none}#fi-pw img{width:12px;height:17px;image-rendering:pixelated;opacity:.35;filter:grayscale(1)}#fi-pw[aria-pressed=true]{border-color:#a01c28;background:#ffe2dc}#fi-pw[aria-pressed=true] img{opacity:1;filter:none}'
      + '@media (orientation:landscape) and (max-height:520px){#fi-card{gap:4px;padding:6px}#fi-card .fi-chips button{min-height:32px;font-size:14px;padding:1px 9px}#fi-card .fi-sug button{min-height:28px;font-size:13px}#fi-list .fi-r{min-height:48px;padding:2px 5px}#fi-list .fi-r .pic{width:40px;height:40px}#fiq{padding:5px 9px}#fi-x{width:40px;height:40px}#fi-card .fi-top img{width:22px;height:22px}#fi-pw{width:32px;height:32px}#fi-card .fi-sort button{min-height:30px}}'
      + '#fi-card .fi-tabs{display:flex;gap:4px;flex:none}#fi-card .fi-tabs button{flex:1;min-height:36px;padding:2px 8px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:15px;border:2px solid #c9a46a;border-radius:10px 10px 4px 4px;background:#f1dcab;color:#5a3a1a;box-shadow:none}#fi-card .fi-tabs button[aria-selected=true]{background:#fff6da;border-color:#8a5228;color:#3a2410;box-shadow:inset 0 3px 0 #f6c843}#fi-card .fi-tabs img{width:20px;height:20px;image-rendering:pixelated}'
      + '#fi-card .fi-pchips,#fi-card .fi-psort{display:none}#fi-card.m-bew .fi-pchips{display:flex}#fi-card.m-bew .fi-psort{display:flex}#fi-card.m-bew .fi-chips:not(.fi-pchips),#fi-card.m-bew .fi-sort:not(.fi-psort),#fi-card.m-bew .fi-sug,#fi-card.m-bew #fi-pw{display:none}'
      + '#fi-card .fi-pchips button i{display:inline-block;width:10px;height:10px;margin-right:5px;border:2px solid #3a2410;border-radius:50%;vertical-align:-1px}#fi-card .fi-pchips button em{font-style:normal;margin-left:5px;opacity:.75;font-size:13px}'
      + '#fi-list .fi-p{grid-template-columns:44px minmax(0,1fr) auto}#fi-list .fi-p .pic{grid-row:1/4;background:#e9d6a8}#fi-list .fi-p .inc{grid-row:1/4}#fi-list .fi-p small{grid-column:2}'
      + '#fi-list .wc{display:inline-block;padding:1px 7px;border-radius:9px;border:2px solid #3a2410;color:#fff;font-size:12px;line-height:1.2;text-shadow:0 1px 0 rgba(0,0,0,.35)}'
      + '#fi-card.m-bew .fi-sum span{display:flex;flex-direction:column;white-space:normal;line-height:1.15}#fi-card.m-bew .fi-sum span b{font-weight:400;white-space:nowrap}#fi-card.m-bew .fi-sum span small{font-size:12.5px;color:#7a5a32;white-space:nowrap}#fi-list .fi-r .inc .neg{color:#a8321f}'
      + '#fi-list h4.fi-ort{margin:6px 2px 0;display:flex;align-items:center;gap:8px;justify-content:space-between}#fi-list h4.fi-ort>span:first-child{display:flex;flex-direction:column;min-width:0}#fi-list h4.fi-ort b{font-weight:400;font-size:15px;color:#4a2a12;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#fi-list h4.fi-ort small{font-size:12px;color:#7a5a32}#fi-list .fi-obar{flex:none;display:flex;width:86px;height:10px;border:2px solid #3a2410;border-radius:6px;overflow:hidden;background:#e9d6a8}#fi-list .fi-obar i{display:block;height:100%}'   // WOHL
      + '#fi-list .fi-note{margin:0 2px 2px;font-size:12px;line-height:1.25;color:#6b4a28;flex:none}#fi-list .fi-more{flex:none;min-height:40px;font-size:14px;border:2px dashed #b08850;border-radius:9px;background:#fff6da;color:#5a3010;box-shadow:none}'
      + '#fi-card .fi-tabs-i{display:none}@media (orientation:landscape) and (max-height:520px){#fi-card .fi-tabs:not(.fi-tabs-i){display:none}#fi-card .fi-tabs-i{display:flex;flex:none}#fi-card .fi-tabs-i button{flex:none;width:40px;min-height:36px;padding:0;border-radius:8px}#fi-list .fi-note{font-size:11px}}@media (orientation:portrait) and (max-height:700px){#fi-card .fi-tabs button{min-height:32px;font-size:14px}}'
      + '@media (orientation:portrait),(max-width:599px){#fi-card.m-bew{height:56vh;height:56dvh}}@media (orientation:portrait) and (max-height:700px){#fi-card.m-bew{height:60vh;height:60dvh}}'
      + '#fi-list .fi-msg{margin:auto;padding:12px;text-align:center;font-size:15px;color:#6b4a28}#fi-card .fi-tip{flex:none;font-size:12px;color:#7a5a32;text-align:center}'
      // Handy hoch: unten, Karte oben bleibt frei
      + '@media (orientation:portrait),(max-width:599px){#fi-card{left:calc(env(safe-area-inset-left) + 6px);right:calc(env(safe-area-inset-right) + 6px);bottom:calc(env(safe-area-inset-bottom) + 6px);height:50vh;height:50dvh}}'
      // Handy quer: rechts, links bleibt die Karte frei
      + '@media (orientation:landscape) and (min-width:600px){#fi-card{right:calc(env(safe-area-inset-right) + 6px);top:calc(env(safe-area-inset-top) + 58px);bottom:calc(env(safe-area-inset-bottom) + 6px);width:min(54vw,440px)}#fi-card .fi-tip{display:none}}'
      // PC: links seitlich
      + '@media (min-width:900px) and (min-height:560px){#fi-card{left:12px;right:auto;top:calc(env(safe-area-inset-top) + 56px);bottom:12px;width:420px;height:auto}#fi-card .fi-tip{display:block}}'
      + 'body.fikbd #fi-card .fi-tip,body.fikbd #fi-card .fi-sum{display:none!important}'
      + '#fi-mark{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none}'
      + '@media (orientation:portrait) and (max-height:700px){#fi-card{height:56vh;height:56dvh;gap:4px;padding:6px}#fi-card .fi-tip{display:none}#fi-card .fi-chips button{min-height:32px;font-size:14px}#fi-card .fi-sug button{min-height:28px;font-size:13px}#fi-list .fi-r{min-height:50px;padding:2px 5px}#fi-card .fi-sort button{min-height:30px}#fi-pw{width:32px;height:32px}}';
    s.textContent += '#fi-card.m-fir .fi-pchips,#fi-card.m-fir .fi-psort,#fi-card.m-fir .fi-chips,#fi-card.m-fir .fi-sort,#fi-card.m-fir .fi-sug,#fi-card.m-fir #fi-pw,#fi-card.m-fir .fi-frow{display:none!important}'   /* 31-WUNSCH2: Reiter Firma */
      + '#fi-card .fi-tabs button .fi-lk{display:none;width:14px;height:14px}#fi-card .fi-tabs button.lk{opacity:.6}#fi-card .fi-tabs button.lk .fi-lk{display:inline-block}#fi-card .fi-tabs-i button{position:relative}#fi-card .fi-tabs-i button.lk .fi-lk{position:absolute;right:1px;bottom:1px;width:12px;height:12px}'
      + '#fi-list .fi-fc{display:flex;flex-direction:column;gap:4px;padding:5px;border:2px solid #c9a46a;border-radius:9px;background:#fbecc8}#fi-list .fi-fh{display:flex;gap:7px;align-items:center}#fi-list .fi-fh img{width:32px;height:32px;image-rendering:pixelated;flex:none;border:2px solid #4a2a12;border-radius:5px;background:#fff6da}#fi-list .fi-fh span{display:flex;flex-direction:column;min-width:0}#fi-list .fi-fh b{font-weight:400;font-size:17px;color:#3a2410;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#fi-list .fi-fh small{font-size:12.5px;color:#6b4a28}'
      + '#fi-list .fi-fz{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:1px 8px;font-size:13px;color:#5a3a1a;padding:3px 6px;background:#fff6da;border-radius:6px}#fi-list .fi-fz i{font-style:normal;opacity:.8}#fi-list .fi-fz u{text-decoration:none;text-align:right;white-space:nowrap;color:#3a2410}#fi-list .fi-fz u.pos{color:#2f7a2a}#fi-list .fi-fz u.neg{color:#b0301e}#fi-list .fi-fz i:nth-child(-n+4){text-align:right}#fi-list .fi-fz i:first-child{text-align:left}'
      + '#fi-list .fi-fl{font-size:12.5px;line-height:1.2;color:#5a3a1a}#fi-list .fi-fl b{font-weight:400;color:#3a2410}#fi-list h4.fi-fn2{margin:6px 2px 0;font-weight:400;font-size:15px;color:#5a3010}#fi-list .fi-fnpc .pic{background:#fff6da}#fi-list .fi-fnpc .pic img{image-rendering:pixelated;width:32px;height:32px}#fi-list .fi-r .inc .pos{color:#2f7a2a}'
      + '#fi-card .fi-frow{display:none;gap:5px;align-items:center;flex:none;min-width:0}#fi-card.m-bew .fi-frow{display:flex}'   // 28-FILTER
      + '#fi-card .fi-frow>button{flex:none;min-height:34px;padding:1px 10px;font-size:14px;border-radius:9px;border:2px solid #8a5228;background:#fbecc8;color:#4a2a12;box-shadow:0 2px 0 rgba(120,70,20,.25);white-space:nowrap}#fi-card .fi-frow>button.on{background:#7a4a10;border-color:#5a3010;color:#fff6da}'
      + '#fi-card .fi-fact{flex:1;min-width:0;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}#fi-card .fi-fact::-webkit-scrollbar{display:none}'
      + '#fi-card .fi-fact button{flex:none;min-height:30px;padding:0 4px 0 9px;font-size:13px;border-radius:15px;border:2px solid #7a4a10;background:#f6e0a0;color:#3a2410;box-shadow:none;white-space:nowrap;display:flex;align-items:center;gap:4px}#fi-card .fi-fact button b{font-weight:400;display:inline-flex;width:20px;height:20px;align-items:center;justify-content:center;border-radius:50%;background:#7a4a10;color:#fff6da;font-size:12px}'
      + '#fi-list .fi-fbar{position:sticky;top:-5px;z-index:2;display:flex;gap:6px;margin:-5px -5px 0;padding:5px;background:#fff6da;border-bottom:2px solid #e3c98f;flex:none}#fi-list .fi-fbar button{min-height:40px;padding:0 12px;font-size:15px;border-radius:9px;border:2px solid #5a3010;background:#7a4a10;color:#fff6da;box-shadow:0 2px 0 #3a1c08}#fi-list .fi-fbar button+button{background:#fbecc8;color:#5a3010;border-color:#c9a46a;box-shadow:none;margin-left:auto}'
      + '#fi-list .fi-fs{flex:none;display:flex;flex-direction:column;gap:4px}#fi-list .fi-fs h5{margin:4px 2px 0;font-weight:400;font-size:14px;color:#7a4a10}#fi-list .fi-fw{display:flex;flex-wrap:wrap;gap:5px}'
      + '#fi-list .fi-fw button{min-height:34px;padding:1px 10px;font-size:14px;border-radius:17px;border:2px solid #c9a46a;background:#fbecc8;color:#4a2a12;box-shadow:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#fi-list .fi-fw button.on{background:#7a4a10;border-color:#5a3010;color:#fff6da}#fi-list .fi-fw button em{font-style:normal;margin-left:5px;opacity:.7;font-size:12.5px}'
      + '#fi-list .fi-age{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:14px;color:#5a3a1a}#fi-list .fi-age input{width:64px;font:inherit;font-size:16px!important;padding:5px 7px;border:2px solid #8a5a2b;border-radius:8px;background:#fffaf0;color:#3a2410;-webkit-user-select:text;user-select:text}'
      + '#fi-list .fi-wb{flex:none;display:flex;flex-direction:column;gap:4px;padding:6px 8px;border:2px solid #c9a46a;border-radius:9px;background:#fbecc8}#fi-list .fi-wb h5{margin:0;font-weight:400;font-size:15px;color:#4a2a12}#fi-list .fi-wb p{margin:0;font-size:12.5px;color:#6b4a28;line-height:1.25}'
      + '#fi-list .fi-wr{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 8px;align-items:start;font-size:13.5px;line-height:1.25;color:#3a2410}#fi-list .fi-wr b{font-weight:400;white-space:nowrap;padding:0 6px;border-radius:7px;background:#7a4a10;color:#fff6da;font-size:13px}#fi-list .fi-wr b.g{background:#4f9a4a}#fi-list .fi-wr b.m{background:#b08850}'
      + '#fi-list .fi-wt{flex:none;margin:0 2px;font-size:15px;color:#4a2a12}'
      + '@media (orientation:landscape) and (max-height:520px){#fi-card .fi-frow>button{min-height:30px;font-size:13px;padding:0 8px}#fi-card .fi-fact button{min-height:28px}#fi-list .fi-fbar button{min-height:34px}}';
    document.head.appendChild(s);
  }

  // ---------- Zustand ----------
  let lastScroll = 0, refN = 0;
  let pview = 'list', pf = { amin: null, amax: null, rolle: [], wohl: [], wart: [], sit: [], arb: [], zuf: [], viertel: [] };   // 28-FILTER: Ansicht list|filter|warum, Mehrfach-Filter
  let fquery = '';   /* 31-WUNSCH2 */
  let mode = ['bew', 'fir'].includes(LSg('fogwick_fimode', 'geb')) ? LSg('fogwick_fimode', 'geb') : 'geb', pchip = 'all', pquery = '', pselId = 0, psort = LSg('fogwick_fipsort', 'geld'), plimit = 60;
  let card = null, chip = 'all', query = '', typeSel = null, selId = 0, sortK = LSg('fogwick_fisort', 'inc'), lastHtml = '', refT = 0;
  const visible = el => el && !el.hidden && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
  function busy() {
    if (!window.G || !G.S || !G.started) return 'start';
    try { if (window.STORY && STORY.showing) return 'story'; } catch (e) { /* egal */ }
    try { if (G.tool || G.ghost) return 'tool'; } catch (e) { /* egal */ }
    if (visible($('sheet'))) return 'sheet'; if (visible($('kdlg'))) return 'dlg'; if ($('dv-card') || $('dv-prog') || $('dv-code')) return 'dev';
    try { if (window.ui && ui.open) return 'ui:' + ui.open; } catch (e) { /* egal */ }
    if (!visible($('dock'))) return 'dock';
    return '';
  }

  function counts() {
    const c = { res: {}, unit: {}, job: {} };
    for (const p of G.S.people) {
      if (p.home) { c.res[p.home] = (c.res[p.home] || 0) + 1; const u = c.unit[p.home] || (c.unit[p.home] = {}); u[p.unit || 0] = (u[p.unit || 0] || 0) + 1; }
      if (p.job) c.job[p.job] = (c.job[p.job] || 0) + 1;
    }
    return c;
  }
  function center() { try { const c = G.cine.get(); return [c.x / 16, c.y / 16]; } catch (e) { return [0, 0]; } }

  function list() {
    const S = G.S, m = query ? matchTypes(query) : null, cnt = counts(), out = [];
    const known = new Set(); for (const k in CH) for (const t of CH[k]) known.add(t);
    for (const b of S.b) {
      if (!known.has(b.t)) continue;
      if (typeSel && b.t !== typeSel) continue;
      if (chip !== 'all' && !CH[chip].includes(b.t)) continue;
      if (m && !m[b.t] && !(b.eigName && norm(b.eigName).includes(norm(query).trim()))) continue;   /* 32-NAME: Suche findet den eigenen Namen */
      out.push(info(b, cnt));
    }
    const [cx, cy] = center(), dist = o => { const d = o.d; return Math.hypot(o.b.x + (d.w || 1) / 2 - cx, o.b.y + (d.h || 1) / 2 - cy); };
    const col = coll();
    if (sortK === 'name') out.sort((a, b) => col.compare(a.name, b.name) || a.b.id - b.b.id);
    else if (sortK === 'dist') out.sort((a, b) => dist(a) - dist(b));
    else out.sort((a, b) => (b.inc == null ? -1e9 : b.inc) - (a.inc == null ? -1e9 : a.inc) || col.compare(a.name, b.name));
    // Vorschläge: passende Typen mit Anzahl (auch ohne Treffer in der Stadt nicht zeigen)
    let sug = [];
    if (m) { const n = {}; for (const b of S.b) if (m[b.t] && (chip === 'all' || CH[chip].includes(b.t))) n[b.t] = (n[b.t] || 0) + 1; sug = Object.keys(n).sort((a, b) => m[b] - m[a] || n[b] - n[a]).map(t => [t, n[t]]); }
    return { out, sug };
  }

  function rowHtml(o) {
    const sub = [tr('lv', { n: o.lv }) + (o.lvMax > 1 ? '/' + o.lvMax : ''), o.viertel, o.cap ? tr('res', { n: o.res, c: o.cap }) : o.jobs ? tr('staff', { n: o.st, c: o.jobs }) : ''].filter(Boolean).join(' · ');
    const sub2 = o.name !== o.type ? o.type : '';
    let inc;
    if (o.inc == null) inc = '<span class="mut">' + esc(tr('dienst')) + (o.up ? ' · −' + fmt(o.up) + ' G' : '') + '</span>';
    else inc = '<span title="' + esc(tr(o.amp)) + '"><i class="' + o.amp + '"></i>' + (o.inc >= 0.5 ? '+' : '') + esc(tr('perDay', { g: fmt(o.inc) })) + '</span>';
    if (o.note) inc += '<em>' + esc(o.note) + '</em>';
    if (o.b.id === selId) inc += '<button class="go" data-open="' + o.b.id + '">' + esc(tr('openB')) + ' ›</button>' + (window.FIRMEN && FIRMEN.umbenennen ? '<button class="go" data-ren="' + o.b.id + '"><img src="' + FIRMEN.stift() + '" alt="" style="width:12px;height:12px;image-rendering:pixelated;vertical-align:-1px;margin-right:4px">' + esc(L() === 'en' ? 'Rename' : 'Umbenennen') + '</button>' : '');   /* 32-NAME */
    let th = ''; try { th = ui._bm.thumb(o.b.t); } catch (e) { /* egal */ }
    const pd = pins().includes(o.b.id);
    return '<div role="button" tabindex="0" class="fi-r' + (o.b.id === selId ? ' sel' : '') + (pd ? ' pd' : '') + '" data-id="' + o.b.id + '"><button class="pin' + (pd ? ' on' : '') + '" data-pin="' + o.b.id + '" aria-label="' + esc(tr(pd ? 'unpin' : 'pin')) + '" title="' + esc(tr(pd ? 'unpin' : 'pin')) + '"><img src="' + pinImg() + '" alt=""></button><span class="pic">' + (th ? '<img src="' + th + '" alt="">' : '') + '</span><b>' + esc(o.name) + '</b><small>' + esc(sub2 ? sub2 + ' · ' + sub : sub) + '</small><span class="inc">' + inc + '</span></div>';
  }

  const UEB = { laeden: 'laeden', essen: 'essen', freizeit: 'freizeit', betriebe: 'betriebe' };   // LADEN: Finder-Chip → Art-Filter der Übersicht
  function render(force) {
    if (!card) return; firLock(); if (mode === 'fir') return renderF(force); if (mode === 'bew') return renderP(force); const { out, sug } = list();
    const withInc = out.filter(o => o.inc != null), avg = withInc.length ? withInc.reduce((s, o) => s + o.inc, 0) / withInc.length : null;
    const isShop = chip === 'laeden' || (query && GROUP[0][0].split(' ').includes(norm(query).trim()));
    const sum = (out.length === 1 ? tr(isShop ? 'sumL1' : 'sum1') : tr(isShop ? 'sumL' : 'sum', { n: out.length })) + (avg != null ? ' · ' + tr('avg', { g: (avg >= 0.5 ? '+' : '') + fmt(avg) }) : '');
    card.querySelector('.fi-sum span').textContent = sum;
    const sg = card.querySelector('.fi-sug'), sh = sug.length > 1 || typeSel ? sug.map(([t, n]) => '<button data-t="' + t + '"' + (typeSel === t ? ' class="on"' : '') + '>' + esc(typeName(t)) + ' (' + n + ')</button>').join('') : '';
    if (sg.innerHTML !== sh) sg.innerHTML = sh;
    for (const b of card.querySelectorAll('.fi-chips:not(.fi-pchips) button')) b.classList.toggle('on', b.dataset.c === chip);
    for (const b of card.querySelectorAll('.fi-sort:not(.fi-psort) button')) b.classList.toggle('on', b.dataset.s === sortK);
    const P = pins(), pd = out.filter(o => P.includes(o.b.id)), rest = out.filter(o => !P.includes(o.b.id));
    const fnH = query && window.SUCHWORT ? SUCHWORT.fns(query) : [];   // SUCHE: Funktions-Treffer (Kredit → Bank öffnen)
    const ueb = !typeSel && UEB[chip] && window.ui && ui.laeden ? '<button class="fi-fn" data-ueb="' + UEB[chip] + '">' + esc(L() === 'en' ? 'Overview of this group ›' : 'Übersicht dieser Gruppe ›') + '</button>' : '';   // LADEN
    let html = ueb + fnH.map((f, i) => '<button class="fi-fn" data-fn="' + i + '">' + esc(SUCHWORT.label(f)) + '</button>').join('') + (out.length ? '' : '<p class="fi-msg">' + esc(query ? tr('none') : tr('empty')) + '</p>');
    if (pd.length) html += '<h4><img src="' + pinImg() + '" alt="">' + esc(tr('pinned')) + ' (' + pd.length + ')</h4>' + pd.map(rowHtml).join('') + (rest.length ? '<h4>' + esc(tr('rest')) + '</h4>' : '');
    html += rest.map(rowHtml).join('');
    if (html !== lastHtml || force) { const ls = $('fi-list'), st = ls.scrollTop; ls.innerHTML = html; ls.scrollTop = st; lastHtml = html; }
  }

  // ---------- Reiter „Bewohner“ ----------
  let GRENZ = null;
  function grenzen() {   // Klassen-Grenzen direkt aus SIM.wealthOf abgelesen (bleibt richtig, wenn sim.js sie ändert)
    if (GRENZ) return GRENZ; if (window.WOHL) { const g = WOHL.grenzen(); return GRENZ = { a: g.knapp, b: g.normal, c: g.wohlhabend, d: g.reich }; }   // WOHL
    const W = g => { try { return SIM.wealthOf({ geld: g }); } catch (e) { return 'normal'; } }, out = {}; let prev = W(-1);
    for (let g = 0; g <= 20000; g++) { const w = W(g); if (w !== prev) { out[w] = g; prev = w; } }
    GRENZ = { a: out.normal || 25, b: out.wohlhabend || 160, c: out.reich || 420 }; return GRENZ;
  }
  const CLS = window.WOHL ? ['reich', 'wohlhabend', 'normal', 'knapp', 'arm'] : ['reich', 'wohlhabend', 'normal', 'arm'], CCOL = { reich: '#c9962a', wohlhabend: '#4f9a4a', normal: '#5a7fb0', arm: '#b8553a', kind: '#9a8a72' };   // WOHL: 5 Klassen
  if (window.WOHL) for (const k of WOHL.KLASSEN) CCOL[k.id] = k.col;
  const isKid = p => p.role === 'schueler' || (p.age || 30) < 18;
  const clsOf = p => isKid(p) ? 'kind' : (() => { try { return SIM.wealthOf(p); } catch (e) { return 'normal'; } })();
  const nkC = new WeakMap(); function nk(p) { const k = p.first + '|' + p.last; let e = nkC.get(p); if (!e || e[0] !== k) { e = [k, norm(pName(p))]; nkC.set(p, e); } return e[1]; }
  const pName = p => { try { return PEOPLE.name(p); } catch (e) { return (p.first || '') + ' ' + (p.last || ''); } };
  const portC = new Map();
  // Porträts werden nach und nach gezeichnet (max. ~6 ms pro Bild-Frame), damit die Liste sofort da ist und nichts ruckelt
  const portQ = []; let portRaf = 0;
  const portKey = p => p.id + ':' + (p.age < 18 ? 'k' : p.age >= 63 ? 'a' : 'e');
  function portUrl(p) { const k = portKey(p); if (portC.has(k)) return portC.get(k); if (!portQ.includes(p)) portQ.push(p); if (!portRaf) portRaf = requestAnimationFrame(portWork); return null; }
  function portWork() {
    portRaf = 0; const t0 = performance.now(), L2 = $('fi-list');
    while (portQ.length && performance.now() - t0 < 6) {
      const p = portQ.shift(), k = portKey(p); if (portC.has(k)) continue;
      let u = ''; try { const c = PEOPLEART.portrait(PEOPLE.lookNow(p), 'neutral', 48, { age: p.age, sex: p.sex }); u = c.toDataURL(); } catch (e) { u = ''; }
      if (portC.size > 600) portC.clear(); portC.set(k, u);
      if (L2 && u) { const sp = L2.querySelector('.fi-p[data-pid="' + p.id + '"] .pp'); if (sp && !sp.firstChild) { const im = new Image(); im.src = u; im.alt = ''; sp.appendChild(im); } }
    }
    if (portQ.length && card && mode === 'bew') portRaf = requestAnimationFrame(portWork); else portQ.length = 0;
  }
  function jobOf(p, bm) {
    if (p.main && p.first === 'Rosie') return (window.K3FIN && K3FIN.rosieJob()) /* K3-P7 */ || tr('mayor'); if (isKid(p)) return tr('schule'); if (p.role === 'rentner') return tr('rente');
    const j = p.job && bm.get(p.job); return j ? bName(j) : tr('ohneJ');
  }
  function plist() {
    const S = G.S, q = norm(pquery).trim(), all = [], cnt = { reich: 0, wohlhabend: 0, normal: 0, knapp: 0, arm: 0, kind: 0 }; let sum = 0, nA = 0, sumF = 0, nF = 0;
    for (const p of S.people) {
      const c = clsOf(p); cnt[c]++; if (c !== 'kind') { sum += p.geld || 0; nA++; }
      if (pchip !== 'all' && c !== pchip) continue;
      if (fOn() && !fPass(p, c)) continue;   // 28-FILTER
      if (q && !nk(p).includes(q) && !(window.GRUPPEN && GRUPPEN.hit(p, q))) continue;   // GRUPPE: Gruppenname als Suchwort
      all.push({ p, c }); if (c !== 'kind') { sumF += p.geld || 0; nF++; }   // WOHL: Ø passend zum Filter
    }
    const col = coll();
    if (psort === 'name') all.sort((a, b) => col.compare(a.p.last + ' ' + a.p.first, b.p.last + ' ' + b.p.first));
    else if (psort === 'alter') all.sort((a, b) => (b.p.age || 0) - (a.p.age || 0) || a.p.id - b.p.id);
    else if (psort === 'ort') { const ok = new Map(); for (const o of all) ok.set(o, ortKey(o.p)); all.sort((a, b) => { const x = ok.get(a), y = ok.get(b); return x.r - y.r || col.compare(x.key, y.key) || x.h - y.h || (b.p.geld || 0) - (a.p.geld || 0) || a.p.id - b.p.id; }); }   // WOHL: nach Wohnort
    else all.sort((a, b) => (b.p.geld || 0) - (a.p.geld || 0) || a.p.id - b.p.id);
    return { all, cnt, avg: nF ? sumF / nF : nA ? sum / nA : 0, nF, nAll: S.people.length };
  }
  // WOHL: Wohnort-Gruppen (Viertel, sonst „ohne Viertel“) mit Kopfzeile: Anzahl, Ø Erspartes, Farbbalken der Klassen
  function ortKey(p) { const vn = p.home ? vName(p.home) : ''; return vn ? { key: vn, r: 0, h: p.home || 0 } : { key: p.home ? tr('ohneV') : tr('ohneW'), r: p.home ? 1 : 2, h: p.home || 0 }; }
  function ortHead(e) {
    const seg = ['arm', 'knapp', 'normal', 'wohlhabend', 'reich'].filter(k => e.cnt[k]).map(k => '<i style="flex:' + e.cnt[k] + ';background:' + CCOL[k] + '"></i>').join('');
    return '<h4 class="fi-ort"><span><b>' + esc(e.name) + '</b><small>' + esc(tr(e.n === 1 ? 'oZ1' : 'oZ', { n: fmt(e.n), g: fmt(e.avg) })) + '</small></span>' + (seg ? '<span class="fi-obar">' + seg + '</span>' : '') + '</h4>';
  }
  function hilfeGrund(p) { try { if (p.sozial) return tr0('wl_hg_sozial'); const h = WOHL.hilfe(p, SIM.wctx(p)); if (h && h.art !== 'job') return tr0('wl_hg_' + h.art); return ''; } catch (e) { return ''; } }   // „sucht Arbeit“ steht schon in der Zeile
  const gStr = v => (Math.round(v) < 0 ? '\u2212' : '') + fmt(Math.abs(v));   // echter Kontostand, Minus mit echtem Minuszeichen
  const tr0 = k => { const I = window.I18N || {}; return (I[L()] || {})[k] || (I.de || {})[k] || ''; };
  function prowHtml(o, bm) {
    const p = o.p, h = p.home && bm.get(p.home), vn = h ? vName(h.id) : '';
    const u = portUrl(p), sel = p.id === pselId;   // u = null: Bild kommt gleich nach
    return '<div role="button" tabindex="0" class="fi-r fi-p' + (sel ? ' sel' : '') + '" data-pid="' + p.id + '"><span class="pic pp">' + (u ? '<img src="' + u + '" alt="">' : '') + '</span><b>' + esc(pName(p)) + '</b>'
      + '<small>' + esc(tr('alt', { n: Math.floor(p.age || 0) }) + ' · ' + jobOf(p, bm)) + '</small><small>' + esc(h ? tr('wohnt', { h: bName(h) + (vn ? ' · ' + vn : '') }) : tr('ohneW')) + '</small>'
      + '<span class="inc"><span class="wc" style="background:' + CCOL[o.c] + '">' + esc(tr(o.c)) + '</span>' + (o.c !== 'kind' || (p.geld || 0) >= 1 ? '<span' + ((p.geld || 0) < 0 ? ' class="neg"' : '') + '>' + gStr(o.c === 'kind' ? Math.max(0, p.geld || 0) : p.geld || 0) + '\u00a0G</span>' : '') + (o.c === 'arm' && window.WOHL ? (g => g ? '<em>' + esc(g) + '</em>' : '')(hilfeGrund(p)) : '') + (sel ? '<button class="go" data-akte="' + p.id + '">' + esc(tr('akte')) + ' ›</button>' : '') + '</span></div>';
  }
  // ---------- 28-FILTER: Mehrfach-Filter + „Warum?“-Auswertung (Gründe aus der echten Spiel-Logik in sim.js/familie.js) ----------
  const FK = ['rolle', 'wohl', 'wart', 'sit', 'arb', 'zuf', 'viertel'];
  const fOn = () => pf.amin != null || pf.amax != null || FK.some(k => pf[k].length);
  const fN = () => (pf.amin != null || pf.amax != null ? 1 : 0) + FK.reduce((s, k) => s + pf[k].length, 0);
  const ROLLEN = ['kind', 'schueler', 'jung', 'erw', 'rentner'], ZUF = ['super', 'gut', 'ok', 'mies', 'schlimm'], SITS = ['super', 'passt', 'eng', 'not', 'ohne'];
  const rolleOf = p => { const a = p.age || 0; return p.role === 'rentner' ? 'rentner' : p.role === 'schueler' || a < 18 ? (a < 6 ? 'kind' : 'schueler') : a < 30 ? 'jung' : 'erw'; };
  const zufOf = p => { const m = p.mood || 0; return m > 3.5 ? 'super' : m > 0.3 ? 'gut' : m > -3.2 ? 'ok' : m > -5 ? 'mies' : 'schlimm'; };   // gleiche Grenzen wie sim.js inspect (moodKey)
  let fbm = null, fbmT = 0; const fBm = () => { const n = performance.now(); if (!fbm || n - fbmT > 1000) { fbmT = n; fbm = new Map(G.S.b.map(b => [b.id, b])); } return fbm; };
  const sitC = new WeakMap(); let sitGen = 0, sitT = 0;
  function sitOf(p) { const n = performance.now(); if (n - sitT > 2000) { sitT = n; sitGen++; } const e = sitC.get(p); if (e && e[0] === sitGen) return e[1]; let r = 'passt'; try { const w = SIM.wohnSit(p); r = w.why === 's_ws_ohne' ? 'ohne' : w.id; } catch (er) { /* egal */ } sitC.set(p, [sitGen, r]); return r; }
  function arbOf(p) { if (p.main && p.first === 'Rosie' && !p.job) return 'amt'; if (isKid(p)) return 'schule'; if (p.role === 'rentner') return 'rente'; const j = p.job && fBm().get(p.job); return j ? 'j:' + j.t : 'ohne'; }
  const wartOf = p => { const h = p.home && fBm().get(p.home); return h ? h.t : 'ohne'; };
  const viertelOf = p => (p.home && vName(p.home)) || '';
  const fVal = { rolle: rolleOf, wohl: (p, c) => c, wart: wartOf, sit: sitOf, arb: arbOf, zuf: zufOf, viertel: viertelOf };
  function fPass(p, c, skip) {
    const a = Math.floor(p.age || 0); if (skip !== 'alter' && ((pf.amin != null && a < pf.amin) || (pf.amax != null && a > pf.amax))) return false;
    for (const k of FK) if (k !== skip && pf[k].length && !pf[k].includes(fVal[k](p, c))) return false; return true;
  }
  const tI = (k, d) => tr0(k) || d || k;
  function fLabel(k, v) {
    if (k === 'rolle') return tr('r_' + v); if (k === 'wohl') return tr(v); if (k === 'zuf') return tI('s_mood_' + v, v); if (k === 'sit') return tI('s_ws_' + v, v);
    if (k === 'wart') return v === 'ohne' ? tr('ohneW') : typeName(v); if (k === 'viertel') return v || tr('ohneV');
    if (k === 'arb') return v.slice(0, 2) === 'j:' ? typeName(v.slice(2)) : tr('a_' + v); return v;
  }
  function ageLabel() { const a = pf.amin, b = pf.amax; return a != null && b != null ? (a === b ? tr('fAge1', { a }) : tr('fAge2', { a, b })) : a != null ? tr('fAgeA', { a }) : tr('fAgeB', { b }); }
  function factHtml() {   // aktive Filter als kleine Chips (einzeln entfernbar)
    let h = ''; if (pf.amin != null || pf.amax != null) h += '<button data-frm="alter" aria-label="' + esc(tr('fRm', { x: ageLabel() })) + '">' + esc(ageLabel()) + '<b>✕</b></button>';
    for (const k of FK) for (const v of pf[k]) h += '<button data-frm="' + k + '" data-fv="' + esc(v) + '" aria-label="' + esc(tr('fRm', { x: fLabel(k, v) })) + '">' + esc(fLabel(k, v)) + '<b>✕</b></button>';
    return h;
  }
  function syncFrow() {
    if (!card) return; const fb = card.querySelector('[data-fopen]'), wb = card.querySelector('[data-wopen]'), fa = card.querySelector('.fi-fact'), n = fN();
    const t1 = n ? tr('fBtnN', { n }) : tr('fBtn'); if (fb.textContent !== t1) fb.textContent = t1; fb.classList.toggle('on', pview === 'filter'); wb.classList.toggle('on', pview === 'warum');
    const h = factHtml(); if (fa.innerHTML !== h) fa.innerHTML = h;
  }
  // Filter-Fenster (statt der Liste, damit nichts überlappt): je Gruppe Knöpfe mit Anzahl (Anzahl berücksichtigt die anderen Filter)
  function filterHtml(total) {
    const ppl = G.S.people, cls = new Map(ppl.map(p => [p, clsOf(p)])), grp = {};
    for (const k of FK) { const m = new Map(); for (const p of ppl) { if (!fPass(p, cls.get(p), k)) continue; const v = fVal[k](p, cls.get(p)); m.set(v, (m.get(v) || 0) + 1); } grp[k] = m; }
    const col = coll(), sec = (k, fixed) => {
      const m = grp[k]; let vals = fixed ? fixed.filter(v => m.get(v) || pf[k].includes(v)) : [...new Set([...m.keys(), ...pf[k]])].sort((a, b) => (m.get(b) || 0) - (m.get(a) || 0) || col.compare(fLabel(k, a), fLabel(k, b)));
      if (!vals.length) return '';
      return '<div class="fi-fs"><h5>' + esc(tr({ rolle: 'fRolle', wohl: 'fWohl', wart: 'fWart', sit: 'fSit', arb: 'fArb', zuf: 'fZuf', viertel: 'fViertel' }[k])) + '</h5><div class="fi-fw">' + vals.map(v => '<button data-fk="' + k + '" data-fv="' + esc(v) + '"' + (pf[k].includes(v) ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + (k === 'wohl' ? '<i style="display:inline-block;width:9px;height:9px;margin-right:5px;border:2px solid #3a2410;border-radius:50%;background:' + CCOL[v] + '"></i>' : '') + esc(fLabel(k, v)) + '<em>' + fmt(m.get(v) || 0) + '</em></button>').join('') + '</div></div>';
    };
    return '<div class="fi-fbar"><button data-fback="1">' + esc(tr('fBack', { n: fmt(total) })) + '</button>' + (fOn() ? '<button data-freset="1">' + esc(tr('fReset')) + '</button>' : '') + '</div>'
      + '<div class="fi-fs"><h5>' + esc(tr('fAlter')) + '</h5><div class="fi-age"><label>' + esc(tr('fVon')) + ' <input data-age="amin" type="number" inputmode="numeric" min="0" max="110" value="' + (pf.amin != null ? pf.amin : '') + '"></label><label>' + esc(tr('fBis')) + ' <input data-age="amax" type="number" inputmode="numeric" min="0" max="110" value="' + (pf.amax != null ? pf.amax : '') + '"></label></div></div>'
      + sec('rolle', ROLLEN) + sec('wohl', ['kind'].concat(CLS.slice().reverse())) + sec('wart') + sec('sit', SITS) + sec('arb') + sec('zuf', ZUF) + sec('viertel');
  }
  // ---------- „Warum?“: Auswertung der gefilterten Gruppe ----------
  function warumHtml(all) {
    const ppl = all.map(o => o.p), n = ppl.length; let h = '<div class="fi-fbar"><button data-fback="1">' + esc(tr('fBack', { n: fmt(n) })) + '</button></div><p class="fi-wt">' + esc(n === 1 ? tr('wT1') : tr('wT', { n: fmt(n) })) + '</p>';
    if (!n) return h + '<p class="fi-msg">' + esc(tr('wLeer')) + '</p>';
    const S = G.S, byId = new Map(S.people.map(p => [p.id, p])), bm = fBm(), unitN = new Map(), hhN = new Map();
    for (const p of S.people) { if (!p.home) continue; const k = p.home + ':' + (p.unit || 0); unitN.set(k, (unitN.get(k) || 0) + 1); const k2 = k + ':' + p.hh; hhN.set(k2, (hhN.get(k2) || 0) + 1); }
    const hhSize = p => p.home ? hhN.get(p.home + ':' + (p.unit || 0) + ':' + p.hh) || 1 : 1;
    const withParents = p => !!(p.fam && p.fam.el && p.fam.el.some(id => { const o = byId.get(id); return o && o.home === p.home && o.hh === p.hh; }));   // = familie.js withParents
    const rows = (cnt, keyP, tot) => Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(k => '<b class="' + (k === 'drin' || k === 'kann' ? 'g' : '') + '">' + esc(tr('wNof', { a: fmt(cnt[k]), b: fmt(tot) })) + '</b><span>' + esc(tr(keyP + k)) + '</span>').join('');
    const heim = t => { const hs = S.b.filter(b => b.t === t && !b.closed); let f = 0, c = 0; for (const b of hs) { const d = D(b), u = d.units || 1; c += u; for (let i = 0; i < u; i++) if (!unitN.get(b.id + ':' + i)) f++; } return { hs, f, c }; };
    const afford = (p, hs) => { const b = hs[0]; if (!b) return true; try { return G.canAfford([p], b); } catch (e) { return true; } };
    const jung = ppl.filter(p => (p.age || 0) < 30).length, alt = ppl.filter(p => (p.age || 0) >= 58 || p.role === 'rentner').length;
    if (jung * 2 >= n) {   // Studentenheim: sim.js wantsHome (zg jugend: alle unter 30, keine Schüler), Plätze je 1 Person, familie.js Auszug ab 19, moveDay nur bei schlechter Wohnung
      const H = heim('studentenheim'), cnt = {};
      for (const p of ppl) { const a = p.age || 0, hb = p.home && bm.get(p.home); let k;
        if (hb && hb.t === 'studentenheim') k = 'drin'; else if (p.role === 'schueler' || a < 18) k = 'schueler'; else if (a >= 30 || p.role === 'rentner') k = 'alt';
        else if (!H.hs.length) k = 'kein'; else { let el = null; try { el = G.studLive(p); } catch (e) { el = withParents(p) ? 1 : null; }   // 28-AUSZUG: gleiche Prüfung wie sim.js studAuszugDay
          if (el) { const m = H.hs.reduce((x, b) => { try { return Math.max(x, G.studMiete(p, b)); } catch (e) { return 1; } }, 0); k = !H.f ? 'voll' : !m ? 'teuer' : el.art === 'knapp' ? (m === 2 ? 'knappS' : 'knapp') : m === 2 ? 'elternS' : 'eltern'; }
          else if (hhSize(p) > 1) k = 'hh'; else if (!H.f) k = 'voll'; else k = 'gut'; }
        cnt[k] = (cnt[k] || 0) + 1; }
      let nah = -1; try { for (const b of H.hs) nah = Math.max(nah, G.studNah(b)); } catch (e) { /* egal */ }   // 28-AUSZUG
      h += '<div class="fi-wb"><h5>' + esc(tr('wStud')) + '</h5><p>' + esc(H.hs.length ? tr('wHeimS', { h: H.hs.length, f: H.f, c: H.c }) + (nah >= 0 ? ' · ' + tr(nah >= 0.6 ? 'wNah2' : nah > 0.2 ? 'wNah1' : 'wNah0') : '') : tr('wKeinS')) + '</p><div class="fi-wr">' + rows(cnt, 'ws_', n) + '</div></div>';
    }
    if (alt * 2 >= n) {   // Seniorenheim: wantsHome (zg rentner: alle Rentner oder 58+), familie.js toChildren (78+, allein, 40 % am Geburtstag)
      const H = heim('seniorenheim'), cnt = {};
      for (const p of ppl) { const a = p.age || 0, hb = p.home && bm.get(p.home); let k;
        if (hb && hb.t === 'seniorenheim') k = 'drin'; else if (a < 58 && p.role !== 'rentner') k = 'jung'; else if (!H.hs.length) k = 'kein'; else if (hhSize(p) > 2) k = 'hh'; else if (!H.f) k = 'voll'; else if (!afford(p, H.hs)) k = 'teuer'; else if (a >= 78 && hhSize(p) === 1) k = 'kann'; else k = 'bleibt';
        cnt[k] = (cnt[k] || 0) + 1; }
      h += '<div class="fi-wb"><h5>' + esc(tr('wSen')) + '</h5><p>' + esc(H.hs.length ? tr('wHeimN', { h: H.hs.length, f: H.f, c: H.c }) : tr('wKeinN')) + '</p><div class="fi-wr">' + rows(cnt, 'wn_', n) + '</div></div>';
    }
    {   // Wohnsituation: sim.js wohnSit (gleiche Stufe + Grund wie in der Akte)
      const cnt = {}; for (const p of ppl) { let w; try { w = SIM.wohnSit(p); } catch (e) { continue; } const id = w.why === 's_ws_ohne' ? 'ohne' : w.id, k = id + '|' + w.why; cnt[k] = (cnt[k] || 0) + 1; }
      const ks = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 6);
      h += '<div class="fi-wb"><h5>' + esc(tr('wSit')) + '</h5><div class="fi-wr">' + ks.map(k => { const [id, why] = k.split('|'); return '<b class="' + (id === 'super' || id === 'passt' ? 'g' : id === 'eng' ? 'm' : '') + '">' + esc(tr('wNof', { a: fmt(cnt[k]), b: fmt(n) })) + '</b><span>' + esc(tI('s_ws_' + id, id) + (id === 'ohne' ? '' : ': ' + tI(why, ''))) + '</span>'; }).join('') + '</div></div>';
    }
    {   // Arbeit: Erwachsene ohne Stelle + freie Stellen (Gebäude mit Personal-Bedarf, offen, nicht leer)
      const erw = ppl.filter(p => p.role === 'erwachsen' && (p.age || 0) >= 18 && !(p.main && p.first === 'Rosie')), ohne = erw.filter(p => !p.job || !bm.get(p.job)).length;
      let frei = 0; if (ohne) { const st = new Map(); for (const p of S.people) if (p.job) st.set(p.job, (st.get(p.job) || 0) + 1); for (const b of S.b) { const d = D(b); if (!d.jobs || b.closed || b.betrieb === 'leer' || b.betrieb === 'pacht') continue; frei += Math.max(0, d.jobs - (st.get(b.id) || 0)); } }
      h += '<div class="fi-wb"><h5>' + esc(tr('wArb')) + '</h5><p>' + esc(!erw.length ? tr('wArbK') : ohne ? tr('wArbL', { n: fmt(ohne), f: fmt(frei) }) : tr('wArb0')) + '</p></div>';
    }
    {   // 28-FAMILIE: ohne Familie im Ort (keine Eltern, Kinder, Partner im Ort) + Minderjährige ohne Erwachsenen in der Wohnung
      const live = id => byId.has(id), ohne = ppl.filter(p => !p.main && !(p.fam && ((p.fam.el || []).some(live) || (p.fam.ki || []).some(live) || (p.fam.pa && live(p.fam.pa))))).length;
      let al = 0; try { al = ppl.filter(p => G.famAlone(p)).length; } catch (e) { /* egal */ }
      h += '<div class="fi-wb"><h5>' + esc(tr('wFam')) + '</h5><p>' + esc(ohne ? tr('wFamL', { n: fmt(ohne), b: fmt(n) }) : tr('wFam0')) + (al ? ' · ' + esc(tr('wFamK', { n: fmt(al) })) : '') + '</p></div>';
    }
    {   // Zufriedenheit: Laune wie in der Akte, Gründe aus p.why (s_why_*)
      const mies = ppl.filter(p => { const z = zufOf(p); return z === 'mies' || z === 'schlimm'; }), wc = {};
      for (const p of mies) for (const k of new Set((p.why || []).map(w => w.k))) wc[k] = (wc[k] || 0) + 1;
      const top = Object.keys(wc).sort((a, b) => wc[b] - wc[a]).slice(0, 3).map(k => tI('s_why_' + k, k) + ' (' + wc[k] + ')');
      h += '<div class="fi-wb"><h5>' + esc(tr('wZuf')) + '</h5><p>' + esc(mies.length ? tr('wZufL', { n: fmt(mies.length) }) + (top.length ? ' · ' + tr('wGrund', { g: top.join(', ') }) : '') : tr('wZuf0')) + '</p></div>';
    }
    return h;
  }
  function renderP(force) {
    if (pview !== 'list' && !force) return;   // 28-FILTER: Filter-/Warum-Ansicht nur auf Anstoß neu (Eingaben behalten den Fokus)
    const { all, cnt, avg, nAll } = plist(), bm = new Map(G.S.b.map(b => [b.id, b])), g = grenzen();
    syncFrow();
    { const sp = card.querySelector('.fi-sum span'), h = '<b>' + esc(all.length !== nAll ? tr('pSumF', { n: fmt(all.length), m: fmt(nAll) }) : all.length === 1 ? tr('pSum1') : tr('pSum', { n: fmt(all.length) })) + '</b><small>' + esc(tr('pAvgK', { g: gStr(avg) })) + '</small>'; if (sp.innerHTML !== h) sp.innerHTML = h; }   // WOHL: zweizeilig, Ø passend zum Filter
    const pcOn = pf.wohl.length === 1 ? pf.wohl[0] : pf.wohl.length ? '' : 'all';   // 28-FILTER: Klassen-Chips = Schnellwahl für den Wohlstand-Filter
    for (const b of card.querySelectorAll('.fi-pchips button')) { b.classList.toggle('on', b.dataset.pc === pcOn); const n = b.dataset.pc === 'all' ? G.S.people.length : cnt[b.dataset.pc]; const sp = b.querySelector('em'); if (sp && sp.textContent !== fmt(n)) sp.textContent = fmt(n); }
    for (const b of card.querySelectorAll('.fi-psort button')) b.classList.toggle('on', b.dataset.s === psort);
    if (pview !== 'list') { const html = pview === 'filter' ? filterHtml(all.length) : warumHtml(all), ls = $('fi-list'); if (html !== lastHtml || force) { const st = ls.scrollTop, ae = document.activeElement, ak = ae && ae.dataset && ae.dataset.age; ls.innerHTML = html; ls.scrollTop = st; lastHtml = html; if (ak) { const i = ls.querySelector('[data-age="' + ak + '"]'); if (i) { i.focus(); try { const v = i.value.length; i.setSelectionRange && i.type !== 'number' && i.setSelectionRange(v, v); } catch (e) { /* egal */ } } } } return; }   // 28-FILTER
    const shown = all.slice(0, plimit);
    portQ.length = 0;   // WOHL: alte Warteschlange (z. B. „Alle“) verwerfen – sichtbare Zeilen bekommen ihr Bild zuerst (nach Filterwechsel)
    let html = (window.GRUPPEN ? GRUPPEN.finderHint(norm(pquery).trim()) : '') + '<p class="fi-note">' + esc(g.d != null ? tr('pGr4', { a: fmt(g.a), b: fmt(g.b), c: fmt(g.c), d: fmt(g.d) }) : tr('pGr',   // GRUPPE: Gruppen-Vorschläge · WOHL: 4 Grenzen
       { a: fmt(g.a), b: fmt(g.b), c: fmt(g.c) })) + '</p>';
    if (psort === 'ort' && window.WOHL && all.length) {   // WOHL: Kopfzeile je Wohnort
      const grp = new Map(); for (const o of all) { const k = ortKey(o.p); let e = grp.get(k.key); if (!e) { e = { name: k.key, n: 0, sum: 0, cnt: { arm: 0, knapp: 0, normal: 0, wohlhabend: 0, reich: 0 } }; grp.set(k.key, e); } if (o.c !== 'kind') { e.n++; e.sum += o.p.geld || 0; e.cnt[o.c] = (e.cnt[o.c] || 0) + 1; } }
      for (const e of grp.values()) e.avg = e.n ? e.sum / e.n : 0;
      let last = null; html += shown.map(o => { const k = ortKey(o.p).key; const hd = k !== last ? ortHead(grp.get(k)) : ''; last = k; return hd + prowHtml(o, bm); }).join('');
    } else
    html += all.length ? shown.map(o => prowHtml(o, bm)).join('') : '<p class="fi-msg">' + esc(tr('noneP')) + '</p>';
    if (all.length > plimit) html += '<button class="fi-more" data-more="1">' + esc(tr('mehr', { n: fmt(all.length - plimit) })) + '</button>';
    const sig = html.replace(/<img src="data:[^"]*" alt="">/g, '');
    if (sig !== lastHtml || force) { const ls = $('fi-list'), st = ls.scrollTop; ls.innerHTML = html; ls.scrollTop = st; lastHtml = sig; }
  }
  let fAgeT = 0;
  function setView(v) { pview = v; lastHtml = ''; if (card) { render(true); $('fi-list').scrollTop = 0; } }   // 28-FILTER
  function setMode(m) {
    if (m === 'fir' && !firOffen()) m = 'geb';   /* 31-WUNSCH2 */
    mode = m; LSs('fogwick_fimode', m); if (!card) return; card.classList.toggle('m-bew', m === 'bew'); card.classList.toggle('m-fir', m === 'fir'); firLock();
    for (const b of card.querySelectorAll('.fi-tabs button')) b.setAttribute('aria-selected', b.dataset.m === m);
    const q = $('fiq'); q.value = m === 'bew' ? pquery : m === 'fir' ? fquery : query; q.placeholder = tr(m === 'bew' ? 'phP' : m === 'fir' ? 'phF' : 'ph');
    card.querySelector('.fi-tip').textContent = tr(m === 'bew' ? 'tipP' : m === 'fir' ? 'fTip' : 'tip'); lastHtml = ''; render(true); $('fi-list').scrollTop = 0;
  }
  function personTarget(p) {
    const B = id => G.S.b.find(x => x.id === id);
    if (p.st === 'in' && p.loc) { const b = B(p.loc); if (b) return { b }; }
    if (p.st === 'away' || p.st === 'in') { const b = B(p.home); if (b) return { b }; }
    return { wx: p.x, wy: p.y };
  }
  function pickP(id) {
    const p = G.S.people.find(x => x.id === id); if (!p) return;
    if (pselId === id) { close(); try { ui.close(); } catch (e) { /* egal */ } setTimeout(() => { try { ui.file(p); } catch (e) { console.error(e); } }, 40); return; }
    pselId = id; try { $('fiq').blur(); } catch (e) { /* egal */ } render(true);
    const t = personTarget(p); setTimeout(() => { flyTo(t.b || t); mark = { p, t0: performance.now() }; overlay(); }, 30);
    try { window.SND && SND.play && SND.play('klick'); } catch (e) { /* egal */ }
  }

  // ---------- Kamera + Markierung ----------
  let mark = null, flyRaf = 0;
  function freeCenter() {
    const W = innerWidth, H = innerHeight, r = card ? card.getBoundingClientRect() : null, top = 52;
    if (!r) return [W / 2, H / 2];
    if (r.width > W * 0.8) return [W / 2, (top + r.top) / 2];          // Panel unten
    if (r.left > W * 0.3) return [r.left / 2, (top + H) / 2];          // Panel rechts
    return [(r.right + W) / 2, (top + H) / 2];                          // Panel links
  }
  const ZNEAR = 2.2;
  function flyTo(b) {
    let cx, cy; if (b.wx != null) { cx = b.wx; cy = b.wy + 3; } else { const d = D(b); cx = (b.x + (d.w || 1) / 2) * 16; cy = (b.y + (d.h || 1) / 2) * 16; }
    // zu weit heraus? erst sanft heranzoomen (einmal), dann fliegen, wenn der Zoom steht
    let z0 = 9; try { z0 = G.zoomScale; } catch (e) { /* egal */ }
    if (z0 < ZNEAR * 0.8 && !flyTo.zoomed) { const n = Math.min(8, Math.ceil(Math.log(ZNEAR / z0) / Math.log(1.3))); try { G.zoom(n); } catch (e) { /* egal */ } flyTo.zoomed = 1; let last = -1, t0 = performance.now();
      const wait = () => { let z = 0; try { z = G.zoomScale; } catch (e) { /* egal */ } if ((Math.abs(z - last) < 0.002 && performance.now() - t0 > 120) || performance.now() - t0 > 900) { flyTo(b); flyTo.zoomed = 0; return; } last = z; requestAnimationFrame(wait); }; requestAnimationFrame(wait); return; }
    let from; try { from = G.cine.get(); } catch (e) { from = null; }
    // Ziel ausrechnen: erst mittig, dann so verschieben, dass das Gebäude in der Mitte der freien Fläche sitzt
    G.focus(cx, cy); const p0 = G.clientOf(cx, cy, 0), p1 = G.clientOf(cx + 1, cy + 1, 0), s = Math.max(0.01, p1[1] - p0[1]);
    const [tx, ty] = freeCenter(), dsx = -(tx - p0[0]) / s, dsy = -(ty - p0[1]) / s, qx = cx + dsy + dsx / 2, qy = cy + dsy - dsx / 2;
    cancelAnimationFrame(flyRaf);
    if (!from || matchMedia('(prefers-reduced-motion:reduce)').matches) { G.focus(qx, qy); return; }
    const t0 = performance.now(), D0 = 420, fx = from.x, fy = from.y;
    G.focus(fx, fy);
    const step = () => { const k = Math.min(1, (performance.now() - t0) / D0), e = 1 - Math.pow(1 - k, 3); try { G.focus(fx + (qx - fx) * e, fy + (qy - fy) * e); } catch (er) { return; } if (k < 1) flyRaf = requestAnimationFrame(step); };
    flyRaf = requestAnimationFrame(step);
  }
  // Eine Zeichen-Schleife für Markierung + Welt-Stecknadeln; läuft nur, solange es etwas zu zeichnen gibt
  let ovRaf = 0;
  function markB(b) { mark = { b, t0: performance.now() }; overlay(); }
  // 49: „Wohnung“ in der Akte: hinfliegen, Haus einrahmen, blauer Pfeil mit Namen darüber (ca. 9 s). Tipp auf das Schild = hineinschauen.
  let hierEl = null, hierRaf = 0;
  function hierWeg() { cancelAnimationFrame(hierRaf); if (hierEl) hierEl.remove(); hierEl = null; }
  function hier(b, text, knopf, run) { hierWeg(); flyTo(b); markB(b); const d = D(b), cx = (b.x + (d.w || 1) / 2) * 16, cy = (b.y + (d.h || 1) / 2) * 16, t0 = performance.now();
    if (!$('fi-hier-st')) { const st = document.createElement('style'); st.id = 'fi-hier-st'; st.textContent = '.fi-hier{position:fixed;z-index:7;left:0;top:0;padding:7px 12px 8px;border:3px solid #17406b;border-radius:10px;background:linear-gradient(#4da3ec,#2673c0);color:#fff;font:17px/1.15 Px,monospace;text-align:center;cursor:pointer;min-height:44px;max-width:min(240px,70vw);box-shadow:0 3px 0 #0e2a48,inset 0 2px 0 #8cc8ff;transition:opacity .3s}.fi-hier small{display:block;font-size:14px;color:#dcefff}.fi-hier i{position:absolute;left:50%;top:100%;width:28px;height:26px;margin-left:-14px;background:linear-gradient(90deg,transparent 0 4px,transparent 4px);pointer-events:none;animation:fihi .8s ease-in-out infinite}.fi-hier i svg{display:block;width:28px;height:26px}@keyframes fihi{50%{transform:translateY(6px)}}'; document.head.appendChild(st); }
    const e = hierEl = document.createElement('button'); e.type = 'button'; e.className = 'fi-hier'; const sp = document.createElement('span'); sp.textContent = text; const sm = document.createElement('small'); sm.textContent = knopf; e.append(sp, sm); e.insertAdjacentHTML('beforeend', '<i><svg viewBox="0 0 14 13" shape-rendering="crispEdges"><path d="M4 0h6v5h4v2h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-2h4z" fill="#17406b"/><path d="M5 0h4v6h3v1h-2v2h-2v2h-2v-2h-2v-2h-2v-1h3z" fill="#4da3ec"/></svg></i>');
    e.addEventListener('pointerdown', ev => ev.stopPropagation()); e.onclick = ev => { ev.stopPropagation(); hierWeg(); run(); }; document.body.appendChild(e);
    let hoch = 30 + (d.h || 1) * 6; try { const sp2 = window.WART && WART.model && WART.model(b.t, b.v || 0); if (sp2 && sp2.ay) hoch = Math.max(hoch, sp2.ay - ((d.w || 1) + (d.h || 1)) * 4); } catch (er) { /* egal */ }
    const lauf = () => { if (hierEl !== e) return; const al = performance.now() - t0; if (al > 9000 || !G.S || !G.S.b.includes(b) || (window.ui && ui.open)) return hierWeg(); let p = null; try { p = G.clientOf(cx, cy, hoch); } catch (er) { /* egal */ } if (p) { const w = e.offsetWidth, h = e.offsetHeight; e.style.transform = 'translate(' + Math.round(Math.max(6, Math.min(innerWidth - w - 6, p[0] - w / 2))) + 'px,' + Math.round(Math.max(60, p[1] - h - 30)) + 'px)'; } if (al > 8600) e.style.opacity = 0; hierRaf = requestAnimationFrame(lauf); }; lauf(); }
  function overlay() { if (!ovRaf) ovRaf = requestAnimationFrame(drawOv); }
  function drawOv() {
    ovRaf = 0; if (!window.G || !G.S) return;
    let cv = $('fi-mark'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'fi-mark'; const gm = $('game'); if (gm) gm.after(cv); else document.body.prepend(cv); }   // direkt nach der Spielfläche: liegt unter allen Anzeigen
    const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.imageSmoothingEnabled = false;
    const now = performance.now(); let more = false;
    if (mark && mark.p) {   // Person: Pfeil folgt ihr; ist sie drinnen, wird ihr Gebäude markiert
      const p = mark.p, age = (now - mark.t0) / 1000, keep = card && mode === 'bew' && p.id === pselId;
      if (!G.S.people.includes(p) || (!keep && age > 3.2)) mark = null;
      else { const t = personTarget(p); mark.b = t.b || null; mark.pt = t.b ? null : [p.x, p.y - 3, (p.z || 0)]; mark.keep = keep; }
    }
    if (mark && !mark.p && !G.S.b.includes(mark.b)) mark = null;
    if (mark) {
      const age = (now - mark.t0) / 1000, keep = mark.p ? mark.keep : card && mark.b && mark.b.id === selId;
      if (!keep && age > 3.2) mark = null;
      else {
        more = true; const fade = keep ? (age < 3.2 ? 1 : 0.55) : Math.min(1, (3.2 - age) / 0.6), pulse = 0.65 + 0.35 * Math.sin(age * 7);
        const b = mark.b || { x: mark.pt[0] / 16 - 0.45, y: mark.pt[1] / 16 - 0.45 }, d = mark.b ? D(b) : { w: 0.9, h: 0.9 }, w = d.w || 1, h = d.h || 1, C = [[b.x, b.y], [b.x + w, b.y], [b.x + w, b.y + h], [b.x, b.y + h]].map(([a, c]) => G.clientOf(a * 16, c * 16, 0));
        x.lineJoin = 'miter'; x.beginPath(); C.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath();
        x.globalAlpha = fade * 0.18 * pulse; x.fillStyle = '#f6c843'; x.fill();
        x.globalAlpha = fade * 0.9; x.lineWidth = 5; x.strokeStyle = '#5a3010'; x.stroke();
        x.globalAlpha = fade * pulse; x.lineWidth = 2.5; x.strokeStyle = '#f6c843'; x.stroke();
        // Pixel-Pfeil über dem Gebäude (zeigt auch auf kleine, verdeckte Gebäude)
        const top = mark.b ? G.clientOf((b.x + w / 2) * 16, (b.y + h / 2) * 16, 26 + Math.max(w, h) * 10) : G.clientOf(mark.pt[0], mark.pt[1], mark.pt[2] + 30), u = Math.max(3, Math.round((C[2][1] - C[0][1]) / 18)), bob = Math.round(Math.sin(age * 5) * 2) * u / 2;
        const ax = Math.round(top[0]), ay = Math.max(58, Math.round(top[1] - 6 * u + bob)), A = [[-1, 0, 3, 3], [-3, 3, 7, 1], [-2, 4, 5, 1], [-1, 5, 3, 1], [0, 6, 1, 1]];
        x.globalAlpha = fade; x.fillStyle = '#3a1c08'; for (const [a, c, ww, hh] of A) x.fillRect(ax + (a - 1) * u, ay + (c - 1) * u, (ww + 2) * u, (hh + 2) * u);
        x.fillStyle = '#f6c843'; for (const [a, c, ww, hh] of A) x.fillRect(ax + a * u, ay + c * u, ww * u, hh * u);
        x.fillStyle = '#fff6da'; x.fillRect(ax - u, ay, u, 3 * u); x.globalAlpha = 1;
      }
    }
    // Welt-Stecknadeln: nur nah (Zoom ≥ 2), dezent, abschaltbar; nicht während Dialogen/Bauen
    const P = pins();
    if (P.length && pinWorld()) {
      more = true; let z = 0; try { z = G.zoomScale; } catch (e) { /* egal */ }
      const why = busy();
      if (z >= 2 && (!why || why === 'sheet' && card)) {
        const im = pinSprite(), k = Math.max(2, Math.round(z * 0.75));
        for (const id of P) { const b = G.S.b.find(q => q.id === id); if (!b || (mark && mark.b === b)) continue; const d = D(b), w = d.w || 1, h = d.h || 1, p = G.clientOf((b.x + w / 2) * 16, (b.y + h / 2) * 16, 14 + Math.max(w, h) * 6);
          if (p[0] < -20 || p[1] < -40 || p[0] > W + 20 || p[1] > H + 20) continue; x.globalAlpha = 0.85; x.drawImage(im, Math.round(p[0] - 5 * k), Math.round(p[1] - 14 * k), 10 * k, 14 * k); }
        x.globalAlpha = 1;
      }
    }
    if (more) ovRaf = requestAnimationFrame(drawOv);
  }
  let pinCv = null; function pinSprite() { if (pinCv) return pinCv; pinCv = new Image(); pinCv.src = pinImg(); return pinCv; }
  setInterval(() => { if (!ovRaf && window.G && G.S && (mark || (pins().length && pinWorld()))) overlay(); }, 1000);   // nach Laden eines Spielstands mit Stecknadeln

  // ---------- 31-WUNSCH2: Reiter „Firma“ (FIRMEN nur lesen) ----------
  const firAlle = () => { try { return window.FIRMEN && FIRMEN.liste ? FIRMEN.liste() : []; } catch (e) { return []; } };
  const thumbOf = b => { try { return ui._bm.thumb(b.t) || ''; } catch (e) { return ''; } };
  const firOffen = () => firAlle().some(f => !f.own && f.mem && f.mem.length);
  function firLock() { if (!card) return; const off = firOffen(); for (const b of card.querySelectorAll('.fi-tabs [data-m=fir]')) { b.classList.toggle('lk', !off); b.setAttribute('aria-disabled', off ? 'false' : 'true'); } if (!off && mode === 'fir') setMode('geb'); }
  const sgn = v => (Math.round(v) > 0 ? '+' : '') + gStr(v);
  const kl = v => Math.round(v) < 0 ? ' class="neg"' : Math.round(v) > 0 ? ' class="pos"' : '';
  function firZahlen(f) { let ums = 0, gh = 0, gg = 0, gy = 0, wo = 0, st = 0, jb = 0, sh = 0; const rows = [];
    for (const b of f.mem) { let I = null, B = null; try { I = G.firmaInfo(b); } catch (e) { /* egal */ } try { B = SIM.bStat(b); } catch (e) { /* egal */ } const d = D(b);
      const r = { b, lv: (I && I.lv) || (b.firma && b.firma.lv) || 1, gh: I ? I.gewinnHeute || 0 : 0, gg: I && I.gewinnGestern != null ? I.gewinnGestern : null, ums: B ? B.hIn || 0 : 0, wo: B ? (B.verlauf || []).reduce((a, x) => a + (+x || 0), 0) + (B.heute || 0) : 0, st: b.staff || 0, jb: d.jobs || 0, pt: I ? I.proTag || 0 : 0, warn: I && I.warnung ? I.warnung.t : '' };
      ums += r.ums; gh += r.gh; if (r.gg != null) { gg += r.gg; gy = 1; } wo += r.wo; st += r.st; jb += r.jb; sh += I ? I.stadtHeute || 0 : 0; rows.push(r); }
    return { ums, gh, gg: gy ? gg : null, wo, st, jb, sh, rows }; }
  function firLief(f) { const out = []; try { const K = (window.G && G.KETTE) || SIM.KETTE || {}; const mt = new Set(f.mem.map(b => b.t));
      for (const g in K) { const k = K[g]; if (!k) continue; if (mt.has(k.von)) for (const a of k.an || []) out.push([tr('fAn'), typeName(a)]); for (const a of k.an || []) if (mt.has(a) && k.von) out.push([tr('fVon'), typeName(k.von)]); for (const r of [k.roh, k.roh2]) { if (!r || r === 'frei') continue; if (mt.has(r)) out.push([tr('fAn'), typeName(k.von)]); if (mt.has(k.von) && r !== 'feld') out.push([tr('fVon'), typeName(r)]); } } } catch (e) { /* egal */ }
    const seen = new Set(); const u = out.filter(x => { const k = x.join('|'); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
    return u; }
  function renderF(force) {
    const all = firAlle(), nq = norm(fquery || '').trim(), mine = all.filter(f => !f.own && (!nq || norm(f.name).includes(nq))), npc = all.filter(f => f.own && (!nq || norm(f.name).includes(nq) || norm(f.inhaber || '').includes(nq)));
    { const sp = card.querySelector('.fi-sum span'), t = mine.length === 1 ? tr('fSum1') : tr('fSum', { n: mine.length }); if (sp.textContent !== t) sp.textContent = t; }
    let h = '';
    for (const f of mine) { const Z = firZahlen(f), lf = firLief(f);
      h += '<div class="fi-fc"><div class="fi-fh"><img src="' + f.logo + '" alt=""><span><b>' + esc(f.name) + '</b><small>' + esc(tr('fStufe', { n: f.stufe }) + ' · ' + (f.mem.length === 1 ? tr('fBetr1') : tr('fBetr', { n: f.mem.length })) + ' · ' + tr('fMa', { n: Z.st, c: Z.jb })) + '</small></span></div>'
        + '<div class="fi-fz"><i></i><i>' + esc(tr('fHeute')) + '</i><i>' + esc(tr('fGestern')) + '</i><i>' + esc(tr('fWoche')) + '</i>'
        + '<i>' + esc(tr('fUms')) + '</i><u>' + gStr(Z.ums) + '</u><u>–</u><u>–</u>'
        + '<i>' + esc(tr('fGew')) + '</i><u' + kl(Z.gh) + '>' + sgn(Z.gh) + '</u><u' + (Z.gg == null ? '' : kl(Z.gg)) + '>' + (Z.gg == null ? '–' : sgn(Z.gg)) + '</u><u' + kl(Z.wo) + '>' + sgn(Z.wo) + '</u></div>'
        + '<div class="fi-fl"><b>' + esc(tr('fLief')) + ':</b> ' + (lf.length ? lf.map(x => esc(x[0] + ' ' + x[1])).join(' · ') : esc(tr('fKeine'))) + (f.fpartner && f.fpartner.length ? ' · <b>' + esc(tr('fPart')) + ':</b> ' + f.fpartner.map(x => esc(x.f.name)).join(', ') : '') + '</div>'
        + Z.rows.map(r => '<div role="button" tabindex="0" class="fi-r fi-fb' + (r.b.id === selId ? ' sel' : '') + '" data-id="' + r.b.id + '"><span class="pic">' + (thumbOf(r.b) ? '<img src="' + thumbOf(r.b) + '" alt="">' : '') + '</span><b>' + esc(bName(r.b)) + '</b><small>' + esc(tr('lv', { n: r.lv }) + ' · ' + tr('fMa', { n: r.st, c: r.jb }) + (r.warn ? ' · ' + r.warn : '')) + '</small><span class="inc"><span' + kl(r.gh) + '>' + sgn(r.gh) + '</span><span class="mut">' + esc(tr('fProTag', { g: sgn(r.pt) })) + '</span></span></div>').join('')
        + '</div>'; }
    h += '<h4 class="fi-fn2">' + esc(tr('fNpc')) + '</h4>';
    h += npc.length ? npc.map(f => { let gh = 0; for (const b of f.mem) { try { const I = G.firmaInfo(b); gh += I ? I.gewinnHeute || 0 : 0; } catch (e) { /* egal */ } } const b0 = f.mem[0];
      return '<div role="button" tabindex="0" class="fi-r fi-fnpc" data-id="' + (b0 ? b0.id : 0) + '"><span class="pic"><img src="' + f.logo + '" alt=""></span><b>' + esc(f.name) + '</b><small>' + esc(tr('fInh', { n: f.inhaber }) + ' · ' + (f.mem.length === 1 ? tr('fBetr1') : tr('fBetr', { n: f.mem.length })) + ' · ' + tr('fStufe', { n: f.stufe })) + '</small><span class="inc"><span' + kl(gh) + '>' + sgn(gh) + '</span><span class="mut">' + esc(tr('fProTag', { g: sgn(f.erg || 0) })) + '</span></span></div>'; }).join('') : '<p class="fi-msg">' + esc(tr('fNpc0')) + '</p>';
    const sig = h.replace(/<img src="data:[^"]*" alt="">/g, '');
    if (sig !== lastHtml || force) { const ls = $('fi-list'), st = ls.scrollTop; ls.innerHTML = h; ls.scrollTop = st; lastHtml = sig; }
  }
  function openBuilding(b) {
    close(); try { ui.close(); } catch (e) { /* egal */ }
    setTimeout(() => { try { if (!(window.STORY && STORY.tapBuilding && STORY.tapBuilding(b))) ui.binfo(b); } catch (e) { console.error(e); } }, 40);
  }
  function pick(id) {
    const b = G.S.b.find(x => x.id === id); if (!b) return;
    if (selId === id) { openBuilding(b); return; }
    selId = id; try { $('fiq').blur(); } catch (e) { /* egal */ }
    render(true); setTimeout(() => { flyTo(b); markB(b); }, 30);
    try { window.SND && SND.play && SND.play('klick'); } catch (e) { /* egal */ }
  }

  // ---------- Öffnen / Schließen ----------
  function open() {
    if (card) return; if (busy() && window.LRKEEP && LRKEEP()) { try { ui.close(); } catch (e) { /* egal */ } }   // 28-LINKS: offenes Fenster erst zu (kein Stapeln)
    if (busy() === 'sheet' && window.ui && ui._akFixRaum) ui._akFixRaum();   /* 32-FIX: angeheftete Akte → Karte, Suche geht auf */
    if (busy()) return; css(); index(); icons();
    card = document.createElement('div'); card.id = 'fi-card'; card.setAttribute('role', 'dialog');
    card.innerHTML = '<div class="fi-top"><img src="' + lupe() + '" alt=""><input id="fiq" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(tr('ph')) + '"><div class="fi-tabs fi-tabs-i" role="tablist"><button data-m="geb" role="tab" title="' + esc(tr('tGeb')) + '" aria-label="' + esc(tr('tGeb')) + '"><img src="' + icoH + '" alt=""></button><button data-m="bew" role="tab" title="' + esc(tr('tBew')) + '" aria-label="' + esc(tr('tBew')) + '"><img src="' + icoP + '" alt=""></button><button data-m="fir" role="tab" title="' + esc(tr('tFir')) + '" aria-label="' + esc(tr('tFir')) + '"><img src="' + icoF + '" alt=""><img class="fi-lk" src="' + icoL + '" alt=""></button></div><button id="fi-x" aria-label="' + esc(tr('close')) + '">✕</button></div>'
      + '<div class="fi-tabs" role="tablist"><button data-m="geb" role="tab"><img src="' + icoH + '" alt="">' + esc(tr('tGeb')) + '</button><button data-m="bew" role="tab"><img src="' + icoP + '" alt="">' + esc(tr('tBew')) + '</button><button data-m="fir" role="tab"><img src="' + icoF + '" alt="">' + esc(tr('tFir')) + '<img class="fi-lk" src="' + icoL + '" alt=""></button></div>'
      + '<div class="fi-chips fi-pchips">' + ['all'].concat(CLS).map(c => '<button data-pc="' + c + '">' + (c === 'all' ? '' : '<i style="background:' + CCOL[c] + '"></i>') + esc(c === 'all' ? tr('pAll') : tr(c)) + '<em>0</em></button>').join('') + '</div>'
      + '<div class="fi-frow"><button data-fopen="1">' + esc(tr('fBtn')) + '</button><button data-wopen="1">' + esc(tr('wBtn')) + '</button><div class="fi-fact"></div></div>'   // 28-FILTER
      + '<div class="fi-chips">' + CHIPS.map(c => '<button data-c="' + c + '">' + esc(tr(c)) + '</button>').join('') + '</div><div class="fi-sug"></div>'
      + '<div class="fi-sum"><span></span><div class="fi-sort"><button data-s="inc">' + esc(tr('sE')) + '</button><button data-s="name">' + esc(tr('sN')) + '</button><button data-s="dist">' + esc(tr('sD')) + '</button></div><div class="fi-sort fi-psort"><button data-s="geld">' + esc(tr('sS')) + '</button><button data-s="name">' + esc(tr('sN')) + '</button><button data-s="alter">' + esc(tr('sA')) + '</button>' + (window.WOHL ? '<button data-s="ort">' + esc(tr('sO')) + '</button>' : '') + '</div><button id="fi-pw" aria-pressed="' + pinWorld() + '" title="' + esc(tr('pinW')) + '" aria-label="' + esc(tr('pinW')) + '"><img src="' + pinImg() + '" alt=""></button></div>'
      + '<div id="fi-list"></div><div class="fi-tip">' + esc(tr('tip')) + '</div>';
    document.body.appendChild(card);
    const q = $('fiq'); q.value = query;
    for (const ev of ['pointerdown', 'touchstart', 'wheel', 'mousedown']) card.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    card.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }, true);
    q.oninput = () => { if (mode === 'fir') { fquery = q.value; } else if (mode === 'bew') { pquery = q.value; pselId = 0; plimit = 60; } else { query = q.value; typeSel = null; selId = 0; } render(); $('fi-list').scrollTop = 0; };
    for (const tb of card.querySelectorAll('.fi-tabs')) tb.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m === 'fir' && !firOffen()) { try { ui.toast(tr('firLock')); } catch (x) { /* egal */ } return; } if (b.dataset.m !== mode) setMode(b.dataset.m); };   /* 31-WUNSCH2: Firma gesperrt bis zur ersten eigenen Firma */
    card.querySelector('.fi-pchips').onclick = e => { const b = e.target.closest('button'); if (!b) return; pf.wohl = b.dataset.pc === 'all' ? [] : [b.dataset.pc]; plimit = 60; lastHtml = ''; render(true); $('fi-list').scrollTop = 0; };   // 28-FILTER
    card.querySelector('.fi-psort').onclick = e => { const b = e.target.closest('button'); if (!b) return; psort = b.dataset.s; LSs('fogwick_fipsort', psort); plimit = 60; render(); $('fi-list').scrollTop = 0; };
    card.querySelector('.fi-frow').onclick = e => { const b = e.target.closest('button'); if (!b) return;   // 28-FILTER
      if (b.dataset.fopen) setView(pview === 'filter' ? 'list' : 'filter'); else if (b.dataset.wopen) setView(pview === 'warum' ? 'list' : 'warum');
      else if (b.dataset.frm) { if (b.dataset.frm === 'alter') pf.amin = pf.amax = null; else pf[b.dataset.frm] = pf[b.dataset.frm].filter(v => v !== b.dataset.fv); plimit = 60; lastHtml = ''; render(true); }
      try { window.SND && SND.play && SND.play('klick'); } catch (er) { /* egal */ } };
    $('fi-list').addEventListener('input', e => { const i = e.target.closest('[data-age]'); if (!i) return; const v = i.value.trim(), n = v === '' ? null : Math.max(0, Math.min(110, Math.floor(+v))); pf[i.dataset.age] = isNaN(n) ? null : n; plimit = 60; clearTimeout(fAgeT); fAgeT = setTimeout(() => render(true), 250); });   // 28-FILTER
    $('fi-list').addEventListener('scroll', () => { lastScroll = performance.now(); const L2 = $('fi-list'); if (mode === 'bew' && L2.scrollTop + L2.clientHeight > L2.scrollHeight - 120 && $('fi-list').querySelector('[data-more]')) { plimit += 60; render(true); } }, { passive: true });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); } });
    $('fi-x').onclick = close; $('fi-pw').onclick = () => { const on = !pinWorld(); LSs('fogwick_fipinw', on ? '1' : '0'); $('fi-pw').setAttribute('aria-pressed', on); try { ui.toast(tr('pinW') + ': ' + tr(on ? 'an' : 'aus')); } catch (e) { /* egal */ } overlay(); };
    card.querySelector('.fi-chips:not(.fi-pchips)').onclick = e => { const b = e.target.closest('button'); if (!b) return; chip = b.dataset.c; typeSel = null; render(); $('fi-list').scrollTop = 0; };
    card.querySelector('.fi-sug').onclick = e => { const b = e.target.closest('button'); if (!b) return; typeSel = typeSel === b.dataset.t ? null : b.dataset.t; render(); $('fi-list').scrollTop = 0; };
    card.querySelector('.fi-sort:not(.fi-psort)').onclick = e => { const b = e.target.closest('button'); if (!b) return; sortK = b.dataset.s; LSs('fogwick_fisort', sortK); render(); $('fi-list').scrollTop = 0; };
    $('fi-list').onclick = e => { const fb = e.target.closest('.fi-fn'); if (fb && fb.dataset.ueb) { const a = fb.dataset.ueb; close(); ui.laeden({ art: a }); return; }   /* LADEN */ if (fb) { const f = SUCHWORT.fns(query)[+fb.dataset.fn]; if (f) { close(); f.go(); } return; }   // SUCHE
      const fk = e.target.closest('[data-fk]'); if (fk) { const k = fk.dataset.fk, v = fk.dataset.fv, a = pf[k]; pf[k] = a.includes(v) ? a.filter(x => x !== v) : a.concat([v]); plimit = 60; render(true); return; }   // 28-FILTER
      if (e.target.closest('[data-fback]')) { setView('list'); return; } if (e.target.closest('[data-freset]')) { pf.amin = pf.amax = null; for (const k of FK) pf[k] = []; render(true); return; }
      const mo = e.target.closest('[data-more]'); if (mo) { plimit += 60; render(true); return; } const ak = e.target.closest('[data-akte]'); if (ak) { pselId = +ak.dataset.akte; pickP(pselId); return; } const pr = e.target.closest('[data-pid]'); if (pr) { pickP(+pr.dataset.pid); return; } const pn = e.target.closest('[data-pin]'); if (pn) { e.stopPropagation(); togglePin(+pn.dataset.pin); return; } { const rn = e.target.closest('[data-ren]'); if (rn) { e.stopPropagation(); FIRMEN.umbenennen(+rn.dataset.ren, () => render(true)); return; } }   /* 32-NAME */ const o = e.target.closest('[data-open]'); if (o) { const b = G.S.b.find(x => x.id === +o.dataset.open); if (b) openBuilding(b); return; } const r = e.target.closest('.fi-r'); if (r) pick(+r.dataset.id); };
    lastHtml = ''; setMode(mode); syncBtn();
    hoehe(); requestAnimationFrame(hoehe);   /* 31-WUNSCH2 */
    clearInterval(refT); refT = setInterval(() => { if (!card) return clearInterval(refT); if (visible($('sheet')) || (window.STORY && STORY.showing)) { close(); return; } if (document.activeElement === q) return; if (mode === 'bew' && (performance.now() - lastScroll < 1500 || ++refN % 4)) return; render(); }, 1500);
    try { window.SND && SND.play && SND.play('klick'); } catch (e) { /* egal */ }
  }
  function close() {
    clearInterval(refT); kbStop(); if (card) card.remove(); card = null; pview = 'list'; /* 28-FILTER */ selId = 0; pselId = 0; plimit = 60; lastHtml = '';
    if (mark) mark.t0 = Math.min(mark.t0, performance.now() - 2600);   // Markierung blendet kurz aus
    syncBtn();
  }

  // ---------- iPhone-Tastatur: Panel sitzt über der Tastatur (wie baumenu.js) ----------
  let kbOn = false, kbOff = 0; const vv = window.visualViewport;
  // 31-WUNSCH2: Fenster nie höher als der Bildschirm (Rand 8 px) – auch wenn es am PC verschoben wurde (pcfenster.js merkt dann nur die Lage, Höhe = auto).
  // Nur die Liste scrollt (Mausrad, Touch, Balken). Größe ziehen am Griff unten rechts (pcfenster.js, gespeichert).
  function hoehe() { if (!card || kbOn) return; const r = card.getBoundingClientRect(), unten = r.bottom <= innerHeight + 0.5 && innerHeight - r.bottom < 7.5, lim = unten ? Math.max(160, innerHeight - 60) /* 49: klebt am unteren Rand (Handy) – sonst wurde es bei jeder Messung ein Stück kleiner, bis es weg war */ : Math.max(160, Math.floor(innerHeight - 8 - Math.max(0, r.top))), v = lim + 'px'; if (card.style.getPropertyValue('max-height') !== v) card.style.setProperty('max-height', v, 'important'); }
  setInterval(hoehe, 250); addEventListener('resize', () => setTimeout(hoehe, 30));
  const kbFit = () => { if (!kbOn || !card || !vv) return; const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); if (window.scrollY || document.documentElement.scrollTop) window.scrollTo(0, 0);
    if (kb < 80) { for (const k of ['bottom', 'top', 'height', 'max-height', 'min-height']) card.style.removeProperty(k); document.body.classList.remove('fikbd'); return; } document.body.classList.add('fikbd');
    card.style.setProperty('bottom', kb + 6 + 'px', 'important'); card.style.setProperty('top', 'auto', 'important'); card.style.setProperty('height', 'auto', 'important'); card.style.setProperty('max-height', Math.max(170, vv.height - 12) + 'px', 'important'); if (innerWidth > innerHeight) card.style.setProperty('min-height', Math.min(vv.height - 12, 220) + 'px', 'important'); else card.style.setProperty('min-height', Math.min(vv.height - 12, 300) + 'px', 'important'); };
  function kbStart() { if (kbOn || !card) return; kbOn = true; document.body.classList.add('fikbd'); kbFit(); setTimeout(kbFit, 120); setTimeout(kbFit, 400); }
  function kbStop() { kbOn = false; document.body.classList.remove('fikbd'); if (card) for (const k of ['bottom', 'top', 'height', 'max-height', 'min-height']) card.style.removeProperty(k); window.scrollTo(0, 0); }
  const kbIn = t => t && (t.id === 'fiq' || (t.dataset && t.dataset.age));   // 28-FILTER: auch Alters-Felder
  addEventListener('focusin', e => { if (kbIn(e.target) && matchMedia('(pointer:coarse)').matches) { clearTimeout(kbOff); kbStart(); } });
  addEventListener('focusout', e => { if (kbIn(e.target)) { clearTimeout(kbOff); kbOff = setTimeout(() => { if (!kbIn(document.activeElement)) kbStop(); }, 150); } });
  if (vv) { vv.addEventListener('resize', kbFit); vv.addEventListener('scroll', kbFit); }

  // ---------- Lupen-Knopf ----------
  let btn = null;
  function syncBtn() {
    if (!btn) { if (!document.body) return; css(); btn = document.createElement('button'); btn.id = 'fi-btn'; btn.innerHTML = '<img src="' + lupe() + '" alt="">'; btn.onclick = e => { e.stopPropagation(); open(); }; btn.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(btn); }
    btn.setAttribute('aria-label', tr('open')); btn.title = tr('open');
    const hide = !!card || (!!busy() && !(window.LRKEEP && LRKEEP())); btn.hidden = hide;   // 28-LINKS: bei offenem Fenster sichtbar if (hide) return;
    // FEST: Lupe steht auf einem festen Platz (CSS: top = --lr0), sie weicht nichts mehr aus – andere Dinge richten sich nach ihr (LRAIL unten)
    if (btn.style.top) btn.style.removeProperty('top');
  }
  setInterval(syncBtn, 300);

  // ---------- FEST: feste linke Knopf-Leiste (Marcel 22.12.: „Lupe und Glocke weichen ständig aus“) ----------
  // Früher suchte jeder Knopf (Lupe, Glocke, Zeitung, Fall-Tafel) per elementsFromPoint selbst eine Lücke – Zähler, Personen-Karte,
  // Viertel-Schilder (wandern mit der Karte!) und die Lern-Karte schoben ihn ständig hoch/runter. Jetzt: feste Plätze, nur vom Bildschirm abhängig.
  // Platz 0 Lupe, Platz 1 Glocke (immer, auch wenn die Glocke gerade fehlt), ab Platz 2 Zeitung/Fall-Tafel; passt die Spalte nicht, zweite Spalte rechts daneben.
  // Angeheftete Personen (#kpins) stehen in der zweiten Spalte, Liste scrollt. Der Aufgaben-Zettel wird bei Überlänge kleiner geschrieben, damit er nie in die Leiste ragt.
  const LR_TOP = 160, LR_STEP = 60, LR_BTN = 50;
  { const st = document.createElement('style'); st.id = 'lr-css';
    st.textContent = ':root{--lr0:calc(env(safe-area-inset-top) + ' + LR_TOP + 'px)}'
      + '#lr-probe{position:fixed;left:calc(env(safe-area-inset-left) + 12px);top:var(--lr0);width:0;height:0;visibility:hidden;pointer-events:none}'
      + '#fi-btn{top:var(--lr0)!important;z-index:7!important}#nw-bell{top:calc(var(--lr0) + ' + LR_STEP + 'px)!important;z-index:7!important}'
      + '#mo-gzb,#k2fb{top:calc(var(--lr0) + ' + 2 * LR_STEP + 'px);z-index:7!important}'
      + 'body #kpins{overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:0 4px 4px 0}';
    (document.head || document.documentElement).appendChild(st); }
  let lrProbe = null;
  const lrVis = e => !!e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none';
  function lrBase() {
    if (!lrProbe) { if (!document.body) return null; lrProbe = document.createElement('div'); lrProbe.id = 'lr-probe'; document.body.appendChild(lrProbe); }
    const r = lrProbe.getBoundingClientRect(); return { L: r.left, T: r.top };
  }
  // unterste freie Kante für eine Spalte [x0, x1]: Menüleiste, Ton-Hinweis usw.
  function lrLimit(x0, x1) {
    let lim = innerHeight - 8;
    for (const id of ['dock', 'bBuild', 'ktone', 'zoom', 'tbar', 'place']) { const e = $(id); if (!lrVis(e)) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.top < innerHeight * 0.4) continue; if (r.right > x0 && r.left < x1) lim = Math.min(lim, r.top - 8); }
    return lim;
  }
  function lrTick() {
    try {
      const B = lrBase(); if (!B) return; const L = B.L, R = B.T, x2 = L + LR_BTN + 12;
      // Aufgaben-Zettel + Zähler müssen über der Leiste bleiben: zu langer Zettel wird kleiner geschrieben
      const g = $('goal'), kh = $('khud');
      if (g && !g.hidden) {
        const t = g.textContent; if (g._lrT !== t) { g._lrT = t; g.style.removeProperty('font-size'); }
        const khH = kh && kh.getBoundingClientRect().height > 4 ? kh.getBoundingClientRect().height + 6 : 0, lim = R - 8 - khH;
        let fs = parseFloat(getComputedStyle(g).fontSize) || 17;
        for (let k = 0; k < 8 && g.getBoundingClientRect().bottom > lim && fs > 12; k++) { fs -= 1; g.style.setProperty('font-size', fs + 'px', 'important'); }
      }
      // Zeitung + Fall-Tafel: Plätze ab 2 (unter der Glocke), sonst zweite Spalte
      const lim1 = lrLimit(L, L + LR_BTN); let slot = 2, col2 = 0;
      for (const id of ['mo-gzb', 'k2fb']) {
        const e = $(id); if (!lrVis(e)) continue; let top = R + slot * LR_STEP, left = L;
        if (top + LR_BTN > lim1) { top = R + col2 * LR_STEP; left = x2; col2++; } else slot++;
        e.style.setProperty('top', Math.round(top) + 'px', 'important'); e.style.setProperty('left', Math.round(left) + 'px', 'important');
      }
      // angeheftete Personen: zweite Spalte, rechts neben Lupe/Glocke; zu viele → Liste scrollt
      const pn = $('kpins');
      if (pn) {
        const pw = Math.max(120, pn.getBoundingClientRect().width || 200); let left = x2, top = R + col2 * LR_STEP, lim2 = lrLimit(left, left + pw);
        if (col2 && lim2 - top < 44) { left = x2 + LR_BTN + 12; top = R; lim2 = lrLimit(left, left + pw); }   // zweite Spalte voll (Querformat): eine Spalte weiter rechts
        if (window.LRKEEP_ONE && LRKEEP_ONE()) { left = L; top = R + slot * LR_STEP; lim2 = lrLimit(L, L + LR_BTN); }   // 28-LINKS: schmales Hochformat mit offenem Fenster – Personen unter die Knöpfe
        pn.style.setProperty('left', Math.round(left) + 'px', 'important'); pn.style.setProperty('top', Math.round(top) + 'px', 'important');
        pn.style.setProperty('max-height', Math.max(44, Math.round(lim2 - top)) + 'px', 'important');
      }
    } catch (e) { /* egal */ }
  }
  setInterval(lrTick, 250); addEventListener('resize', () => setTimeout(lrTick, 50));
  window.LRAIL = { tick: lrTick, base: lrBase, TOP: LR_TOP, STEP: LR_STEP };
  addEventListener('keydown', e => { if (card || e.target.matches && e.target.matches('input,textarea')) return; if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!busy()) { e.preventDefault(); open(); } } });

  window.FINDER = { flyTo, markB, hier, /* LADEN: Hinzoomen aus der Übersicht */ open, close, get isOpen() { return !!card; }, matchTypes, search(q) { if (!card) open(); if (!card) return; $('fiq').value = q; query = q; typeSel = null; selId = 0; render(true); }, pick, get sel() { return selId; }, get psel() { return pselId; }, setMode, pickP, grenzen, /* 28-FILTER */ setFilter(o) { Object.assign(pf, o || {}); if (card) render(true); }, get filter() { return pf; }, setView, warum: () => warumHtml(plist().all), get why() { return busy(); } };
})();
