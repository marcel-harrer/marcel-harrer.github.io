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
      dienst: 'Dienst', perDay: '{g} G/Tag', openB: 'Öffnen', tip: 'Tippen: hinfahren · nochmal tippen: öffnen', unter: 'Unterhalt', pinned: 'Angepinnt', rest: 'Alle Treffer', pin: 'Anpinnen', unpin: 'Lösen', pinMax: 'Höchstens 12 Stecknadeln', pinW: 'Stecknadeln in der Stadt', an: 'an', aus: 'aus', ok: 'läuft gut', mid: 'geht so', bad: 'läuft schlecht' },
    en: { open: 'Find buildings', ph: 'Search … e.g. doctor, food, disco', close: 'Close', all: 'All', wohnen: 'Homes', laeden: 'Shops', essen: 'Food', dienste: 'Services', freizeit: 'Leisure', betriebe: 'Works',
      sum: '{n} buildings', sum1: '1 building', sumL: '{n} shops', sumL1: '1 shop', avg: 'avg {g} G/day', sE: 'Income', sN: 'Name', sD: 'Nearby', lv: 'Level {n}', res: '{n}/{c} residents', staff: '{n}/{c} staff',
      none: 'Nothing found. Try “shop”, “food” or “house”.', empty: 'None of these in town yet.', leer: 'Idle: no operator', zu: 'Closed', noStaff: 'Idle: no staff', noRes: 'Empty: nobody lives here',
      dienst: 'Service', perDay: '{g} G/day', openB: 'Open', tip: 'Tap: go there · tap again: open', unter: 'upkeep', pinned: 'Pinned', rest: 'All results', pin: 'Pin', unpin: 'Unpin', pinMax: 'At most 12 pins', pinW: 'Pins in town', an: 'on', aus: 'off', ok: 'doing well', mid: 'so-so', bad: 'doing badly' },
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
  const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`´]/g, '').replace(/[^a-z0-9 ]+/g, ' ');
  let IDX = null;
  function index() {
    if (IDX) return IDX; IDX = {}; const I = window.I18N || {};
    const ids = new Set(Object.keys(SYN)); for (const k in CH) for (const t of CH[k]) ids.add(t);
    for (const id of ids) {
      let w = (SYN[id] || '') + ' ' + id;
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
        if (!best) for (const [g, k] of GROUP) if (CH[k].includes(id) && norm(g).split(' ').some(s => s === w || (w.length >= 3 && s.startsWith(w)))) { best = 1; break; }
        if (!best) { tot = 0; break; } tot += best;
      }
      if (tot) out[id] = tot;
    }
    return out;
  }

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
    const amp = inc == null ? '' : kind === 'idle' || pot <= 0 ? 'bad' : inc / pot >= 0.6 ? 'ok' : inc / pot >= 0.3 ? 'mid' : 'bad';
    let vn = ''; try { const v = window.VIERTEL && VIERTEL.of(b.id); if (v && v.name) vn = v.name; } catch (e) { /* egal */ }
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
    const col = new Intl.Collator(L());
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

  function render(force) {
    if (!card) return; const { out, sug } = list();
    const withInc = out.filter(o => o.inc != null), avg = withInc.length ? withInc.reduce((s, o) => s + o.inc, 0) / withInc.length : null;
    const isShop = chip === 'laeden' || (query && GROUP[0][0].split(' ').includes(norm(query).trim()));
    const sum = (out.length === 1 ? tr(isShop ? 'sumL1' : 'sum1') : tr(isShop ? 'sumL' : 'sum', { n: out.length })) + (avg != null ? ' · ' + tr('avg', { g: (avg >= 0.5 ? '+' : '') + fmt(avg) }) : '');
    card.querySelector('.fi-sum span').textContent = sum;
    const sg = card.querySelector('.fi-sug'), sh = sug.length > 1 || typeSel ? sug.map(([t, n]) => '<button data-t="' + t + '"' + (typeSel === t ? ' class="on"' : '') + '>' + esc(typeName(t)) + ' (' + n + ')</button>').join('') : '';
    if (sg.innerHTML !== sh) sg.innerHTML = sh;
    for (const b of card.querySelectorAll('.fi-chips button')) b.classList.toggle('on', b.dataset.c === chip);
    for (const b of card.querySelectorAll('.fi-sort button')) b.classList.toggle('on', b.dataset.s === sortK);
    const P = pins(), pd = out.filter(o => P.includes(o.b.id)), rest = out.filter(o => !P.includes(o.b.id));
    let html = out.length ? '' : '<p class="fi-msg">' + esc(query ? tr('none') : tr('empty')) + '</p>';
    if (pd.length) html += '<h4><img src="' + pinImg() + '" alt="">' + esc(tr('pinned')) + ' (' + pd.length + ')</h4>' + pd.map(rowHtml).join('') + (rest.length ? '<h4>' + esc(tr('rest')) + '</h4>' : '');
    html += rest.map(rowHtml).join('');
    if (html !== lastHtml || force) { const ls = $('fi-list'), st = ls.scrollTop; ls.innerHTML = html; ls.scrollTop = st; lastHtml = html; }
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
    const d = D(b), cx = (b.x + (d.w || 1) / 2) * 16, cy = (b.y + (d.h || 1) / 2) * 16;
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
    if (mark && !G.S.b.includes(mark.b)) mark = null;
    if (mark) {
      const age = (now - mark.t0) / 1000, keep = card && mark.b.id === selId;
      if (!keep && age > 3.2) mark = null;
      else {
        more = true; const fade = keep ? (age < 3.2 ? 1 : 0.55) : Math.min(1, (3.2 - age) / 0.6), pulse = 0.65 + 0.35 * Math.sin(age * 7);
        const b = mark.b, d = D(b), w = d.w || 1, h = d.h || 1, C = [[b.x, b.y], [b.x + w, b.y], [b.x + w, b.y + h], [b.x, b.y + h]].map(([a, c]) => G.clientOf(a * 16, c * 16, 0));
        x.lineJoin = 'miter'; x.beginPath(); C.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath();
        x.globalAlpha = fade * 0.18 * pulse; x.fillStyle = '#f6c843'; x.fill();
        x.globalAlpha = fade * 0.9; x.lineWidth = 5; x.strokeStyle = '#5a3010'; x.stroke();
        x.globalAlpha = fade * pulse; x.lineWidth = 2.5; x.strokeStyle = '#f6c843'; x.stroke();
        // Pixel-Pfeil über dem Gebäude (zeigt auch auf kleine, verdeckte Gebäude)
        const top = G.clientOf((b.x + w / 2) * 16, (b.y + h / 2) * 16, 26 + Math.max(w, h) * 10), u = Math.max(3, Math.round((C[2][1] - C[0][1]) / 18)), bob = Math.round(Math.sin(age * 5) * 2) * u / 2;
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
    if (card) return; if (busy()) return; css(); index();
    card = document.createElement('div'); card.id = 'fi-card'; card.setAttribute('role', 'dialog');
    card.innerHTML = '<div class="fi-top"><img src="' + lupe() + '" alt=""><input id="fiq" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(tr('ph')) + '"><button id="fi-x" aria-label="' + esc(tr('close')) + '">✕</button></div>'
      + '<div class="fi-chips">' + CHIPS.map(c => '<button data-c="' + c + '">' + esc(tr(c)) + '</button>').join('') + '</div><div class="fi-sug"></div>'
      + '<div class="fi-sum"><span></span><div class="fi-sort"><button data-s="inc">' + esc(tr('sE')) + '</button><button data-s="name">' + esc(tr('sN')) + '</button><button data-s="dist">' + esc(tr('sD')) + '</button></div><button id="fi-pw" aria-pressed="' + pinWorld() + '" title="' + esc(tr('pinW')) + '" aria-label="' + esc(tr('pinW')) + '"><img src="' + pinImg() + '" alt=""></button></div>'
      + '<div id="fi-list"></div><div class="fi-tip">' + esc(tr('tip')) + '</div>';
    document.body.appendChild(card);
    const q = $('fiq'); q.value = query;
    for (const ev of ['pointerdown', 'touchstart', 'wheel', 'mousedown']) card.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    card.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(); }, true);
    q.oninput = () => { query = q.value; typeSel = null; selId = 0; render(); $('fi-list').scrollTop = 0; };
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); } });
    $('fi-x').onclick = close; $('fi-pw').onclick = () => { const on = !pinWorld(); LSs('fogwick_fipinw', on ? '1' : '0'); $('fi-pw').setAttribute('aria-pressed', on); try { ui.toast(tr('pinW') + ': ' + tr(on ? 'an' : 'aus')); } catch (e) { /* egal */ } overlay(); };
    card.querySelector('.fi-chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; chip = b.dataset.c; typeSel = null; render(); $('fi-list').scrollTop = 0; };
    card.querySelector('.fi-sug').onclick = e => { const b = e.target.closest('button'); if (!b) return; typeSel = typeSel === b.dataset.t ? null : b.dataset.t; render(); $('fi-list').scrollTop = 0; };
    card.querySelector('.fi-sort').onclick = e => { const b = e.target.closest('button'); if (!b) return; sortK = b.dataset.s; LSs('fogwick_fisort', sortK); render(); $('fi-list').scrollTop = 0; };
    $('fi-list').onclick = e => { const pn = e.target.closest('[data-pin]'); if (pn) { e.stopPropagation(); togglePin(+pn.dataset.pin); return; } const o = e.target.closest('[data-open]'); if (o) { const b = G.S.b.find(x => x.id === +o.dataset.open); if (b) openBuilding(b); return; } const r = e.target.closest('.fi-r'); if (r) pick(+r.dataset.id); };
    lastHtml = ''; render(true); syncBtn();
    clearInterval(refT); refT = setInterval(() => { if (!card) return clearInterval(refT); if (visible($('sheet')) || (window.STORY && STORY.showing)) { close(); return; } if (document.activeElement !== q) render(); }, 1500);
    try { window.SND && SND.play && SND.play('klick'); } catch (e) { /* egal */ }
  }
  function close() {
    clearInterval(refT); kbStop(); if (card) card.remove(); card = null; selId = 0; lastHtml = '';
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
    // freien Platz in der linken Spalte suchen: unter Ziel-Schild, Post-Knopf usw. (alles, was dort oben schon steht)
    const now = performance.now(); if (now - (syncBtn.t || 0) < 900 && btn.style.top) return; syncBtn.t = now;
    const skip = e => e === btn || e.id === 'fi-mark' || e.id === 'game' || e.tagName === 'CANVAS' || e === document.body || e === document.documentElement || btn.contains(e);
    const iv = [];
    for (let y = 52; y < innerHeight - 56; y += 6) {
      for (const xx of [20, 50]) { const hit = document.elementsFromPoint(xx, y).find(e => !skip(e) && e.getBoundingClientRect().height < 140 && getComputedStyle(e).pointerEvents !== 'none' && !(e.closest && e.closest('#toasts,#banner,#rot'))); if (hit) { const r = hit.getBoundingClientRect(); iv.push([r.top, r.bottom]); y = Math.max(y, r.bottom - 4); break; } }
    }
    // erste Lücke von 50 px (+ je 8 px Abstand) unterhalb der obersten Leiste
    let top = 60; for (let k = 0; k < 30; k++) { const c = iv.find(([a, b2]) => a < top + 58 && b2 > top - 8); if (!c) break; top = c[1] + 10; }
    btn.style.top = Math.round(top) + 'px';
  }
  setInterval(syncBtn, 300);
  addEventListener('keydown', e => { if (card || e.target.matches && e.target.matches('input,textarea')) return; if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!busy()) { e.preventDefault(); open(); } } });

  window.FINDER = { open, close, get isOpen() { return !!card; }, matchTypes, search(q) { if (!card) open(); if (!card) return; $('fiq').value = q; query = q; typeSel = null; selId = 0; render(true); }, pick, get sel() { return selId; }, get why() { return busy(); } };
})();
