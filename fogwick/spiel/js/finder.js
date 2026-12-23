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
      dienst: 'Dienst', perDay: '{g} G/Tag', openB: 'Öffnen', tip: 'Tippen: hinfahren · nochmal tippen: öffnen', unter: 'Unterhalt', tGeb: 'Gebäude', tBew: 'Bewohner', phP: 'Name suchen …', pAll: 'Alle', arm: 'arm', knapp: 'bescheiden', normal: 'Mittelstand', wohlhabend: 'wohlhabend', reich: 'reich', kind: 'Kind', sO: 'Ort', ohneV: 'ohne Viertel', pGr4: 'Klassen: bescheiden ab {a} G · Mittelstand ab {b} G · wohlhabend ab {c} G · reich ab {d} G', oZ: '{n} Erwachsene · Ø {g} G', oZ1: '1 Erwachsener · Ø {g} G', sS: 'Erspartes', sA: 'Alter', pSum: '{n} Bewohner', pSum1: '1 Bewohner', pAvg: 'Ø Erspartes {g} G', pAvgK: 'Ø Konto {g} G', pGr: 'Wohlstand der Erwachsenen nach Erspartem: arm unter {a} G · normal ab {a} G · wohlhabend ab {b} G · reich ab {c} G', alt: '{n} J.', wohnt: 'wohnt: {h}', ohneW: 'ohne Wohnung', mehr: 'Weitere laden … (noch {n})', tipP: 'Tippen: zur Person · nochmal tippen: Akte', noneP: 'Niemand mit diesem Namen.', schule: 'Schule', rente: 'Rente', ohneJ: 'sucht Arbeit', mayor: 'Bürgermeisterin', akte: 'Akte', pinned: 'Angepinnt', rest: 'Alle Treffer', pin: 'Anpinnen', unpin: 'Lösen', pinMax: 'Höchstens 12 Stecknadeln', pinW: 'Stecknadeln in der Stadt', an: 'an', aus: 'aus', ok: 'läuft gut', mid: 'geht so', bad: 'läuft schlecht' },
    en: { open: 'Find buildings', ph: 'Search … e.g. doctor, food, disco', close: 'Close', all: 'All', wohnen: 'Homes', laeden: 'Shops', essen: 'Food', dienste: 'Services', freizeit: 'Leisure', betriebe: 'Works',
      sum: '{n} buildings', sum1: '1 building', sumL: '{n} shops', sumL1: '1 shop', avg: 'avg {g} G/day', sE: 'Income', sN: 'Name', sD: 'Nearby', lv: 'Level {n}', res: '{n}/{c} residents', staff: '{n}/{c} staff',
      none: 'Nothing found. Try “shop”, “food” or “house”.', empty: 'None of these in town yet.', leer: 'Idle: no operator', zu: 'Closed', noStaff: 'Idle: no staff', noRes: 'Empty: nobody lives here',
      dienst: 'Service', perDay: '{g} G/day', openB: 'Open', tip: 'Tap: go there · tap again: open', unter: 'upkeep', tGeb: 'Buildings', tBew: 'Residents', phP: 'Search name …', pAll: 'All', arm: 'poor', knapp: 'modest', normal: 'middle class', wohlhabend: 'well-off', reich: 'rich', kind: 'child', sO: 'Home', ohneV: 'no district', pGr4: 'Classes: modest from {a} G · middle class from {b} G · well-off from {c} G · rich from {d} G', oZ: '{n} adults · avg {g} G', oZ1: '1 adult · avg {g} G', sS: 'Savings', sA: 'Age', pSum: '{n} residents', pSum1: '1 resident', pAvg: 'avg savings {g} G', pAvgK: 'avg balance {g} G', pGr: 'Wealth of adults by savings: poor below {a} G · average from {a} G · well-off from {b} G · rich from {c} G', alt: 'age {n}', wohnt: 'lives: {h}', ohneW: 'no home', mehr: 'Load more … ({n} left)', tipP: 'Tap: go to person · tap again: file', noneP: 'Nobody with that name.', schule: 'school', rente: 'retired', ohneJ: 'looking for work', mayor: 'Mayor', akte: 'File', pinned: 'Pinned', rest: 'All results', pin: 'Pin', unpin: 'Unpin', pinMax: 'At most 12 pins', pinW: 'Pins in town', an: 'on', aus: 'off', ok: 'doing well', mid: 'so-so', bad: 'doing badly' },
  };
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
      pot = d.gewinn / MD * tw * ECO;
      if (b.closed) { inc = 0; note = tr('zu'); kind = 'idle'; } else if (b.betrieb === 'leer') { inc = 0; note = tr('leer'); kind = 'idle'; } else if (b.betrieb === 'pacht') inc = d.gewinn * 0.55 / MD * tw * ECO;
      else {
        const Lv = d.jobs ? (b.leistung != null ? b.leistung : Math.min(1, st / d.jobs)) : 1, base = d.exp ? (d.werbe ? 0.5 : 0.4) : 1;
        inc = d.gewinn / MD * base * Lv * (b.brach ? 0 : 1) * (b.absatz != null ? b.absatz : 1) * tw * ECO;
        if (d.exp) inc += (b.custY || b.cust || 0) * d.gewinn * 0.6 / (MD * d.exp) * tw * ECO * (b.supF || 1);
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
  let pinChk = ''; function pins() { const S = G.S; if (!S) return []; if (!Array.isArray(S.pins)) S.pins = []; const sig = S.b.length + ':' + S.nextId + ':' + S.pins.length; if (sig === pinChk) return S.pins; pinChk = sig; const ok = new Set(S.b.map(b => b.id)); if (S.pins.some(id => !ok.has(id))) S.pins = S.pins.filter(id => ok.has(id)); return S.pins; }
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
  let icoH = '', icoP = '';
  function icons() {
    if (icoH) return; const mk = f => { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'); f((a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); }); return c.toDataURL(); };
    icoH = mk(p => { p(5, 0, 2, 1, '#5a3010'); p(3, 1, 6, 1, '#5a3010'); p(1, 2, 10, 1, '#5a3010'); p(0, 3, 12, 1, '#5a3010'); p(2, 1, 8, 2, '#c8502a'); p(1, 3, 10, 1, '#a83a1c'); p(1, 4, 10, 8, '#5a3010'); p(2, 4, 8, 7, '#f1dcab'); p(5, 7, 2, 4, '#8a5228'); p(3, 5, 2, 2, '#6fb0d0'); p(7, 5, 2, 2, '#6fb0d0'); });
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
    document.head.appendChild(s);
  }

  // ---------- Zustand ----------
  let lastScroll = 0, refN = 0;
  let mode = LSg('fogwick_fimode', 'geb') === 'bew' ? 'bew' : 'geb', pchip = 'all', pquery = '', pselId = 0, psort = LSg('fogwick_fipsort', 'geld'), plimit = 60;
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
      if (m && !m[b.t]) continue;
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
    if (o.b.id === selId) inc += '<button class="go" data-open="' + o.b.id + '">' + esc(tr('openB')) + ' ›</button>';
    let th = ''; try { th = ui._bm.thumb(o.b.t); } catch (e) { /* egal */ }
    const pd = pins().includes(o.b.id);
    return '<div role="button" tabindex="0" class="fi-r' + (o.b.id === selId ? ' sel' : '') + (pd ? ' pd' : '') + '" data-id="' + o.b.id + '"><button class="pin' + (pd ? ' on' : '') + '" data-pin="' + o.b.id + '" aria-label="' + esc(tr(pd ? 'unpin' : 'pin')) + '" title="' + esc(tr(pd ? 'unpin' : 'pin')) + '"><img src="' + pinImg() + '" alt=""></button><span class="pic">' + (th ? '<img src="' + th + '" alt="">' : '') + '</span><b>' + esc(o.name) + '</b><small>' + esc(sub2 ? sub2 + ' · ' + sub : sub) + '</small><span class="inc">' + inc + '</span></div>';
  }

  const UEB = { laeden: 'laeden', essen: 'essen', freizeit: 'freizeit', betriebe: 'betriebe' };   // LADEN: Finder-Chip → Art-Filter der Übersicht
  function render(force) {
    if (!card) return; if (mode === 'bew') return renderP(force); const { out, sug } = list();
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
  function renderP(force) {
    const { all, cnt, avg } = plist(), bm = new Map(G.S.b.map(b => [b.id, b])), g = grenzen();
    { const sp = card.querySelector('.fi-sum span'), h = '<b>' + esc(all.length === 1 ? tr('pSum1') : tr('pSum', { n: fmt(all.length) })) + '</b><small>' + esc(tr('pAvgK', { g: gStr(avg) })) + '</small>'; if (sp.innerHTML !== h) sp.innerHTML = h; }   // WOHL: zweizeilig, Ø passend zum Filter
    for (const b of card.querySelectorAll('.fi-pchips button')) { b.classList.toggle('on', b.dataset.pc === pchip); const n = b.dataset.pc === 'all' ? G.S.people.length : cnt[b.dataset.pc]; const sp = b.querySelector('em'); if (sp && sp.textContent !== fmt(n)) sp.textContent = fmt(n); }
    for (const b of card.querySelectorAll('.fi-psort button')) b.classList.toggle('on', b.dataset.s === psort);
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
  function setMode(m) {
    mode = m; LSs('fogwick_fimode', m); if (!card) return; card.classList.toggle('m-bew', m === 'bew');
    for (const b of card.querySelectorAll('.fi-tabs button')) b.setAttribute('aria-selected', b.dataset.m === m);
    const q = $('fiq'); q.value = m === 'bew' ? pquery : query; q.placeholder = tr(m === 'bew' ? 'phP' : 'ph');
    card.querySelector('.fi-tip').textContent = tr(m === 'bew' ? 'tipP' : 'tip'); lastHtml = ''; render(true); $('fi-list').scrollTop = 0;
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
    if (card) return; if (busy()) return; css(); index(); icons();
    card = document.createElement('div'); card.id = 'fi-card'; card.setAttribute('role', 'dialog');
    card.innerHTML = '<div class="fi-top"><img src="' + lupe() + '" alt=""><input id="fiq" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(tr('ph')) + '"><div class="fi-tabs fi-tabs-i" role="tablist"><button data-m="geb" role="tab" title="' + esc(tr('tGeb')) + '" aria-label="' + esc(tr('tGeb')) + '"><img src="' + icoH + '" alt=""></button><button data-m="bew" role="tab" title="' + esc(tr('tBew')) + '" aria-label="' + esc(tr('tBew')) + '"><img src="' + icoP + '" alt=""></button></div><button id="fi-x" aria-label="' + esc(tr('close')) + '">✕</button></div>'
      + '<div class="fi-tabs" role="tablist"><button data-m="geb" role="tab"><img src="' + icoH + '" alt="">' + esc(tr('tGeb')) + '</button><button data-m="bew" role="tab"><img src="' + icoP + '" alt="">' + esc(tr('tBew')) + '</button></div>'
      + '<div class="fi-chips fi-pchips">' + ['all'].concat(CLS).map(c => '<button data-pc="' + c + '">' + (c === 'all' ? '' : '<i style="background:' + CCOL[c] + '"></i>') + esc(c === 'all' ? tr('pAll') : tr(c)) + '<em>0</em></button>').join('') + '</div>'
      + '<div class="fi-chips">' + CHIPS.map(c => '<button data-c="' + c + '">' + esc(tr(c)) + '</button>').join('') + '</div><div class="fi-sug"></div>'
      + '<div class="fi-sum"><span></span><div class="fi-sort"><button data-s="inc">' + esc(tr('sE')) + '</button><button data-s="name">' + esc(tr('sN')) + '</button><button data-s="dist">' + esc(tr('sD')) + '</button></div><div class="fi-sort fi-psort"><button data-s="geld">' + esc(tr('sS')) + '</button><button data-s="name">' + esc(tr('sN')) + '</button><button data-s="alter">' + esc(tr('sA')) + '</button>' + (window.WOHL ? '<button data-s="ort">' + esc(tr('sO')) + '</button>' : '') + '</div><button id="fi-pw" aria-pressed="' + pinWorld() + '" title="' + esc(tr('pinW')) + '" aria-label="' + esc(tr('pinW')) + '"><img src="' + pinImg() + '" alt=""></button></div>'
      + '<div id="fi-list"></div><div class="fi-tip">' + esc(tr('tip')) + '</div>';
    document.body.appendChild(card);
    const q = $('fiq'); q.value = query;
    for (const ev of ['pointerdown', 'touchstart', 'wheel', 'mousedown']) card.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    card.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }, true);
    q.oninput = () => { if (mode === 'bew') { pquery = q.value; pselId = 0; plimit = 60; } else { query = q.value; typeSel = null; selId = 0; } render(); $('fi-list').scrollTop = 0; };
    for (const tb of card.querySelectorAll('.fi-tabs')) tb.onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.m !== mode) setMode(b.dataset.m); };
    card.querySelector('.fi-pchips').onclick = e => { const b = e.target.closest('button'); if (!b) return; pchip = b.dataset.pc; plimit = 60; render(); $('fi-list').scrollTop = 0; };
    card.querySelector('.fi-psort').onclick = e => { const b = e.target.closest('button'); if (!b) return; psort = b.dataset.s; LSs('fogwick_fipsort', psort); plimit = 60; render(); $('fi-list').scrollTop = 0; };
    $('fi-list').addEventListener('scroll', () => { lastScroll = performance.now(); const L2 = $('fi-list'); if (mode === 'bew' && L2.scrollTop + L2.clientHeight > L2.scrollHeight - 120 && $('fi-list').querySelector('[data-more]')) { plimit += 60; render(true); } }, { passive: true });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); } });
    $('fi-x').onclick = close; $('fi-pw').onclick = () => { const on = !pinWorld(); LSs('fogwick_fipinw', on ? '1' : '0'); $('fi-pw').setAttribute('aria-pressed', on); try { ui.toast(tr('pinW') + ': ' + tr(on ? 'an' : 'aus')); } catch (e) { /* egal */ } overlay(); };
    card.querySelector('.fi-chips:not(.fi-pchips)').onclick = e => { const b = e.target.closest('button'); if (!b) return; chip = b.dataset.c; typeSel = null; render(); $('fi-list').scrollTop = 0; };
    card.querySelector('.fi-sug').onclick = e => { const b = e.target.closest('button'); if (!b) return; typeSel = typeSel === b.dataset.t ? null : b.dataset.t; render(); $('fi-list').scrollTop = 0; };
    card.querySelector('.fi-sort:not(.fi-psort)').onclick = e => { const b = e.target.closest('button'); if (!b) return; sortK = b.dataset.s; LSs('fogwick_fisort', sortK); render(); $('fi-list').scrollTop = 0; };
    $('fi-list').onclick = e => { const fb = e.target.closest('.fi-fn'); if (fb && fb.dataset.ueb) { const a = fb.dataset.ueb; close(); ui.laeden({ art: a }); return; }   /* LADEN */ if (fb) { const f = SUCHWORT.fns(query)[+fb.dataset.fn]; if (f) { close(); f.go(); } return; }   // SUCHE
      const mo = e.target.closest('[data-more]'); if (mo) { plimit += 60; render(true); return; } const ak = e.target.closest('[data-akte]'); if (ak) { pselId = +ak.dataset.akte; pickP(pselId); return; } const pr = e.target.closest('[data-pid]'); if (pr) { pickP(+pr.dataset.pid); return; } const pn = e.target.closest('[data-pin]'); if (pn) { e.stopPropagation(); togglePin(+pn.dataset.pin); return; } const o = e.target.closest('[data-open]'); if (o) { const b = G.S.b.find(x => x.id === +o.dataset.open); if (b) openBuilding(b); return; } const r = e.target.closest('.fi-r'); if (r) pick(+r.dataset.id); };
    lastHtml = ''; setMode(mode); syncBtn();
    clearInterval(refT); refT = setInterval(() => { if (!card) return clearInterval(refT); if (visible($('sheet')) || (window.STORY && STORY.showing)) { close(); return; } if (document.activeElement === q) return; if (mode === 'bew' && (performance.now() - lastScroll < 1500 || ++refN % 4)) return; render(); }, 1500);
    try { window.SND && SND.play && SND.play('klick'); } catch (e) { /* egal */ }
  }
  function close() {
    clearInterval(refT); kbStop(); if (card) card.remove(); card = null; selId = 0; pselId = 0; plimit = 60; lastHtml = '';
    if (mark) mark.t0 = Math.min(mark.t0, performance.now() - 2600);   // Markierung blendet kurz aus
    syncBtn();
  }

  // ---------- iPhone-Tastatur: Panel sitzt über der Tastatur (wie baumenu.js) ----------
  let kbOn = false, kbOff = 0; const vv = window.visualViewport;
  const kbFit = () => { if (!kbOn || !card || !vv) return; const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop); if (window.scrollY || document.documentElement.scrollTop) window.scrollTo(0, 0);
    if (kb < 80) { for (const k of ['bottom', 'top', 'height', 'max-height', 'min-height']) card.style.removeProperty(k); document.body.classList.remove('fikbd'); return; } document.body.classList.add('fikbd');
    card.style.setProperty('bottom', kb + 6 + 'px', 'important'); card.style.setProperty('top', 'auto', 'important'); card.style.setProperty('height', 'auto', 'important'); card.style.setProperty('max-height', Math.max(170, vv.height - 12) + 'px', 'important'); if (innerWidth > innerHeight) card.style.setProperty('min-height', Math.min(vv.height - 12, 220) + 'px', 'important'); else card.style.setProperty('min-height', Math.min(vv.height - 12, 300) + 'px', 'important'); };
  function kbStart() { if (kbOn || !card) return; kbOn = true; document.body.classList.add('fikbd'); kbFit(); setTimeout(kbFit, 120); setTimeout(kbFit, 400); }
  function kbStop() { kbOn = false; document.body.classList.remove('fikbd'); if (card) for (const k of ['bottom', 'top', 'height', 'max-height', 'min-height']) card.style.removeProperty(k); window.scrollTo(0, 0); }
  addEventListener('focusin', e => { if (e.target && e.target.id === 'fiq' && matchMedia('(pointer:coarse)').matches) { clearTimeout(kbOff); kbStart(); } });
  addEventListener('focusout', e => { if (e.target && e.target.id === 'fiq') { clearTimeout(kbOff); kbOff = setTimeout(() => { const a = document.activeElement; if (!a || a.id !== 'fiq') kbStop(); }, 150); } });
  if (vv) { vv.addEventListener('resize', kbFit); vv.addEventListener('scroll', kbFit); }

  // ---------- Lupen-Knopf ----------
  let btn = null;
  function syncBtn() {
    if (!btn) { if (!document.body) return; css(); btn = document.createElement('button'); btn.id = 'fi-btn'; btn.innerHTML = '<img src="' + lupe() + '" alt="">'; btn.onclick = e => { e.stopPropagation(); open(); }; btn.addEventListener('pointerdown', e => e.stopPropagation()); document.body.appendChild(btn); }
    btn.setAttribute('aria-label', tr('open')); btn.title = tr('open');
    const hide = !!card || busy(); btn.hidden = hide; if (hide) return;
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
        pn.style.setProperty('left', Math.round(left) + 'px', 'important'); pn.style.setProperty('top', Math.round(top) + 'px', 'important');
        pn.style.setProperty('max-height', Math.max(44, Math.round(lim2 - top)) + 'px', 'important');
      }
    } catch (e) { /* egal */ }
  }
  setInterval(lrTick, 250); addEventListener('resize', () => setTimeout(lrTick, 50));
  window.LRAIL = { tick: lrTick, base: lrBase, TOP: LR_TOP, STEP: LR_STEP };
  addEventListener('keydown', e => { if (card || e.target.matches && e.target.matches('input,textarea')) return; if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!busy()) { e.preventDefault(); open(); } } });

  window.FINDER = { flyTo, markB, /* LADEN: Hinzoomen aus der Übersicht */ open, close, get isOpen() { return !!card; }, matchTypes, search(q) { if (!card) open(); if (!card) return; $('fiq').value = q; query = q; typeSel = null; selId = 0; render(true); }, pick, get sel() { return selId; }, get psel() { return pselId; }, setMode, pickP, grenzen, get why() { return busy(); } };
})();
