// Bedienoberfläche Fogwick (Arbeitstitel Nebeltal; Originalsprache Englisch, Deutsch ist Übersetzung) (HTML über dem Spielbild) – Agent KUNST
// Robust gebaut: jede Tafel prüft, ob die Logik-Funktionen (G.…, STORY, PEOPLE) schon da sind.
// Liefert: ui.dialog (Questfenster), ui.file (Akte), ui.taxes / ui.balance (Steuern + Monatsbilanz), ui.queue (Zuzügler),
// Baumenü mit Kategorien + Unter-Reitern, Kopfzeile mit Kalender/Einwohner/Herz/Ansehen, Anheften von Personen.
{
const $ = id => document.getElementById(id);
const GAME_VERSION = window.GAME_VERSION = '0.30';   // Spielversion – hier und in ../../menu.js (VERSION) ändern
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let sheetKind = null, sheetObj = null, newConfirm = false, sheetT = 0;
const GG = () => window.G || {};
// 32-SCHRIFT: „Größere Schrift“ (Hauptmenü menu.js bzw. Spiel-Menü, localStorage fogwick_settings.big) gilt im ganzen Spiel.
// Zentral: <html class="fw-big"> setzt --fzg (1,18; kleine Bildschirme 1,15). Jede Schriftgröße/Zeilenhöhe in px aus allen Stylesheets
// (auch später nachgeladenen) wird einmal zu calc(Npx * var(--fzg, 1)) – AUS = 1 = genau wie vorher. Firmen-Menü (firmen.js) rechnet mit --fz = --fzg.
const SCHRIFT = window.SCHRIFT = (() => {
  const K = 'fogwick_settings', RX = /^(-?\d*\.?\d+)px$/, done = new WeakSet();
  const get = () => { try { return !!JSON.parse(localStorage.getItem(K) || '{}').big; } catch (e) { return false; } };
  const fix = rules => { for (const r of rules) { const s = r.style; if (s && r.type === 1) for (const p of ['font-size', 'line-height']) { const v = s.getPropertyValue(p), m = v && RX.exec(v.trim()); if (m && +m[1]) s.setProperty(p, 'calc(' + m[1] + 'px * var(--fzg, 1))', s.getPropertyPriority(p)); }
    if (r.cssRules && r.cssRules.length) fix(r.cssRules); } };
  const scan = () => { for (const sh of document.styleSheets) { if (done.has(sh)) continue; let rs = null; try { rs = sh.cssRules; } catch (e) { /* fremde Datei */ } done.add(sh); if (rs) try { fix(rs); } catch (e) { /* egal */ } } };
  let q = 0; const bald = () => { if (q) return; q = 1; Promise.resolve().then(() => { q = 0; scan(); }); };
  const css = document.createElement('style'); css.id = 'k32schrift';
  css.textContent = ':root{--fzg:1}html.fw-big{--fzg:1.18}@media (max-width:420px),(max-height:460px){html.fw-big{--fzg:1.15}}'
    + 'html.fw-big #sheet .row,html.fw-big #sheet .kgo-r,html.fw-big .tabs{flex-wrap:wrap}';   /* Knopfreihen brechen um statt überzulaufen */
  document.head.appendChild(css);
  const apply = () => { document.documentElement.classList.toggle('fw-big', get()); };
  const set = v => { let o = {}; try { o = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { o = {}; } o.big = !!v; try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { /* egal */ } apply(); };
  apply(); scan();
  try { new MutationObserver(bald).observe(document.head, { childList: true, subtree: true, characterData: true }); } catch (e) { /* egal */ }
  const boot = () => { try { new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeName === 'STYLE' || n.nodeName === 'LINK') return bald(); }).observe(document.body, { childList: true }); } catch (e) { /* egal */ } scan(); };
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
  setInterval(scan, 2000);   /* Sicherheitsnetz (kostet fast nichts: nur neue Stylesheets) */
  addEventListener('storage', e => { if (e.key === K) apply(); });
  return { get on() { return get(); }, set, apply, scan };
})();
const has = k => (I18N[LANG] && I18N[LANG][k] !== undefined) || I18N.de[k] !== undefined;
const tt = (...ks) => { for (const k of ks) if (has(k)) return t(k); return null; };
const T = (k, p) => { try { return t(k, p); } catch (e) { return k; } };
const safe = (fn, def) => { try { const v = fn(); return v === undefined ? def : v; } catch (e) { return def; } };
const fmt = n => { n = Math.round(+n || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, LANG === 'en' ? ',' : '.'); };

// ---------- Texte (Präfix k_) ----------
Object.assign(I18N.de, {
  k_title: "Fogwick", k_sub: 'Geheimnisse einer Kleinstadt', k_next: 'weiter', k_ok: 'Alles klar', k_close: 'Schließen', k_letter: 'Brief', k_quest: 'Aufgabe', k_questDone: 'Geschafft!', k_reward: 'Belohnung: {g} G',
  k_tOver: 'Übersicht', k_tWish: 'Wünsche & Ziele', k_tLook: 'Aussehen', k_tChar: 'Charakter', k_tLike: 'Vorlieben', k_tDis: 'Mag nicht', k_tSat: 'Zufriedenheit', k_tHome: 'Wohnsituation', k_tWork: 'Arbeit & Geld', k_tFr: 'Freunde & Familie', k_back: 'Zurück', k_typ: 'Typ', k_noHome: 'ohne Zuhause', k_rentL: 'Miete', k_dayS: 'Tag', k_mates: 'Wohnt mit', k_alone: 'allein', k_shift: 'Arbeitszeit', k_fam: 'Familie', k_wNow: 'Aktuelle Wünsche', k_noWish: 'Im Moment wunschlos.', k_goal: 'Lebensziel', k_perf: 'Leistung', k_favPlace: 'Lieblingsplatz', k_crush: 'heimlich verknallt in {n}',
  k_now: 'gerade:', k_mood: 'Stimmung', k_form: 'Tagesform', k_traits: 'Eigenschaften', k_unknown: 'noch unbekannt – lern die Person besser kennen', k_interests: 'Interessen', k_marks: 'Erkennungszeichen', k_friends: 'Freunde', k_foes: 'Streit mit', k_mem: 'Erinnerungen', k_noMem: 'Noch nichts Besonderes erlebt.', k_noFriends: 'Noch keine Freunde.', k_wish: 'Wunsch',
  k_follow: 'Verfolgen', k_unfollow: 'Nicht mehr folgen', k_pin: 'Anheften', k_pinAnt: 'Antrag im Rathaus', k_unpin: 'Lösen', k_pinFull: 'Höchstens 5 Leute anheften.', k_age: '{n} Jahre', k_account: 'Konto', k_stress: 'Stress', k_home: 'wohnt', k_work: 'Arbeit', k_inQueue: 'wartet auf ein Zuhause',
  k_taxes: 'Steuern', k_balance: 'Bilanz', k_taxGrund: 'Grundsteuer (Wohnen)', k_taxGewerbe: 'Gewerbesteuer (Betriebe)', k_taxHint: 'Hohe Steuern füllen die Kasse, drücken aber die Stimmung. Niedrige Steuern locken Leute an.', k_taxLow: 'Die Leute freuen sich.', k_taxMid: 'Das finden die meisten gerecht.', k_taxHigh: 'Es wird gemurrt.', k_taxMax: 'Das gibt Ärger!',
  k_thisMonth: 'Dieser Monat', k_sum: 'Summe', k_history: 'Verlauf', k_noHist: 'Nach dem ersten Monat erscheint hier der Verlauf.', k_cash: 'Kasse', k_today: 'Heute', k_pop: 'Einwohner', k_herz: 'Herz des Tals', k_ansehen: 'Ansehen', k_stage: 'Stufe',
  k_queue: 'Zuzügler', k_queueHint: 'Diese Leute möchten nach Fogwick ziehen. Such ihnen ein passendes Zuhause.', k_queueEmpty: 'Gerade wartet niemand. Mehr Ansehen lockt neue Leute an.', k_family: 'Familie {n}', k_savings: 'Erspartes', k_waits: 'wartet noch {n} Tage', k_waits1: 'reist morgen weiter', k_take: 'Aufnehmen', k_fits: 'passt zum Wunsch', k_noHome: 'Kein passendes Zuhause frei – bau Wohnraum.', k_reject: 'Absagen', k_later: 'Später', k_free: '{n} frei', k_rent: '{m} G Miete',
  k_all: 'Alle', k_size: 'Größe', k_perTile: 'pro Feld', k_gratis: 'gratis', k_empty: 'Hier gibt es noch nichts zu bauen.', k_needStage: 'ab Stufe „{n}“', k_needBak: 'wenn die Bäckerei läuft', k_favCol: 'Lieblingsfarbe', k_favNot: '(trägt heute etwas anderes)', k_monthHH: 'Monat (Haushalt)', k_sit: 'Wohnsituation', k_flat: 'Wohnung', k_flats: 'Wohnungen', k_lockWhy: 'Gesperrt bis Stufe „{s}“.', k_lockNeed: 'Dafür nötig: {p} Einwohner (jetzt {pn}), Ansehen {a} (jetzt {an}).', k_lockFest: 'Und ein Fest.', k_poorX: 'Zu wenig Geld (es fehlen {g} G).', k_folBar: 'Du folgst:', k_qDone: '{n} von {m} erledigt', k_qNext: 'Danach', k_qNow: 'Jetzt', k_qSide: 'Nebenaufgabe', k_homes: 'Platz für {n}', k_jobs: 'Jobs: {n}', k_profit: '+{n} G/Monat', k_rentM: '{n} G Miete',
  k_roadHint: 'Straße legen – tippen oder ziehen', k_removeHint: 'Entfernen – tippen oder ziehen', k_paintHint: 'Setzen – tippen oder ziehen', k_done: 'Fertig',
  k_residents: 'Bewohner', k_staff: 'Personal', k_noise: 'Lärm', k_fumes: 'Abgas', k_charm: 'Anziehung', k_land: 'Lage', k_restore: 'Herrichten ({g} G)', k_tear: 'Abreißen', k_customers: 'Kunden heute', k_earned: 'Einnahmen',
  k_regie: 'Regie-Momente', k_volM: 'Musik', k_volS: 'Töne', k_quests: 'Aufgaben', k_menu: 'Menü', k_main: 'Hauptmenü', k_sound: 'Ton', k_on: 'an', k_off: 'aus', k_lang: 'Sprache', k_version: "Fogwick 1985 – Geheimnisse einer Kleinstadt · Version " + GAME_VERSION, k_fonts: 'Schriften: Jersey 10, VT323 (SIL Open Font License)', k_pins: 'Angeheftet',
  k_cat_living: 'Wohnen', k_cat_farm: 'Land', k_cat_shops: 'Läden', k_cat_food: 'Essen', k_cat_fun: 'Freizeit', k_cat_services: 'Dienste', k_cat_public: 'Öffentlich', k_cat_industry: 'Industrie', k_cat_roads: 'Straßen', k_cat_land: 'Landschaft', k_cat_deco: 'Deko',
});
Object.assign(I18N.en, {
  k_title: "Fogwick", k_sub: 'Small Town Secrets', k_next: 'next', k_ok: 'All right', k_close: 'Close', k_letter: 'Letter', k_quest: 'Task', k_questDone: 'Done!', k_reward: 'Reward: {g} G',
  k_tOver: 'Overview', k_tWish: 'Wishes & goals', k_tLook: 'Looks', k_tChar: 'Character', k_tLike: 'Likes', k_tDis: 'Dislikes', k_tSat: 'Contentment', k_tHome: 'Housing', k_tWork: 'Work & money', k_tFr: 'Friends & family', k_back: 'Back', k_typ: 'Type', k_noHome: 'no home', k_rentL: 'Rent', k_dayS: 'day', k_mates: 'Lives with', k_alone: 'alone', k_shift: 'Working hours', k_fam: 'Family', k_wNow: 'Current wishes', k_noWish: 'No wishes right now.', k_goal: 'Life goal', k_perf: 'Performance', k_favPlace: 'Favourite place', k_crush: 'secretly in love with {n}',
  k_now: 'right now:', k_mood: 'Mood', k_form: 'Form today', k_traits: 'Traits', k_unknown: 'still unknown – get to know this person better', k_interests: 'Interests', k_marks: 'Trademarks', k_friends: 'Friends', k_foes: 'Quarrels with', k_mem: 'Memories', k_noMem: 'Nothing special has happened yet.', k_noFriends: 'No friends yet.', k_wish: 'Wish',
  k_follow: 'Follow', k_unfollow: 'Stop following', k_pin: 'Pin', k_pinAnt: 'Request at the town hall', k_unpin: 'Unpin', k_pinFull: 'You can pin up to 5 people.', k_age: 'age {n}', k_account: 'Savings', k_stress: 'Stress', k_home: 'lives in', k_work: 'Work', k_inQueue: 'waiting for a home',
  k_taxes: 'Taxes', k_balance: 'Balance', k_taxGrund: 'Property tax (homes)', k_taxGewerbe: 'Business tax (shops)', k_taxHint: 'High taxes fill the coffers but dampen the mood. Low taxes attract people.', k_taxLow: 'People are delighted.', k_taxMid: 'Most find that fair.', k_taxHigh: 'There is grumbling.', k_taxMax: 'That means trouble!',
  k_thisMonth: 'This month', k_sum: 'Total', k_history: 'History', k_noHist: 'The history appears here after the first month.', k_cash: 'Funds', k_today: 'Today', k_pop: 'Residents', k_herz: 'Heart of the Valley', k_ansehen: 'Renown', k_stage: 'Stage',
  k_queue: 'Newcomers', k_queueHint: 'These people would like to move to Fogwick. Find them a fitting home.', k_queueEmpty: 'Nobody is waiting right now. More renown attracts new people.', k_family: 'The {n} family', k_savings: 'Savings', k_waits: 'waits {n} more days', k_waits1: 'leaves tomorrow', k_take: 'Welcome', k_fits: 'fits their wish', k_noHome: 'No fitting home is free – build housing.', k_reject: 'Decline', k_later: 'Later', k_free: '{n} free', k_rent: '{m} G rent',
  k_all: 'All', k_size: 'Size', k_perTile: 'per tile', k_gratis: 'free', k_empty: 'Nothing to build here yet.', k_needStage: 'from “{n}” on', k_needBak: 'once the bakery runs', k_favCol: 'Favourite colour', k_favNot: '(wearing something else today)', k_monthHH: 'month (household)', k_sit: 'Housing situation', k_flat: 'Flat', k_flats: 'Flats', k_lockWhy: 'Locked until rank “{s}”.', k_lockNeed: 'You need: {p} residents (now {pn}), renown {a} (now {an}).', k_lockFest: 'And a festival.', k_poorX: 'Not enough money ({g} G short).', k_folBar: 'Following:', k_qDone: '{n} of {m} done', k_qNext: 'Up next', k_qNow: 'Now', k_qSide: 'Side task', k_homes: 'room for {n}', k_jobs: 'Jobs: {n}', k_profit: '+{n} G/month', k_rentM: '{n} G rent',
  k_roadHint: 'Lay road – tap or drag', k_removeHint: 'Remove – tap or drag', k_paintHint: 'Place – tap or drag', k_done: 'Done',
  k_residents: 'Residents', k_staff: 'Staff', k_noise: 'Noise', k_fumes: 'Fumes', k_charm: 'Appeal', k_land: 'Location', k_restore: 'Restore ({g} G)', k_tear: 'Demolish', k_customers: 'Customers today', k_earned: 'Takings',
  k_regie: 'Cinematic moments', k_volM: 'Music', k_volS: 'Sounds', k_quests: 'Tasks', k_menu: 'Menu', k_main: 'Main menu', k_sound: 'Sound', k_on: 'on', k_off: 'off', k_lang: 'Language', k_version: "Fogwick 1985 – Small Town Secrets · Version " + GAME_VERSION, k_fonts: 'Fonts: Jersey 10, VT323 (SIL Open Font License)', k_pins: 'Pinned',
  k_cat_living: 'Housing', k_cat_farm: 'Farming', k_cat_shops: 'Shops', k_cat_food: 'Food', k_cat_fun: 'Leisure', k_cat_services: 'Services', k_cat_public: 'Public', k_cat_industry: 'Industry', k_cat_roads: 'Roads', k_cat_land: 'Scenery', k_cat_deco: 'Decor',
});

const PARTN = { en: { kurz: 'short hair', vokuhila: 'mullet', dauerwelle: 'perm', toupiert: 'teased hair', iro: 'mohawk', pferdeschwanz: 'ponytail', glatze: 'bald', seitenscheitel: 'side parting', locken: 'curls', bob: 'bob', lang: 'long hair', dutt: 'bun', popper: 'floppy fringe', seitenzopf: 'side ponytail', afro: 'afro', halbglatze: 'balding', zoepfe: 'braids', hochsteck: 'updo', igel: 'spiky hair',
    schwarz: 'black', dunkelbraun: 'dark brown', braun: 'brown', hellbraun: 'light brown', blond: 'blond', hellblond: 'light blond', rot: 'red', kupfer: 'copper', grau: 'grey', silber: 'silver', weiss: 'white', pink: 'pink', blau: 'blue', gruen: 'green', lila: 'purple',
    kappe: 'cap', haube: 'beanie', hut: 'hat', strohhut: 'straw hat', kopftuch: 'headscarf', stirnband: 'headband', polizeimuetze: 'police cap', skimaske: 'ski mask', rund: 'round glasses', eckig: 'square glasses', gross: 'big glasses', aviator: 'aviators', wayfarer: 'dark shades', schmal: 'slim shades',
    walkman: 'TapeTrotter', schal: 'scarf', ohrringe: 'earrings', kette: 'necklace', perlenkette: 'pearl necklace', kreuzkette: 'cross necklace', halstuch: 'neckerchief', rucksack: 'backpack', nietenarmband: 'studded wristband', hosentraeger: 'suspenders', uhr: 'wristwatch', anstecker: 'badge', schuerze: 'apron' },
  de: { kurz: 'kurze Haare', vokuhila: 'Vokuhila', dauerwelle: 'Dauerwelle', toupiert: 'toupiert', iro: 'Iro', pferdeschwanz: 'Pferdeschwanz', glatze: 'Glatze', seitenscheitel: 'Seitenscheitel', locken: 'Locken', bob: 'Bob', lang: 'lange Haare', dutt: 'Dutt', popper: 'Popper-Tolle', seitenzopf: 'Seitenzopf', afro: 'Afro', halbglatze: 'Halbglatze', zoepfe: 'Zöpfe', hochsteck: 'Hochsteckfrisur', igel: 'Igelfrisur',
    dunkelbraun: 'dunkelbraun', hellbraun: 'hellbraun', hellblond: 'hellblond', weiss: 'weiß', gruen: 'grün', kappe: 'Kappe', haube: 'Haube', hut: 'Hut', strohhut: 'Strohhut', kopftuch: 'Kopftuch', stirnband: 'Stirnband', polizeimuetze: 'Polizeimütze', skimaske: 'Skimaske', rund: 'runde Brille', eckig: 'eckige Brille', gross: 'große Brille', aviator: 'Pilotenbrille', wayfarer: 'dunkle Sonnenbrille', schmal: 'schmale Sonnenbrille',
    walkman: 'TapeTrotter', schal: 'Schal', ohrringe: 'Ohrringe', kette: 'Kette', perlenkette: 'Perlenkette', kreuzkette: 'Kreuzkette', halstuch: 'Halstuch', rucksack: 'Rucksack', nietenarmband: 'Nietenarmband', hosentraeger: 'Hosenträger', uhr: 'Armbanduhr', anstecker: 'Anstecker', schuerze: 'Schürze' } };
const partName = s => String(s).replace(/[a-zäöüß_]+/gi, w => (PARTN[LANG] && PARTN[LANG][w.toLowerCase()]) || w);
// ---------- kleine Pixel-Symbole (unabhängig von der Schrift) ----------
const PIXPAL = { r: '#e0303a', R: '#8a1420', p: '#ff9ab0', w: '#fff6dc', k: '#1a120c', y: '#ffd23c', Y: '#c9872a', b: '#7ab4dc', B: '#2c58b0', g: '#6fd08a', G: '#2e8a44', n: '#a8703f', N: '#5e3c22', s: '#f6d2b8', e: '#5a4632', c: '#3fe6ff', m: '#ff4fa6' };
const PIX = {
  heart: ['.rr.rr.', 'rprrrrr', 'rprrrrr', '.rrrrr.', '..rrr..', '...r...'], heart0: ['.ee.ee.', 'e..e..e', 'e.....e', '.e...e.', '..e.e..', '...e...'],
  pop: ['..nnn..', '.nsssn.', '.sksks.', '.sssss.', '..sss..', '.BBBBB.', 'BBBBBBB'], star: ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.yy.yy.', 'yy...yy'],
  bag: ['..NNN..', '.N...N.', 'nnnnnnn', 'nYnnnYn', 'nnnnnnn', 'nnnnnnn'], pin: ['..rrr..', '.rprrr.', '.rrrrr.', '..rrr..', '...k...', '...k...', '...k...'], eye: ['.kkkkk.', 'kwwBwwk', 'kwBkBwk', 'kwwBwwk', '.kkkkk.'],
  coin: ['.YYYYY.', 'YyyyyyY', 'YyyYyyY', 'YyyYyyY', 'YyyyyyY', '.YYYYY.'], cal: ['kRkkkRk', 'RRRRRRR', 'wwwwwww', 'wkwkwkw', 'wwwwwww', 'wkwkwww'], cloud: ['..www..', '.wwwww.', 'wwwwwww', '.b.b.b.', 'b.b.b..'], quest: ['...y...', '..yYy..', '.yYYYy.', 'yYYYYYy', '.yYYYy.', '..yYy..', '...y...'],
  lock: ['..kkk..', '.k...k.', '.k...k.', 'YYYYYYY', 'YyyyyyY', 'YyykyyY', 'YyykyyY', 'YYYYYYY'], tick: ['......G', '.....Gg', 'G...Gg.', 'gG.Gg..', '.gGg...', '..g....'],   // 27B-MENSCHEN
  mail: ['wwwwwww', 'wRwwwRw', 'wwRwRww', 'wwwRwww', 'wwwwwww'], house: ['...r...', '..rrr..', '.rrrrr.', 'rrrrrrr', '.wwwww.', '.wnwbw.', '.wnwww.'],
};
const pixC = {};
function pix(id, sc) { const k = id + '|' + (sc || 2); if (pixC[k]) return pixC[k]; const rows = PIX[id] || PIX.star, w = Math.max(...rows.map(r => r.length)), c = document.createElement('canvas'), s = sc || 2; c.width = w * s; c.height = rows.length * s; const g = c.getContext('2d'); rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const col = PIXPAL[r[x]]; if (col) { g.fillStyle = col; g.fillRect(x * s, y * s, s, s); } } }); try { return pixC[k] = c.toDataURL(); } catch (e) { return ''; } }
const ico = (id, sc) => '<img class="kico" alt="" src="' + pix(id, sc) + '">'; window.FWICO = ico;   /* 32-JOB2: gezeichnete Symbole auch für baumenu.js / gebiet.js */
/* 35-KAP: Zähler einer Aufgabe – je offene Bedingung einer, mit Symbol, nie als Summe */
const qIco = n => { try { return '<img class="kico" alt="" src="' + SKIN.iconUrl(n).url + '">'; } catch (e) { return ''; } };
window.QZAHL = q => (q.z || []).map(z => ' <span class="qz">' + (z.k === 'pop' ? qIco('person') : z.k === 'ans' ? qIco('star') : z.k === 'herz' ? qIco('heart') : '') + z.cur + '/' + z.max + (z.k === 'herz' ? '\u00a0%' : '') + '</span>').join('');
const hearts = n => { let s = ''; for (let i = 0; i < 5; i++) s += ico(i < n ? 'heart' : 'heart0'); return '<span class="khearts">' + s + '</span>'; };

// ---------- Ton: leiser Schreibmaschinen-Tick ----------
let AC = null;
function tick() { if (ui.muted || safe(() => SND.vol.sfx, 1) <= 0) return; try { if (!AC) return; if (AC.state === 'suspended') return; const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime; o.type = 'square'; o.frequency.value = 560 + Math.random() * 160; g.gain.setValueAtTime(0.016, t0); g.gain.exponentialRampToValueAtTime(0.0004, t0 + 0.03); o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.035); } catch (e) { /* ohne Ton */ } }
addEventListener('pointerdown', () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { /* egal */ } }, { passive: true });

// ---------- Porträts ----------
const MOOD2P = { lachen: 'froh', nett: 'froh', herz: 'froh', verknallt: 'froh', musik: 'froh', super: 'froh', gut: 'froh', froh: 'froh', naja: 'traurig', traurig: 'traurig', mies: 'traurig', schlimm: 'traurig', genervt: 'wuetend', streit: 'wuetend', wut: 'wuetend', angst: 'ueberrascht', idee: 'ueberrascht', frage: 'ueberrascht', ruf: 'ueberrascht', ueberrascht: 'ueberrascht', ok: 'neutral', neutral: 'neutral' };
// PORTRAET: das Bild gehört immer der Person, die spricht/schreibt (pid oder Name, auch „Familie X“) – Rosie nur, wenn Rosie spricht; Fremde ohne Akte bekommen ein festes eigenes Gesicht
function portWho(d) {
  let look = d.portraitLook || d.look || null, person = d.person || null, pidR = 0;   /* 32-PORTRAIT: pidR = echte Bewohner-ID (Akte) */
  if (d.ghost) return { look, person };
  try {
    const G = GG(), ppl = (G && G.S && G.S.people) || [], nmOf = p => (window.PEOPLE && PEOPLE.name) ? PEOPLE.name(p) : ((p.first || '') + ' ' + (p.last || '')).trim(), w = String(d.who || '').trim();
    let p = d.pid ? ppl.find(x => x.id === d.pid) || null : null;
    if (!p && w) p = ppl.find(x => nmOf(x) === w) || null;
    if (!p && w && typeof t === 'function') { const tp = String(t('s_fam', { n: '\u0001' })).split('\u0001'); if (tp.length === 2 && w.startsWith(tp[0]) && w.endsWith(tp[1])) { const ln = w.slice(tp[0].length, w.length - tp[1].length); p = ppl.filter(x => x.last === ln).sort((a, b) => (b.age >= 18) - (a.age >= 18) || (b.age || 0) - (a.age || 0))[0] || null; } }
    if (look && !(p && p.key)) { const N = [], add = o => { for (const k in (o || {})) if (typeof o[k] === 'string') N.push(o[k]); }; add((window.K2TXT || {}).names); add((window.K3TXT || {}).names); for (const m of ((window.STORY_IN || {}).mains || [])) N.push(m.first + ' ' + m.last); if (N.includes(w)) return { look, person }; }   // K3-P1 PORTRAET: Story-Figur mit eigenem Porträt geht immer vor einem gleichnamigen Bewohner
    pidR = p ? p.id : 0;   /* 32-PORTRAIT */
    if (p && !(p.key && look)) return { look: (window.PEOPLE && PEOPLE.lookNow) ? PEOPLE.lookNow(p) : p.look, person: { age: p.age, sex: p.sex }, pid: pidR };   // Hauptfiguren mit eigenem Porträt-Aussehen (K2/K3) behalten es
    if (p && !person) person = { age: p.age, sex: p.sex };
    if (!p && !look && d.stranger && w && window.PEOPLEART && PEOPLEART.random) { let h = 7; for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const fn = w.split(/\s+/)[0], fem = /(a|e|y|ie|ine|een|ice|th|ah|ey|elle|ette|ly|nn)$/i.test(fn) && !/^(Steve|George|Mike|Joe|Dave|Eddie|Jesse|Lee|Andy|Billy|Bobby|Jimmy|Danny|Harvey|Wayne|Neville|Clyde|Luke|Kyle|Jake|Shane|Lance|Bruce|Pete|Abe|Ike|Joshua|Ezra|Elijah|Luca|Nicola)$/i.test(fn); for (let k = 0; k < 24; k++) { look = PEOPLEART.random((h + k * 7717) % 100000); if (!!(look.face && look.face.lashes) === fem && (fem ? /^(dauerwelle|toupiert|pferdeschwanz|bob|lang|dutt|seitenzopf|zoepfe|hochsteck|locken)$/ : /^(vokuhila|seitenscheitel|kurz|popper|igel|glatze|halbglatze)$/).test(look.hair && look.hair.style) && !look.head) break; } if (/kid|teen/.test(look.body)) look.body = 'normal'; person = { age: 30 + h % 35, sex: fem ? 'f' : 'm' }; }
  } catch (e) { /* wie bisher */ }
  if (!person && d.who && /Ros/.test(d.who)) person = { age: 68 };
  return { look, person, pid: pidR };   /* 32-PORTRAIT */
}
function portrait(look, mood, ghost, who) {
  const c = document.createElement('canvas'); c.width = 48; c.height = 48; c.className = 'kpc'; const g = c.getContext('2d');
  try {
    if (ghost && window.CHARS && CHARS.icon) { const i = CHARS.icon('ghost'); g.imageSmoothingEnabled = false; g.drawImage(i, 0, 0, i.width, i.height, 4, 4, 40, 40); return c; }
    if (look && window.PEOPLEART && PEOPLEART.portrait) { g.drawImage(PEOPLEART.portrait(look, MOOD2P[mood] || 'neutral', 48, who && who.age ? { age: who.age, sex: who.sex } : null), 0, 0); return c; }
  } catch (e) { /* Ersatz unten */ }
  // 29-ERZAEHLER: statt Platzhalter-Klötzen ein gezeichnetes Erzähler-Bild (offenes Buch mit Feder, Kerzenlicht)
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R(0, 0, 48, 48, '#3a2a1c'); R(2, 2, 44, 44, '#4a3624'); g.fillStyle = 'rgba(255,210,130,.12)'; g.beginPath(); g.arc(38, 10, 12, 0, 7); g.fill();
  R(37, 9, 3, 9, '#efe4c8'); R(38, 5, 1, 4, '#3a2a1c'); R(37, 3, 3, 3, '#ffd26a'); R(38, 2, 1, 2, '#fff2c0'); R(35, 18, 7, 2, '#8a6a3a');   // Kerze
  R(6, 26, 36, 14, '#6a4426'); R(7, 25, 16, 13, '#f3ead2'); R(25, 25, 16, 13, '#efe4c8'); R(23, 24, 2, 15, '#b89a6a');            // Buch
  R(7, 38, 34, 2, '#4a2e18'); R(22, 39, 4, 2, '#4a2e18');
  for (let i = 0; i < 4; i++) { R(9, 27 + i * 3, 11 - (i === 3 ? 4 : 0), 1, '#8a7a62'); R(27, 27 + i * 3, 12 - (i === 2 ? 5 : 0), 1, '#8a7a62'); }
  R(29, 16, 2, 2, '#e8e0d0'); R(28, 18, 2, 2, '#e8e0d0'); R(27, 20, 2, 2, '#dcd2be'); R(26, 22, 2, 2, '#cfc4ae'); R(25, 24, 1, 2, '#3a2a1c');   // Feder
  R(30, 14, 2, 3, '#f4eee2'); R(31, 12, 1, 3, '#f4eee2'); R(32, 15, 1, 2, '#d8cfbd');
  return c;
}
// FAM: kleine Bildchen für Familien-Chips ohne Porträt – Stein (1902–1979), Koffer (lebt in …), Bilderrahmen im Nebel (Kanon: „fort seit“)
const FAMICO = {};
function famIco(k) {
  const c = document.createElement('canvas'); c.width = 17; c.height = 17; const g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (k === 'fort') { R(5, 3, 7, 1, '#3a3438'); R(4, 4, 9, 1, '#3a3438'); R(3, 5, 1, 9, '#3a3438'); R(13, 5, 1, 9, '#3a3438'); R(4, 5, 9, 9, '#a8a4a0'); R(5, 4, 7, 1, '#c4c0bc'); R(4, 5, 2, 8, '#c4c0bc'); R(11, 6, 2, 8, '#8a8682'); R(6, 7, 5, 1, '#6a6662'); R(6, 9, 4, 1, '#6a6662'); R(2, 14, 13, 1, '#3a3438'); R(2, 13, 2, 1, '#5a9a4a'); R(12, 13, 3, 1, '#5a9a4a'); R(13, 12, 1, 1, '#e8d06a'); R(3, 12, 1, 1, '#d86a8a'); }
  else if (k === 'seit') { R(2, 2, 13, 13, '#5a3a14'); R(3, 3, 11, 11, '#c89a3a'); R(4, 4, 9, 9, '#5a3a14'); R(5, 5, 7, 7, '#b8c0c8'); R(5, 9, 7, 3, '#d8dce0'); R(6, 6, 2, 2, '#e8ecf0'); R(9, 7, 2, 1, '#e8ecf0'); R(3, 3, 1, 1, '#f0c860'); R(13, 13, 1, 1, '#8a6a24'); }
  else { R(3, 6, 11, 8, '#3a2010'); R(4, 7, 9, 6, '#a8683a'); R(4, 7, 9, 1, '#c88a4a'); R(6, 4, 5, 1, '#3a2010'); R(6, 5, 1, 2, '#3a2010'); R(10, 5, 1, 2, '#3a2010'); R(7, 9, 3, 2, '#e0b040'); R(4, 12, 9, 1, '#7a4a24'); }
  return c;
}
const bubbleImg = id => { try { const b = window.BUBBLES && BUBBLES[id]; if (b) { const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); c.className = 'kbub'; return c; } } catch (e) { /* ohne */ } return null; };
// ---------- Stil: dunkles Holz + Messing wie 0.2, dazu 80er-Akzente (Neon-Linien, Papier, Pixelschrift) ----------
const CSS = `
@font-face{font-family:Jx;src:url(font/jersey10-400.woff2) format('woff2');font-display:swap}
@font-face{font-family:Vt;src:url(font/vt323-400.woff2) format('woff2');font-display:swap}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
:root{--ink:#f6e7c4;--wood:#2b1b10;--wood2:#1b110a;--brass:#c9973f;--brass-hi:#f1cf7a;--brass-dk:#6b4a1c;--red:#ff6a5a;--gold:#ffd27a;--pink:#ff4fa6;--cyan:#3fe6ff;--paper:#f6ecd2;--paper2:#e6d6ac;--pink-ink:#7a2e1c}
html,body,button,input{font-family:Jx,Px,ui-monospace,monospace}
html,body{font-size:19px;line-height:1.08;letter-spacing:.2px}
button{font-size:19px;color:var(--ink);background:linear-gradient(#3a2616,#24170d);border:2px solid var(--brass-dk);box-shadow:0 2px 0 #0a0603,inset 0 1px 0 #5a3e22;border-radius:3px}
button:focus-visible{outline:2px solid var(--brass-hi);outline-offset:1px}
button.pri{background:linear-gradient(#e2b456,#a8742a);border-color:#f5d88a;color:#2a1708;box-shadow:0 2px 0 #3a230a,inset 0 1px 0 #fff0b8}
button.ghost{background:linear-gradient(#2a1c12cc,#1b120bcc)}
button.neon{border-color:var(--pink);box-shadow:0 2px 0 #0a0603,0 0 8px #ff4fa666,inset 0 1px 0 #5a3e22}
.kico{image-rendering:pixelated;vertical-align:-2px;height:14px;width:auto}.khearts .kico{margin-right:2px}
.pill,#goal{background:linear-gradient(#2b1b10e6,#1b110ae6);border:2px solid var(--brass-dk);box-shadow:inset 0 1px 0 #5a3e22,0 2px 0 #0a060399;border-radius:3px}
#top{background:linear-gradient(#0b0705cc,#0b070500);font-size:19px}
#speed button.on{background:linear-gradient(#e2b456,#a8742a);border-color:#f5d88a;color:#2a1708}
#stars,.fb,#famelabel,#clock,#sun,#heroes,#bounty{display:none!important}
.qz{display:inline-block;white-space:nowrap;margin-left:3px}.qz .kico{height:16px;width:auto;vertical-align:-3px;margin-right:2px}
#goal{font-size:17px;top:calc(env(safe-area-inset-top) + 84px);border-left:3px solid var(--pink);max-width:min(62vw,360px)}
#khud{position:fixed;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 50px);display:flex;gap:5px;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 16px);pointer-events:none;font-size:17px;z-index:2}
#khud>*{pointer-events:auto;display:flex;align-items:center;gap:5px;min-height:28px;padding:1px 8px;white-space:nowrap;background:linear-gradient(#2b1b10e6,#1b110ae6);border:2px solid var(--brass-dk);border-radius:3px}
#khud button{min-height:28px;font-size:17px}#khud .hb{width:34px;height:6px;background:#120b06;border:1px solid var(--brass-dk)}#khud .hb i{display:block;height:100%;background:linear-gradient(90deg,#ff4fa6,#ff9ab0)}
#khud #kq{border-color:var(--cyan);box-shadow:0 0 8px #3fe6ff55;animation:kpulse 1.2s infinite alternate}@keyframes kpulse{to{box-shadow:0 0 2px #3fe6ff22}}
#kpins{position:fixed;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 124px);display:flex;flex-direction:column;gap:4px;z-index:2}
#kpins button{display:flex;align-items:center;gap:6px;min-height:40px;padding:2px 8px 2px 2px;font-size:16px;text-align:left;max-width:min(46vw,210px)}
#kpins canvas{width:34px;height:34px;image-rendering:pixelated;background:radial-gradient(#4a3420,#24160c);border:1px solid var(--brass-dk)}
#kpins small{display:block;font-size:14px;opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:150px}
#kpins button.fol{border-color:var(--cyan)}
#kpins i.pd{position:absolute;right:-3px;top:-3px;width:12px;height:12px;border-radius:50%;border:2px solid #2a1708;pointer-events:none}#kpins button{position:relative}
#kpins i.pd.r{background:#e04a32;box-shadow:inset 0 2px 0 #ff9a7a}#kpins i.pd.g{background:#4ac06a;box-shadow:inset 0 2px 0 #a8f0b8}#kpins i.pd.y{background:#f0c040;box-shadow:inset 0 2px 0 #fff0a0}
#kpins.kc{flex-wrap:wrap;align-content:flex-start;overflow:visible!important;padding:0!important}#kpins.kc button{width:42px;height:42px;min-height:0!important;padding:2px;justify-content:center;max-width:none}#kpins.kc canvas{width:36px!important;height:36px!important}
#kpins.kc .pl{position:absolute;left:46px;top:50%;transform:translateY(-50%);display:block;max-width:calc(46vw - 50px);padding:2px 8px;white-space:nowrap;font-size:15px;line-height:1.1;text-align:left;pointer-events:none;color:#3b2414;background:var(--pap,#f7e8c4);border:2px solid var(--wood,#8a5228);border-radius:4px;box-shadow:0 0 0 1px var(--woodD,#5a3010),0 2px 0 #2d160666}
#kpins.kc .pl{overflow:hidden;text-overflow:ellipsis}#kpins.kc .pl small{max-width:none;overflow:hidden;text-overflow:ellipsis}#kpins.kc button.auf{border-color:#f5d88a}   /* MELD M3 */
#sheet,#place,#tbar,.toast{background:
  repeating-linear-gradient(90deg,#ffffff05 0 2px,#00000000 2px 7px,#0000000d 7px 8px),
  linear-gradient(#2e1e12f7,#1c120bf7);
  border:2px solid var(--brass);box-shadow:inset 0 0 0 2px #4a3018,inset 0 2px 0 3px #00000040,0 4px 0 #0a0603,0 8px 18px #0008;border-radius:4px}
.toast{box-shadow:inset 0 0 0 1px #4a3018,0 2px 0 #0a0603;font-size:17px}.toast.minor{border-color:var(--brass-dk);font-size:16px}
#sheet{width:min(96vw,760px);max-height:min(70vh,460px);padding:8px 10px 10px;display:flex;flex-direction:column;z-index:20}
#sheet::before{content:"";position:absolute;left:10px;right:10px;top:2px;height:2px;background:linear-gradient(90deg,#ff4fa600,var(--pink),var(--cyan),#3fe6ff00);opacity:.75;pointer-events:none}
#sheet>.body,#sheet>.scroll{overflow:auto;min-height:0;touch-action:pan-y}
@media (max-height:480px) and (min-width:640px){.kbw{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:0 16px;align-items:start}.kbw p{margin:2px 0}.kbw>div:last-child{padding-right:58px}.kbw .kfx{grid-template-columns:auto minmax(0,1fr)}}
#sheet h2{color:var(--brass-hi);text-shadow:0 2px 0 #0a0603;font-size:24px;font-weight:400;margin:0 0 4px;padding-right:48px}#sheet h2 small{font-size:17px;color:var(--ink);opacity:.8}
#sheet h3{margin:8px 0 2px;font-size:18px;font-weight:400;color:var(--brass-hi);border-bottom:1px solid #4a3018}
#sheet p{margin:3px 0}#sheet>p{padding-right:50px}
.x{border-color:var(--brass-dk);width:44px!important;height:44px;min-height:44px!important;right:6px;top:6px;z-index:2}
#sheet.kbig{bottom:calc(env(safe-area-inset-bottom) + 70px);max-height:min(76vh,520px);width:min(96vw,640px)}
/* Baumenü */
#sheet.build{padding:6px 8px 8px;gap:4px;height:min(72vh,470px)}
#sheet.build .bwrap{flex:1}#sheet.build .cards{flex:1}
.bhead{display:flex;gap:6px;align-items:stretch;padding-right:46px;min-height:48px}
.tabs{display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;flex:1;touch-action:pan-x}
.tabs::-webkit-scrollbar,.subs::-webkit-scrollbar{display:none}
.tab{flex:none;display:flex;align-items:center;gap:5px;min-height:46px;padding:2px 9px 2px 5px;font-size:18px;white-space:nowrap;border-radius:4px 4px 0 0;border-bottom-width:0;box-shadow:inset 0 1px 0 #5a3e22}
.tab canvas,.tab img{width:30px;height:30px;image-rendering:pixelated;object-fit:contain}
.tab .sym{width:30px;text-align:center;font-size:20px;line-height:1}
.tab.on{background:linear-gradient(#e2b456,#a8742a);color:#2a1708;border-color:#f5d88a}
.bwrap{border-top:2px solid var(--brass);margin-top:-2px;padding-top:5px;min-height:0;display:flex;flex-direction:column;gap:4px}
.subs{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x;flex:none}
.sub{flex:none;min-height:34px;padding:1px 12px;font-size:17px;border-radius:16px}.sub.on{border-color:var(--pink);color:#fff;box-shadow:0 0 8px #ff4fa655,inset 0 1px 0 #5a3e22}
.cards{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;padding:2px 2px 6px;touch-action:pan-x}
.card{flex:none;width:138px;min-height:176px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:1px;scroll-snap-align:start;padding:5px 5px 6px;text-align:center;position:relative;font-size:16px;
  background:linear-gradient(#3a2818,#24170d);border:2px solid var(--brass-dk);border-radius:4px}
.card .pic{width:100%;height:66px;display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(ellipse at 50% 85%,#4a6a4a66,#00000000 70%);margin-bottom:2px}
.card .pic img{max-width:100%;max-height:66px;image-rendering:pixelated}
.card b{font-size:19px;line-height:1;color:#fff3d6;font-weight:400}
.card .eff{font-size:15px;opacity:.85;line-height:1.02;min-height:2em;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.card .facts{font-size:15px;color:#bfe6c8;line-height:1}
.card .cost{color:var(--gold);font-size:19px;margin-top:auto}
.card .per{font-size:14px;opacity:.8}
.card.poor .cost{color:var(--red)}
.card.locked{filter:grayscale(.85) brightness(.7)}.card.locked .lock{display:block}
.card .lock{display:none;position:absolute;left:4px;right:4px;top:6px;background:#0b0705e6;border:1px solid var(--brass-dk);color:#e8d6b0;font-size:15px;padding:2px 4px;border-radius:3px}
.card:active{transform:translateY(2px)}
.empty{opacity:.7;padding:20px;text-align:center;grid-column:1/-1;width:100%}
#tbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 70px);display:flex;gap:8px;align-items:center;padding:6px 8px;max-width:calc(100vw - 16px);z-index:20}
#tbar img,#place img{width:38px;height:38px;image-rendering:pixelated;object-fit:contain}
#tbar .txt{display:flex;flex-direction:column;font-size:17px;line-height:1.05;min-width:0}#tbar .txt small{color:var(--gold);font-size:16px}#tbar .txt.poor small{color:var(--red)}
.kfol-pin{display:inline-flex;align-items:center;gap:3px;margin:0 6px;padding:1px 7px;border:2px solid #8a6a34;border-radius:3px;background:#fff6dc;color:#4a2a12;font-size:.85em}.kfol-pin.on{background:#ffd98a}
#place{padding:6px 8px;max-width:calc(100vw - 16px);z-index:20}#placehint{font-size:17px}
/* Questfenster */
body.dlg-open #dock{visibility:hidden}
#kdlgbk{position:fixed;inset:0;z-index:60;background:transparent;touch-action:none}
#kdlg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 6px);width:min(97vw,720px);z-index:61;display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 10px;padding:8px 9px 9px;cursor:pointer;
  background:repeating-linear-gradient(90deg,#ffffff05 0 2px,#00000000 2px 7px,#0000000d 7px 8px),linear-gradient(#34221480,#1c120b80),#2a1a0f;border:3px solid var(--brass);border-radius:6px;box-shadow:inset 0 0 0 2px #4a3018,0 5px 0 #0a0603,0 10px 24px #000a;animation:kup .22s ease-out}
@keyframes kup{from{transform:translate(-50%,24px);opacity:0}}
#kdlg::before{content:"";position:absolute;left:14px;right:14px;top:3px;height:2px;background:linear-gradient(90deg,#ff4fa600,var(--pink),var(--cyan),#3fe6ff00);opacity:.8}
.kd-l{display:flex;flex-direction:column;align-items:center;gap:4px;grid-row:1/3}
.kd-port{position:relative;width:100px;height:100px;border:3px solid var(--brass);border-radius:4px;background:radial-gradient(circle at 50% 40%,#5a4028,#22150b);box-shadow:inset 0 0 0 2px #1a0f08,0 2px 0 #0a0603}
.kd-port .kpc{width:96px;height:96px;display:block;image-rendering:pixelated}
.kd-port .kbub{position:absolute;right:-9px;top:-10px;width:39px;height:48px;image-rendering:pixelated;animation:kbob 1.1s ease-in-out infinite alternate}@keyframes kbob{to{transform:translateY(-3px)}}
.kd-name{max-width:112px;padding:1px 8px;font-size:18px;text-align:center;color:#2a1708;background:linear-gradient(#f1cf7a,#b8862e);border:2px solid #6b4a1c;border-radius:3px;box-shadow:0 2px 0 #0a0603;line-height:1}
/* 32-PORTRAIT */ #kdlg.kd-akt .kd-name{position:relative;padding-right:18px}.kd-lupe{position:absolute;right:2px;top:50%;width:13px;height:13px;margin-top:-7px;image-rendering:pixelated;pointer-events:none}#kdlg.kd-akt .kd-l{cursor:zoom-in}#kdlg.kd-akt .kd-l:active .kd-port{transform:translateY(1px)}#sheet .kdzur{margin:0 46px 4px 0}#sheet .kdzur button{min-height:40px;padding:2px 12px;font-size:16px}
.kd-skip{position:absolute;right:8px;top:-20px;z-index:2;min-height:0;padding:3px 9px;font:inherit;font-size:15px;line-height:1;color:#fff8e6;background:#6a4a24;border:2px solid #3a2410;border-radius:3px;cursor:pointer}.kd-skip[hidden]{display:none}
.kd-paper{position:relative;min-height:92px;padding:8px 14px 16px;color:#2a1c10;font-size:22px;line-height:1.05;border:2px solid #8a6a34;border-radius:3px;
  background:linear-gradient(#fbf3dc,#eadbb2);box-shadow:inset 0 0 0 2px #fff8e455,inset 0 -10px 18px #c9a86a44}
.kd-tag{display:inline-block;margin:0 0 4px -4px;padding:0 8px;font-size:17px;color:#fff;background:linear-gradient(#e0509a,#b03078);border:1px solid #7a1c50;border-radius:2px;box-shadow:0 2px 0 #5a143c}
.kd-tag.done{background:linear-gradient(#58b878,#2e8a4e);border-color:#1c5c30;box-shadow:0 2px 0 #144424}.kd-tag.mail{background:linear-gradient(#6aa8d8,#3a6eb0);border-color:#22467a;box-shadow:0 2px 0 #1a3660}
.kd-tx{white-space:pre-wrap;min-height:2.1em}.kd-goal{margin-top:5px;font-size:19px;color:var(--pink-ink)}
.kd-next{position:absolute;right:10px;bottom:4px;display:flex;align-items:center;gap:6px;font-size:16px;color:#8a6a34}
.kd-next i{width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid #b0306a;animation:kblink .7s steps(2) infinite}@keyframes kblink{50%{transform:translateY(3px)}}
.kd-ch{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;margin-top:7px}
.kd-ch button{min-height:42px;padding:3px 12px;font-size:19px;color:#2a1c10;background:linear-gradient(#fff6dc,#ecd9a6);border:2px solid #6b4a1c;box-shadow:0 2px 0 #0a0603;animation:kpop .18s ease-out backwards}
.kd-ch button:nth-child(2){animation-delay:.05s}.kd-ch button:nth-child(3){animation-delay:.1s}.kd-ch button:nth-child(4){animation-delay:.15s}@keyframes kpop{from{transform:scale(.8);opacity:0}}
.kd-ch button.pri{background:linear-gradient(#e2b456,#a8742a);border-color:#f5d88a}
#kdlg.letter .kd-paper{font-family:Vt,Jx,monospace;font-size:21px;line-height:1.02;background:repeating-linear-gradient(#fffdf2 0 21px,#d8e4f0 21px 22px);border-color:#9aa8b8}
#kdlg.ghost .kd-port{background:radial-gradient(circle at 50% 40%,#2a4a6a,#0c1420);border-color:#8ab4e0}#kdlg.ghost .kd-name{background:linear-gradient(#cfe4ff,#7a9cc8)}
/* Akte */
.kf-tabs{display:flex;gap:3px;margin:6px 0 4px;border-bottom:2px solid var(--brass)}.kf-tabs button{flex:1 1 auto;min-height:38px;padding:2px 5px;font-size:16px;border-radius:4px 4px 0 0;border-bottom:0;opacity:.72;white-space:nowrap}.kf-tabs button.on{opacity:1;background:var(--brass);color:#22150b}
@media (max-width:639px){.kf-r{min-height:292px}}
.kf-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:6px}.kf-tiles button{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:0;min-height:50px;padding:3px 8px;text-align:left;overflow:hidden}.kf-tiles b{font-weight:400;font-size:17px;color:var(--brass-hi);white-space:nowrap}.kf-tiles small{font-size:14px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.kf-subh{display:flex;align-items:center;gap:10px;margin:6px 0 4px;border-bottom:2px solid var(--brass);padding-bottom:4px}.kf-subh button{min-height:38px;padding:2px 10px;font-size:16px}.kf-subh b{font-weight:400;font-size:19px;color:var(--brass-hi)}
.kf-sit{margin:2px 0 4px;padding:3px 8px;border-left:4px solid #ffd27a;background:#00000030}.kf-sit b{font-weight:400;color:#ffd27a}.kf-sit.s-super{border-color:#6fd08a}.kf-sit.s-super b{color:#6fd08a}.kf-sit.s-eng{border-color:#ffb347}.kf-sit.s-eng b{color:#ffb347}.kf-sit.s-not{border-color:#ff6a5a}.kf-sit.s-not b{color:#ff6a5a}
.kunits{display:grid;grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr);gap:2px 8px;font-size:16px;margin:2px 0}.kunits span{color:var(--brass-hi)}.kunits b{font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kunits b.fr{opacity:.6}
.kf-sw{display:inline-block;width:14px;height:14px;border:2px solid #0008;border-radius:3px;margin-right:6px;vertical-align:-2px}
.kf-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;border:1px solid #0008}.chip.no{border-color:#8a3a2a;color:#ffb0a0}
.kf-sat{display:grid;grid-template-columns:auto minmax(50px,1fr) auto;gap:4px 8px;align-items:center;font-size:16px}.kf-sat small{font-size:14px;opacity:.85}
.kf-pane{min-height:150px}.kf-pane h3{margin-top:5px}.kf-wl{list-style:none;margin:2px 0;padding:0}.kf-wl li{margin:2px 0}.kf-kv{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;margin-top:6px;font-size:17px}.kf-kv b{font-weight:400;color:var(--brass-hi)}
.kf-bar.one{grid-template-columns:1fr auto}.kf-pg{display:flex;gap:10px;justify-content:center;align-items:center;margin-top:4px}.kf-pg button{min-width:44px;min-height:36px}.kf-big{display:flex;justify-content:center}.kf-big .kpc{width:112px;height:112px;image-rendering:pixelated}
#sheet.kbig #kfb{overflow:hidden auto}
@media (max-width:639px){#sheet.kbig.file,#sheet.kbig{max-height:min(calc(100vh - 128px),640px)}}
@media (max-width:639px) and (max-height:700px){.kf-r{min-height:0}.kf-fr button{min-height:34px}.kf-fr canvas{width:28px;height:28px}.kf-pane h3{margin:1px 0}.kf-tiles button{min-height:38px;padding:1px 8px}.kf-tiles{gap:4px;margin-top:3px}.kf-tiles b{font-size:16px}.kf-port{width:68px!important;height:68px!important}.kf-port .kpc{width:62px!important;height:62px!important}.kf-pane h3{margin-top:2px}.kf-pane[data-pane="over"] .sm.mut{display:none}.kf-pane[data-pane="over"] .warn{margin:1px 0;font-size:15px;line-height:1.05}.kf-now{margin:2px 0}.kf-tabs{margin:3px 0 2px}.kf-tabs button{min-height:34px}.kf-big .kpc{width:84px;height:84px}}
@media (max-height:480px) and (min-width:640px){.kf-grid{display:grid;grid-template-columns:minmax(0,38%) minmax(0,1fr);gap:12px}.kf-l h2{font-size:22px;line-height:1}.kf-l .kf-sub{font-size:15px;line-height:1.15}.kf-l .kf-now{margin:3px 0}.kf-l .row{flex-wrap:wrap;gap:5px;margin-top:4px}.kf-l .row button{flex:1 1 40%;min-height:36px;font-size:15px;padding:2px 4px;white-space:nowrap}.kf-r{padding-right:50px}.kf-hd{padding-right:0}.kf-l .kf-port{width:72px;height:72px}.kf-l .kf-port .kpc{width:66px;height:66px}.kf-tiles{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:0;gap:4px}.kf-tiles button{min-height:40px;padding:1px 8px}.kf-tiles b{font-size:16px}.kf-tiles small{font-size:13px}.kf-subh{margin-top:0}.kf-subh button{min-height:34px}.kf-tabs{margin-top:0;gap:2px}.kf-tabs button{font-size:13px;min-height:34px;padding:2px 2px;flex:0 1 auto}.kf-big .kpc{width:84px;height:84px}.kf-pane{min-height:0}}
@media (max-width:420px){.kf-tabs button{font-size:14px;padding:2px 2px}}
.kf-hd{display:flex;gap:10px;align-items:flex-start;padding-right:46px}
/* 27B-MENSCHEN: Lebensweg, Siegel, Erreicht, Fragen, Chip-Punkte */.lw-satz{margin:2px 0 3px;font-size:18px;color:#5a300a;font-style:italic}.lw-wort{font-size:15px;color:var(--ink);opacity:.85}.lw-seals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:4px 0}.lw-s{display:flex;flex-direction:column;align-items:center;text-align:center;line-height:1.05;min-width:0}.lw-s img{width:48px;height:48px;image-rendering:pixelated}.lw-s b{font-weight:400;font-size:15px;color:var(--brass-hi);max-width:100%;overflow-wrap:anywhere}.lw-s small{font-size:13px;opacity:.8;max-width:100%;overflow-wrap:anywhere}.lw-s.grau b{opacity:.6;color:var(--ink)}.lw-s small.lw-weg{color:#9a3018;opacity:1}.kf-tiles button.kf-neu{position:relative;background:linear-gradient(#fff1b8,#ffd97a);border-color:#c8901e;box-shadow:0 0 0 2px rgba(240,190,60,.55)}.kf-tiles button.kf-neu small{color:#5a3a0a;opacity:1}.kf-stern{position:absolute;right:6px;top:50%;margin-top:-9px;width:18px;height:18px;image-rendering:pixelated}.kf-tiles button.kf-neu b{padding-right:20px}.lw-sagt{font-size:17px;font-style:italic;margin:2px 0}.lw-lock{display:flex;align-items:center;gap:6px;margin:4px 0;padding:4px 8px;border:1px dashed #8a6a3a;background:#00000030;font-size:16px;opacity:.9}.lw-er{list-style:none;margin:2px 0;padding:0}.lw-er li{display:flex;gap:6px;align-items:flex-start;margin:2px 0;font-size:16px;line-height:1.1}.lw-er li .kico{margin-top:3px;flex:none}.lw-er small{opacity:.75;font-size:14px}.lw-er li.z span{color:#8a5200;font-weight:bold}.lw-q{display:flex;flex-direction:column;gap:6px;margin-top:4px}.lw-qi button{width:100%;min-height:40px;text-align:left;font-size:17px}.lw-qi button small{font-size:13px;opacity:.8}.lw-qi button[disabled]{opacity:.6}.lw-ans{margin:3px 0 0 6px;font-size:16px;font-style:italic;line-height:1.12}.lw-kasse{margin:2px 0 0;opacity:.9}#kfrow button.on{border-color:#f5d88a}
#kpins .lwd{position:absolute;left:3px;bottom:1px;display:flex;gap:2px;padding:1px 2px;background:#1a1008b8;border-radius:2px;pointer-events:none}#kpins .lwd i{display:block;width:7px;height:4px;background:#4a3a2c;border:1px solid #1a1008}#kpins .lwd i.on{background:#c8283a;box-shadow:inset 0 1px 0 #ff8a7a}#kpins.kc .lwd{left:5px;bottom:3px}#kpins.kc .lwd i{width:6px;height:3px}
.kf-port{flex:none;width:100px;height:100px;border:3px solid var(--brass);border-radius:4px;background:radial-gradient(circle at 50% 40%,#5a4028,#22150b);box-shadow:inset 0 0 0 2px #1a0f08}
.kf-port .kpc{width:94px;height:94px;display:block;image-rendering:pixelated}
.kf-hd h2{padding-right:0!important;line-height:1}.kf-sub{font-size:17px;opacity:.85}
.kf-now{font-size:19px}.kf-now b{color:#8a7a5a;font-weight:400}.kf-now span{color:#9dffb0}
.kf-bar{display:grid;grid-template-columns:auto minmax(60px,1fr) auto;gap:2px 8px;align-items:center;font-size:17px;margin-top:3px}
.kbar{display:block;height:9px;background:#0e0805;border:1px solid var(--brass-dk)}.kbar i{display:block;height:100%}
.warn{color:#ff9a8a}.mut{opacity:.72}.sm{font-size:16px}
.chips{display:flex;flex-wrap:wrap;gap:4px;margin:2px 0}.chip{padding:0 8px;font-size:17px;border:1px solid var(--brass-dk);border-radius:10px;background:#3a281888;white-space:nowrap}
.chip.q{border-style:dashed;opacity:.6;letter-spacing:2px}.chip.int{border-color:#3a7a8a;color:#bfeef8}.chip.mk{border-color:#8a3a6a;color:#ffc8e4}
.kf-fr{display:flex;flex-wrap:wrap;gap:6px}.kf-fr button{display:flex;align-items:center;gap:5px;min-height:40px;padding:1px 8px 1px 2px;font-size:17px}
.kf-fr canvas{width:34px;height:34px;image-rendering:pixelated;background:radial-gradient(#4a3420,#24160c)}.kf-fr button.foe{border-color:#8a3a2a}
/* FAM: Familie & Freunde */.kf-fr button span,.kf-fx span{display:flex;flex-direction:column;align-items:flex-start;line-height:1.05}.kf-fr small,.kf-fx small{font-size:13px;opacity:.78}.kf-fr button.self{opacity:1;border-color:#c89a3a;background:#fff6dc;cursor:default}.kf-fx{display:flex;align-items:center;gap:5px;min-height:40px;padding:1px 8px 1px 2px;font-size:17px;border:2px dashed #b89a6a;border-radius:8px;background:#f3e6c8;color:#5a4630}.kf-fx canvas{background:radial-gradient(#e8dcc0,#c8b48c)!important}.kf-fx.st{border-style:solid;border-color:#a8a098;background:#ece6dc}.kf-fx.se{border-color:#c89a3a}.kf-fl{margin:3px 0;font-size:16px;line-height:1.1}.kf-fl button{min-height:34px;padding:2px 10px;font-size:15px}.kf-pane[data-pane=fam] h3,.kf-pane[data-pane=fr] h3{margin:6px 0 3px}.kf-tiles button:last-child:nth-child(odd){grid-column:1/-1}
.kf-mem{margin:2px 0 0;padding:4px 8px 4px 22px;font-family:Vt,Jx,monospace;font-size:18px;line-height:1.02;color:#2a1c10;background:repeating-linear-gradient(#fbf3dc 0 18px,#e4d4a8 18px 19px);border:1px solid #8a6a34;border-radius:2px}
.kf-mem li{margin:0}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
/* Steuern, Bilanz */
.ktabs{display:flex;gap:4px;margin:0 50px 6px 0}.ktabs button{min-height:40px;padding:2px 14px;font-size:20px}.ktabs button.on{background:linear-gradient(#e2b456,#a8742a);color:#2a1708;border-color:#f5d88a}
.ktax{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;align-items:center;margin:6px 0 2px}.ktax b{font-size:24px;color:var(--gold);font-weight:400}
.ktax input{grid-column:1/3;width:100%;height:38px;margin:0;accent-color:#e2b456;touch-action:pan-x}.ktax small{grid-column:1/3;font-size:16px;opacity:.8}
.lrow{position:relative;display:flex;justify-content:space-between;padding:2px 4px;font-size:18px}.lrow i{position:absolute;left:0;bottom:0;height:2px;background:#64aa9c}.lrow i.n{background:var(--red)}
.lrow.tot{border-top:1px solid var(--brass-dk);margin-top:4px;font-size:20px}.pos{color:#9dffb0}.neg{color:var(--red)}
.kchart{width:100%;height:92px;image-rendering:pixelated;background:#150d08;border:1px solid var(--brass-dk);margin-top:2px}
.kstat{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:18px}.kstat b{color:var(--gold);font-weight:400}
/* Zuzügler */
.kq{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 10px;padding:7px;margin:6px 0;color:#2a1c10;background:linear-gradient(#fbf3dc,#eadbb2);border:2px solid #8a6a34;border-radius:3px;box-shadow:0 2px 0 #0a0603;position:relative}
.kq::after{content:"";position:absolute;right:8px;top:6px;width:26px;height:18px;border:2px dashed #b0306a88;border-radius:2px}
.kq .kf-port{width:76px;height:76px}.kq .kf-port .kpc{width:70px;height:70px}.kq h3{margin:0!important;border:0!important;color:#7a2e1c!important;font-size:22px!important;padding-right:34px}
.kq .who{font-family:Vt,Jx,monospace;font-size:18px;line-height:1}.kq .wish{color:#7a2e1c}.kq .row{grid-column:1/3;margin-top:2px}
.kq button{min-height:40px;font-size:18px;color:#2a1c10;background:linear-gradient(#fff6dc,#ecd9a6);border-color:#6b4a1c}.kq button.pri{background:linear-gradient(#e2b456,#a8742a)}.kq button.no{background:transparent;box-shadow:none;border-style:dashed}
.kend{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px}.kend h2{font-size:28px;margin:4px 0}.kend .kstats{display:grid;grid-template-columns:repeat(2,minmax(120px,1fr));gap:6px 14px;margin:6px 0}.kend .kstats div{display:flex;flex-direction:column;padding:6px 10px;border:2px solid #c9a46a;border-radius:8px;background:#fffaf0}.kend .kstats span{font-size:15px;opacity:.8}.kend .kstats b{font-size:24px;font-weight:400;color:#7a3d10}.kend .row button{min-width:160px;min-height:46px;font-size:20px}@media (orientation:landscape){.kend .kstats{grid-template-columns:repeat(4,minmax(110px,1fr))}}
.kpname{display:flex;flex-direction:column;gap:8px}.kpname input{font:inherit;font-size:20px;padding:6px 10px;border:3px solid #8a5a2b;border-radius:6px;background:#fffaf0;color:#3b2414}.kpnan button{flex:1}
#kroadpv{position:fixed;inset:0;pointer-events:none;z-index:15}#kroadpv[hidden]{display:none}#kroadpv i.tuer{width:0!important;height:0!important;margin:-12px 0 0 -8px!important;border-radius:0!important;background:none!important;box-shadow:none!important;border-left:8px solid transparent;border-right:8px solid transparent;border-top:12px solid #ffd84a;filter:drop-shadow(0 0 1px #6b4a12) drop-shadow(0 0 1px #6b4a12)}#kroadpv.warten i{opacity:.45}#kroadpv i{position:absolute;width:14px;height:8px;margin:-4px 0 0 -7px;border-radius:50%;background:#ffd84a;box-shadow:0 0 0 2px #6b4a12;animation:kpv 1s ease-in-out infinite alternate}@keyframes kpv{to{opacity:.45}}#roadb[hidden]{display:none}
.kbrett h3{margin:6px 0 4px}.kg-act.brett{margin-bottom:6px}.kg-act.brett .kbar{display:block;margin:3px 0}.kg-act.brett.ereignis small{color:#a8321f}.kg-act.brett.meilenstein small{color:#2f63c9}
.kmenu .row{margin-top:5px;gap:6px}.kmenu .row button{min-height:40px;padding:2px 10px;font-size:17px}.kmenu .kver{font-size:12px;line-height:1.1;margin:5px 0 0;opacity:.7}
@media (max-height:480px) and (min-width:640px){.kmenu{display:grid;grid-template-columns:1fr 1fr;gap:0 14px;align-items:start}.kmenu .kvol{margin:2px 52px 2px 0}.kmenu .kver{grid-column:1/3}#sheet.kfit h2{margin:0 0 2px}}
@media (max-height:660px) and (max-width:639px){.kmenu .row{margin-top:3px}.kmenu .row button{min-height:36px;font-size:16px}.kmenu .kvol input{height:28px}.kmenu .kver{display:none}}
.khint{grid-column:2/4;display:flex;gap:6px}.khint button{flex:1;min-height:34px;padding:2px 4px}/* POPTON */
.kvol{display:grid;grid-template-columns:auto minmax(0,1fr) 52px;gap:4px 10px;align-items:center;margin:6px 0;font-size:18px}.kvol input{width:100%;height:34px;accent-color:#e2b456}.kvol b{font-weight:400;color:var(--brass-hi);text-align:right}
.kzp{display:flex;flex-direction:column;gap:5px}.kz-o{display:flex;flex-direction:column;align-items:flex-start;gap:1px;text-align:left;padding:5px 10px;min-height:52px;opacity:.8}.kz-o b{font-weight:400;font-size:19px;color:#fff3d6}.kz-o small{font-size:14px;line-height:1.1;opacity:.9}.kz-o.on{opacity:1;border-color:#f5d88a;background:linear-gradient(#5a3e1c,#3a2610);box-shadow:inset 0 0 0 2px var(--brass)}.kz-o.on b{color:var(--gold)}
.kz-r{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:15px}.kz-r button{min-height:34px;padding:1px 9px;font-size:15px;border-radius:14px;opacity:.55}.kz-r button.on{opacity:1;background:linear-gradient(#e2b456,#a8742a);color:#2a1708}.kz-r button.warn.on{background:linear-gradient(#ff9a8a,#c0503a)}
@media (max-height:480px) and (min-width:640px){.kzp{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}.kzp .kz-r,.kzp p{grid-column:1/4;margin:0}.kz-o{min-height:0}}
.kp-tabs{display:flex;gap:4px;margin:2px 54px 6px 0;border-bottom:2px solid var(--brass)}.kp-tabs button{flex:1;min-height:38px;padding:2px 8px;font-size:17px;border-radius:4px 4px 0 0;border-bottom:0;opacity:.75}.kp-tabs button.on{opacity:1;background:var(--brass);color:#22150b}
.kp-list{display:flex;flex-direction:column;gap:4px}.kp-it{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;min-height:46px;padding:3px 8px;text-align:left}.kp-it i{font-style:normal;font-size:13px;padding:1px 6px;border-radius:8px;border:1px solid #0006;color:#22150b;background:#c9b48a}.kp-it i.k-story{background:#ff8fc8}.kp-it i.k-antrag{background:#ffb347}.kp-it i.k-wunsch{background:#8ad0ff}.kp-it b{font-weight:400;color:#fff3d6;font-size:17px;display:block;line-height:1}.kp-it small{display:block;font-size:14px;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kp-it em{font-style:normal;font-size:13px;opacity:.7;white-space:nowrap}.kp-it.rd{opacity:.55}.kp-it.rd b{color:inherit}
.kp-it i.k2-hk{display:inline-block;width:10px;height:5px;padding:0;border:0;border-left:3px solid #2c6a1c;border-bottom:3px solid #2c6a1c;border-radius:0;background:none;transform:rotate(-45deg);margin:0 7px 4px 2px}.kp-wi{width:14px;height:14px;image-rendering:pixelated;vertical-align:-1px;margin-right:5px}.kpost .kf-pg{flex-wrap:nowrap}.kp-inf{min-height:36px;padding:2px 10px;white-space:nowrap;font-size:14px}/* POSTZURUECK */.kpost{max-width:min(760px,96vw)!important}.kpost .kp-tabs button{flex:0 1 220px;min-height:34px}.kw-it button:disabled,.kw-it button.ghost{opacity:.7}
.kw-list{display:flex;flex-direction:column;gap:5px}.kw-it{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:8px;align-items:center;padding:4px 6px;border:2px solid var(--brass-dk);border-radius:4px;background:#2a1a0e}.kw-it img{width:56px;height:56px;object-fit:contain;image-rendering:pixelated}.kw-it b{font-weight:400;font-size:18px;color:#fff3d6}.kw-n{color:var(--gold);font-size:15px}.kw-f{display:flex;gap:2px;margin:1px 0}.kw-f canvas{width:26px;height:26px;image-rendering:pixelated;background:radial-gradient(#4a3420,#24160c);border:1px solid var(--brass-dk)}.kw-it small{display:block;font-size:14px;line-height:1.05;opacity:.9}.kw-it small.warn{color:#ff9a8a}.kw-it button{min-height:40px;font-size:15px;padding:2px 8px;white-space:nowrap}.kw-hint{margin:4px 0 0}
#kpost{display:inline-flex;align-items:center;gap:4px;border-color:#ffb347;color:#ffe9b0}#kpost svg{width:18px;height:13px}
@media (max-width:460px){.kw-it{grid-template-columns:48px minmax(0,1fr)}.kw-it img{width:48px;height:48px}.kw-it button{grid-column:1/3;min-height:36px}}
@media (max-aspect-ratio:1/1){#sheet.kpost{max-height:min(calc(100vh - 150px),640px)}}
@media (max-width:460px) and (max-height:700px){.kw-hint{display:none}.kw-it{padding:2px 5px;gap:2px 6px}.kw-it img{width:40px;height:40px}.kw-it b{font-size:16px}.kw-it small{font-size:13px;line-height:1}.kw-f canvas{width:22px;height:22px}.kw-it button{min-height:32px;font-size:14px}.kp-tabs{margin-bottom:3px}.kp-tabs button{min-height:34px}#sheet.kpost{max-height:calc(100vh - 130px)}}
@media (max-height:480px) and (min-width:640px){.kw-hint{display:none}.kw-it{padding:2px 6px}.kp-it{min-height:40px}}
.kg-prog{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;margin:2px 0 6px;font-size:16px;padding-right:54px}.kg-act{display:flex;flex-direction:column;gap:2px;padding:6px 8px;margin-bottom:6px;border:2px solid var(--brass);border-radius:4px;background:#2a1a0e}.kg-act.side{border-color:#8aa8ff}.kg-act small{color:var(--brass-hi);font-size:14px}.kg-act b{font-weight:400;font-size:20px;color:#fff}.kg-act em{font-style:normal;color:var(--gold);align-self:flex-end}
#sheet.kfit{overflow:hidden}#sheet.kfit .body{overflow:hidden}
.goals{list-style:none;margin:0;padding:0}.goals li{display:flex;gap:8px;padding:5px 0;border-bottom:1px solid #4a3018}.goals li em{margin-left:auto;color:var(--gold);font-style:normal;white-space:nowrap}.goals li.done{opacity:.55}.goals li.act{color:#fff}.goals small{display:block;opacity:.8;font-size:16px}
.who{display:flex;gap:10px;align-items:center}.who img{width:64px;height:64px;object-fit:contain;image-rendering:pixelated;background:radial-gradient(#3a2a1a,#140c07);border:2px solid var(--brass-dk);border-radius:3px;padding:2px}
.kfx{display:grid;grid-template-columns:auto minmax(40px,1fr) auto minmax(40px,1fr);gap:3px 8px;align-items:center;font-size:17px;margin:6px 0}
.plist{display:flex;flex-wrap:wrap;gap:4px}.plist button{min-height:34px;padding:1px 9px;font-size:17px}
#toasts{z-index:90!important;left:50%!important;right:auto!important;transform:translateX(-50%);align-items:center!important;top:calc(env(safe-area-inset-top) + 48px)!important;width:min(92vw,420px)!important}.toast{text-align:center}
body.ksheet #toasts,body:has(#sfb-panel) #toasts{top:calc(env(safe-area-inset-top) + 2px)!important}body.ksheet .toast,body:has(#sfb-panel) .toast{font-size:15px;padding:2px 10px}
@media (max-aspect-ratio:1/1) and (max-height:700px){.card .eff{display:none}.card b{font-size:15px}}
#sheet.kexp .body p{padding-right:52px}
@keyframes kshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}.card.shake{animation:kshake .12s 3}
#kfol{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 132px);z-index:18;display:flex;align-items:center;gap:6px;min-height:40px;padding:2px 10px;font-size:17px}#kfol b{font-weight:400;color:var(--brass-hi)}#kwhy.good{color:#d6ffd8;background:#0e3a16e6;border-color:#3fa858}#kwhy.hint{color:#d6ecff;background:#0e2a44e6;border-color:#4a8ad0}
#kwhy{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + 178px);z-index:21;padding:3px 10px;font-size:16px;color:#ffd0c8;background:#3a100ce6;border:2px solid #8a3a2a;border-radius:4px;pointer-events:none;white-space:nowrap}
.tabs{flex-wrap:wrap;overflow:visible}
@media (max-aspect-ratio:1/1){
  #sheet{max-height:min(58vh,520px)}#sheet.kbig{max-height:min(72vh,640px)}
  #sheet.build{height:min(calc(100vh - 150px),560px);max-height:none}
  #sheet.build .x{top:8px;right:8px;height:54px;min-height:54px!important}
  .bhead{padding-right:50px}.tabs{gap:3px}
  .tab{flex-direction:column;justify-content:center;gap:0;padding:2px 3px 1px;min-width:0;flex:1 1 15%;min-height:48px;font-size:13px;border-bottom-width:2px;border-radius:4px}
  .tab img,.tab .sym{width:26px;height:24px}
  .cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));gap:5px;align-content:stretch;align-items:stretch;overflow:hidden;scroll-snap-type:none;touch-action:none;padding:2px}
  .card{width:auto;min-height:0;min-width:0;overflow:hidden;padding:3px 3px 4px;font-size:14px}.card b{font-size:16px}.card .pic{height:auto;flex:1 1 40px;min-height:34px;max-height:66px}.card .pic img{max-height:100%}.card .facts{font-size:13px;line-height:1}.card .eff{font-size:13px;min-height:0;-webkit-line-clamp:2}.card .cost{font-size:15px}
  #place,#tbar{flex-wrap:wrap;width:calc(100vw - 16px);justify-content:flex-end;bottom:calc(env(safe-area-inset-bottom) + 72px)}#placehint,#tbar .txt{flex:1 1 calc(100% - 50px);max-width:none!important}#place button,#tbar button{flex:1 1 40%;white-space:nowrap;padding:4px 6px}
  #kdlg{grid-template-columns:auto minmax(0,1fr);gap:0 7px;padding:7px}.kd-port{width:78px;height:78px}.kd-port .kpc{width:72px;height:72px}.kd-name{max-width:84px;font-size:16px}.kd-paper{font-size:20px;padding:7px 10px 16px}.kd-ch{grid-column:1/3}.kd-l{grid-row:1}
  .kf-port{width:82px;height:82px}.kf-port .kpc{width:76px;height:76px}
  #khud{font-size:16px;gap:3px}#khud>*{padding:1px 5px}#dock button{font-size:17px}
}
@media (max-height:440px){
  #sheet,#sheet.build,#sheet.kbig{top:calc(env(safe-area-inset-top) + 46px);bottom:calc(env(safe-area-inset-bottom) + 6px);max-height:none;height:auto;z-index:45}
  #sheet:not(.build):not(.kbig){bottom:auto;max-height:calc(100vh - 52px)}
  body.ksheet #dock,body.ksheet #goal,body.ksheet #kpins{visibility:hidden}
  .tab{flex-direction:column;justify-content:center;gap:0;padding:1px 2px;font-size:13px;flex:1 1 0;min-width:0}.tab img,.tab .sym{width:24px;height:22px}.tabs{flex-wrap:nowrap;gap:2px}
  #place{max-width:calc(100vw - 150px);left:calc(50% - 60px);gap:5px}#placehint{flex:1 1 auto;min-width:0;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#place button{flex:none;white-space:nowrap;font-size:16px;padding:3px 9px;min-height:40px}
  .ktax{margin:1px 0!important}#sheet .body>p.sm{margin:0 0 2px}.lrow{padding:1px 4px}
  #kfol{top:calc(env(safe-area-inset-top) + 48px)}#kwhy{bottom:calc(env(safe-area-inset-bottom) + 128px)}
  .card{min-height:0;width:128px}.card .pic{height:54px}.card .pic img{max-height:54px}.card .eff{min-height:0;-webkit-line-clamp:2}
  .bhead{min-height:44px}.tab{min-height:44px}
  #kdlg{width:min(97vw,760px)}.kd-paper{min-height:84px;font-size:21px}
  #kpins{top:calc(env(safe-area-inset-top) + 120px)}#kpins button{min-height:36px}#kpins canvas{width:30px;height:30px}
}
`;
function injectStyle() { if ($('ui-style')) return; const st = document.createElement('style'); st.id = 'ui-style'; st.textContent = CSS; document.body.appendChild(st); }
// ---------- fehlende Elemente anlegen ----------
function ensureDom() {
  const add = html => { const d = document.createElement('div'); d.innerHTML = html.trim(); const el = d.firstChild; document.body.appendChild(el); return el; };
  if (!$('top')) add('<div id="top"><div class="pill"><span class="coin"></span><b id="gold">0</b></div><div class="pill"><span id="stars"></span><b id="fame">0</b></div><div class="pill"><b id="day"></b></div><div id="speed"><button data-s="0" aria-label="Pause">II</button><button data-s="1">1×</button><button data-s="2">2×</button><button data-s="3">3×</button></div></div>');
  if (!$('goal')) add('<button id="goal"></button>');
  if (!$('dock')) add('<div id="dock"><button id="bMenu" data-i="menu"></button><button id="bMoney" data-i="money"></button><button id="bGoals" data-i="goals"></button><button id="bBuild" class="pri" data-i="build"></button></div>');
  if (!$('zoom')) add('<div id="zoom"><button id="zout" aria-label="Zoom −">−</button><button id="zin" aria-label="Zoom +">+</button></div>');
  if (!$('place')) add('<div id="place" hidden><span id="placehint"></span><button id="nob" class="ghost" data-i="cancel"></button><button id="okb" class="pri"></button></div>');
  if (!$('sheet')) add('<div id="sheet" hidden></div>');
  if (!$('toasts')) add('<div id="toasts"></div>'); naInit();   // NA26
  if (!$('kfol')) add('<button id="kfol" class="ghost" hidden></button>'); if (!$('kwhy')) add('<div id="kwhy" hidden></div>');
  if (!$('banner')) add('<div id="banner"></div>');
  if (!$('rot')) add('<div id="rot"></div>');
  if (!$('tbar')) add('<div id="tbar" hidden><img id="tbimg" alt=""><span class="txt" id="tbtxt"><span id="tbhint"></span><small id="tbcost"></small></span><button id="tbdone" class="pri"></button></div>');
  if (!$('placeimg') && $('place')) { const im = document.createElement('img'); im.id = 'placeimg'; im.alt = ''; $('place').prepend(im); }
  if (!$('khud')) add('<div id="khud" data-k-hud="1"><span id="kpop" title=""></span><span id="kherz"></span><span id="kstage"></span><button id="kpost" hidden></button><button id="kq" hidden></button><button id="kfirma" hidden></button></div>');
  if (!$('kpins')) add('<div id="kpins"></div>');
  // Ansehen-Pille der Kopfzeile: Stern als Pixel-Symbol
  const fm = $('fame'); if (fm && !$('kstar')) { const i = document.createElement('img'); i.id = 'kstar'; i.className = 'kico'; i.alt = ''; i.src = pix('star'); fm.parentNode.insertBefore(i, fm); }
}

// ---------- Kategorien (mit Unter-Reitern) ----------
const CAT_ORDER = ['living', 'farm', 'shops', 'food', 'fun', 'services', 'public', 'industry', 'roads', 'land', 'deco'];
const idOf = it => (typeof it === 'string' ? it : it && (it.id || it.t || it.type));
function cats() {
  const G = GG(), BD = G.BDEF || {};
  if (Array.isArray(G.CATS) && G.CATS.length) return G.CATS.map(c => ({ id: c.id, items: (c.items || []).map(idOf).filter(id => id && BD[id]), subs: (c.subs || c.sub || []).map(s => ({ id: s.id, items: (s.items || []).map(idOf).filter(id => id && BD[id]) })).filter(s => s.items.length) }));
  const out = CAT_ORDER.map(id => ({ id, items: [], subs: [] })), by = Object.fromEntries(out.map(c => [c.id, c]));
  for (const id in BD) { const d = BD[id], c = by[d.cat] || (d.decor ? by.deco : by.shops); c.items.push(id); if (d.sub) { let s = c.subs.find(x => x.id === d.sub); if (!s) c.subs.push(s = { id: d.sub, items: [] }); s.items.push(id); } }
  return out;
}
const catName = id => tt('s_cat_' + id, 'k_cat_' + id, 'u_cat_' + id, 'cat_' + id) || id;
const subName = id => tt('s_sub_' + id, 'k_sub_' + id) || id;
const bName = id => tt('s_b_' + id, 'b_' + id, 'w_b_' + id, 'u_b_' + id) || id;
const bDesc = id => tt('s_d_' + id, 'd_' + id, 'w_d_' + id, 'u_d_' + id) || '';
const isRoad = id => /^road_/.test(id) || !!(GG().BDEF[id] && (GG().BDEF[id].road || GG().BDEF[id].paint || GG().BDEF[id].tile || GG().BDEF[id].paintObj));

// ---------- Vorschaubilder ----------
const thumbs = {};
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  let c = null;
  try { const S2 = window.SIM, A = window.ART2; if (S2 && S2.LVA && S2.LVA[id] && A && A.thumb) { const k = S2.artOf(id, 1); if (A.has(k) && k !== id) c = A.thumb(k, 0); } } catch (e) { c = null; }   // Stufen-Grafik (z. B. Bank = savings1)
  if (!c) try { if (typeof GG().thumb === 'function') c = GG().thumb(id); } catch (e) { c = null; }
  if (!c) try { const A = window.ART2, k = window.ARTID ? ARTID(id) : id; if (A && (A.has(k) || A.roadCode(k) !== undefined)) c = A.thumb(k, 0); } catch (e) { c = null; }
  if (!c) { c = document.createElement('canvas'); c.width = 34; c.height = 24; const g = c.getContext('2d'); g.fillStyle = '#7a6248'; g.beginPath(); g.moveTo(17, 4); g.lineTo(33, 12); g.lineTo(17, 20); g.lineTo(1, 12); g.closePath(); g.fill(); }
  try { return (thumbs[id] = c.toDataURL()); } catch (e) { return ''; }
}

// ---------- POSTZURUECK: Brief aus dem Postfach → danach Postfach wieder auf (gleicher Reiter/Seite), außer die Antwort führt in die Welt ----------
let postZ = null, postZT = 0, postSieg = '';
function postSiegel() { if (postSieg) return postSieg; try { const c = document.createElement('canvas'); c.width = c.height = 11; const g = c.getContext('2d'), P = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };   // kleines rotes Wachssiegel, Pixel für Pixel
  P(3, 0, 5, 1, '#5e140e'); P(1, 1, 9, 1, '#5e140e'); P(0, 3, 1, 5, '#5e140e'); P(10, 3, 1, 5, '#5e140e'); P(1, 9, 9, 1, '#5e140e'); P(3, 10, 5, 1, '#5e140e'); P(1, 2, 1, 1, '#5e140e'); P(9, 2, 1, 1, '#5e140e'); P(1, 8, 1, 1, '#5e140e'); P(9, 8, 1, 1, '#5e140e');
  P(2, 2, 7, 7, '#b3261c'); P(1, 3, 9, 5, '#b3261c'); P(3, 1, 5, 9, '#b3261c'); P(3, 2, 3, 1, '#e0614a'); P(2, 3, 1, 2, '#e0614a'); P(7, 8, 2, 1, '#7d1a12'); P(8, 6, 1, 2, '#7d1a12');
  P(5, 3, 1, 4, '#ffe9c2'); P(5, 8, 1, 1, '#ffe9c2'); postSieg = c.toDataURL(); } catch (e) { postSieg = ''; } return postSieg; }
function postZStop() { postZ = null; clearInterval(postZT); postZT = 0; }
function postZWrap() { const G = GG(); if (!G || G._postZ) return; G._postZ = 1;   // Kamera-Sprünge (Hinzoomen, Szene, Folgen) = Antwort führt in die Welt
  for (const k of ['focus', 'follow']) if (typeof G[k] === 'function') { const o = G[k]; G[k] = function () { if (postZ) postZ.welt = 1; return o.apply(this, arguments); }; }
  if (G.cine && typeof G.cine.set === 'function') { const o = G.cine.set; G.cine.set = function () { if (postZ) postZ.welt = 1; return o.apply(this, arguments); }; } }
function postZStart(tab, page, id) { postZWrap(); postZStop(); postZ = { tab, page, id, t0: performance.now(), seen: 0, quiet: 0, welt: 0, kap: +((GG().S || {}).flags || {}).kapitel || 1 /* TEST26 */ }; postZT = setInterval(postZTick, 120); }
function postZTick() {
  const z = postZ; if (!z) return postZStop(); const G = GG(), R = window.REGIE;
  if ((+((G.S || {}).flags || {}).kapitel || 1) !== z.kap) return postZStop();   // TEST26: Brief hat ein neues Kapitel gestartet → Postfach bleibt zu (sonst wartet die erste Aufgabe hinter dem offenen Fenster)
  if (z.welt || mode || G.ghost || G.tool || (R && (R.busy || R.pending)) || sheetKind === 'build' || sheetKind === 'post' || performance.now() - z.t0 > 600000) return postZStop();
  if ($('kdlg') || sheetKind || G.dialogOpen || document.getElementById('sfb-panel')) { z.seen = 1; z.quiet = 0; return; }
  if (++z.quiet < 3) return; if (!z.seen && performance.now() - z.t0 < 1500) return;   // kurz warten: Antwort kann noch den Bau-Modus o. Ä. öffnen
  postZStop(); ui.post(z.tab, z.page);
}
addEventListener('pointerdown', e => { if (postZ && e.target && e.target.tagName === 'CANVAS' && !$('kdlg') && !sheetKind) postZStop(); }, true);   // Spieler tippt selbst in die Welt → nichts aufdrängen
// ---------- Hilfen ----------
function sheet(kind, html, obj, cls) {
  { const self = kind === 'file' && !!akPin && akIdOf(obj) === akPin; if (self) akSeiteWeg(); else if (akMine() && akWide()) safe(() => akSeiteAuf()); }   /* 32-FIX: PC – angeheftete Akte bleibt voll als Seitenleiste */
  clearInterval(sheetT); sheetKind = kind; sheetObj = obj || null; clearTimeout(akT);
  const pinF = kind === 'file' && !!akPin && akIdOf(obj) === akPin;   /* 32-FIX: nur die angeheftete Person selbst */ // 31-WUNSCH2: angeheftete Akte – kein Halt, kein Abbruch des Bau-Schattens, Karte bleibt bedienbar
  if (document.getElementById('sfb-panel')) safe(() => ui.closeArrivals && ui.closeArrivals());   // nie Ankunfts-Tafel und Fenster zugleich
  if (!pinF && kind !== 'build' && (mode || safe(() => GG().ghost, null))) toolOff();   // kein Bau-Schatten unter anderen Fenstern
  safe(() => GG().hold(!pinF && kind !== 'build'));                                      // Spielzeit steht, solange Akte/Tafel offen ist
  const s = $('sheet'); s.className = cls || ''; if (pinF) s.classList.add('kpinned');
  document.body.classList.toggle('ksheet', !pinF); document.body.classList.toggle('kakpin', pinF); s.innerHTML = '<button class="x" id="sx" aria-label="' + esc(T('close')) + '">✕</button>' + html; s.hidden = false; $('sx').onclick = () => { if (akMine()) akLoesen(true); else ui.close(); };   /* 32-FIX */
  return s;
}
// 31-WUNSCH2: Akte angeheftet offen lassen (Knopf mit Pin oben in der Akte, Leertaste). Andere Fenster legen sich kurz darüber; sind sie zu, kommt die Akte zurück.
let akPin = 0, akT = 0; let akNow = null; const AKSC = ['#sheet', '#kfb', '.kf-r', '.kf-pane', '.fr-list'];   /* 32-NAH2 */
/* 32-SCROLL: Scroll-Schutz für Karten (Handy) – kein Neuaufbau, solange der Finger/Schwung scrollt; Scroll-Stand aller Listen bleibt beim Neuaufbau */
const SCR = { t: 0, touch: 0, selbst: -1e9 }, SCRQ = '.body,#kfb,.kf-r,.kf-pane,.fr-list,.wh-l.sc,#ladl,.sc';
{ const inS = e => { const el = e.target, s = $('sheet'), a = $('aksheet'); return !!(el && el.nodeType === 1 && ((s && s.contains(el)) || (a && a.contains(el)))) };
  addEventListener('scroll', e => { if (inS(e) && (SCR.touch || performance.now() - SCR.selbst > 120)) SCR.t = performance.now(); }, { capture: true, passive: true });
  addEventListener('wheel', e => { if (inS(e)) SCR.t = performance.now(); }, { capture: true, passive: true });
  addEventListener('touchstart', e => { if (inS(e)) { SCR.touch = 1; SCR.t = performance.now(); } }, { capture: true, passive: true });
  for (const k of ['touchend', 'touchcancel']) addEventListener(k, e => { if (SCR.touch && (!e.touches || !e.touches.length)) { SCR.touch = 0; SCR.t = performance.now(); } }, { capture: true, passive: true }); }
function scrRuhig() { return !SCR.touch && performance.now() - SCR.t > 900; } window.SCR32 = { ruhig: scrRuhig };   /* 32-SCROLL: 0,9 s nach dem letzten Scroll (auch iOS-Schwung) */
function scrMerk(root) { root = root || $('sheet'); if (!root) return null; SCR.selbst = performance.now(); const m = { root, t: performance.now(), l: [[null, 0, root.scrollTop]] }; const n = {};
  for (const e of root.querySelectorAll(SCRQ)) { const k = e.id ? '#' + e.id : e.className; const i = n[k] = (n[k] || 0) + 1; if (e.scrollTop) m.l.push([k, i, e.scrollTop]); } return m; }
function scrSetz(m, spaeter) { if (!m || !m.root || !m.root.isConnected) return; if (SCR.t > m.t || SCR.touch) return; SCR.selbst = performance.now();   /* 32-SCROLL: hat der Spieler inzwischen selbst gescrollt, nichts anfassen */
  const n = {}, el = {}; for (const e of m.root.querySelectorAll(SCRQ)) { const k = e.id ? '#' + e.id : e.className; const i = n[k] = (n[k] || 0) + 1; el[k + '|' + i] = e; }
  for (const [k, i, v] of m.l.slice(1)) { const e = el[k + '|' + i]; if (e && Math.abs(e.scrollTop - v) > 1) e.scrollTop = v; }
  if (Math.abs(m.root.scrollTop - m.l[0][2]) > 1) m.root.scrollTop = m.l[0][2];
  if (!spaeter) { requestAnimationFrame(() => scrSetz(m, 1)); setTimeout(() => scrSetz(m, 1), 150); } }
const akIdOf = o => o == null ? null : (typeof o === 'object' ? (o.id !== undefined ? o.id : null) : o);   /* 32-FIX */
const akMine = () => sheetKind === 'file' && !!akPin && akIdOf(sheetObj) === akPin;   /* 32-FIX: die offene Akte IST die angeheftete */
function akApply() { const s = $('sheet'); if (!s || sheetKind !== 'file') return; const on = akMine();   /* 32-FIX */ s.classList.toggle('kpinned', on); document.body.classList.toggle('ksheet', !on); document.body.classList.toggle('kakpin', on); safe(() => GG().hold(!on)); akBtn(); }
function akBtn() { const s = $('sheet'); if (!s || sheetKind !== 'file') return; let b = $('kakpb'); if (!b) { b = document.createElement('button'); b.id = 'kakpb'; b.type = 'button'; b.className = 'ghost'; s.appendChild(b); b.onclick = e => { e.stopPropagation(); akToggle(); }; }
  const on = akMine(), tx = t(on ? 'w2_akLos' : 'w2_akAuf');   /* 32-FIX */ b.innerHTML = akIco() + '<span>' + esc(tx) + '</span>'; b.title = on ? tx : tx + ' (' + t('w2_akTaste') + ')'; /* 32-FIX */ b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
let akIcoU = ''; const akIco = () => { if (!akIcoU) { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'), P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  P(4, 0, 5, 1, '#7a1a10'); P(3, 1, 7, 4, '#7a1a10'); P(4, 1, 5, 3, '#e04a38'); P(5, 1, 2, 1, '#ff9a88'); P(2, 5, 9, 1, '#7a1a10'); P(5, 6, 2, 5, '#6a6a72'); P(5, 6, 1, 5, '#b8b8c0'); akIcoU = c.toDataURL(); } return '<img class="kakico" alt="" src="' + akIcoU + '">'; };
// 32-PORTRAIT: kleine gezeichnete Lupe = „antippen öffnet die Akte“ (Dialog-Namensschild, Firmen-Inhaber)
let akLupeU = ''; const akLupe = () => { if (akLupeU) return akLupeU; try { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'), P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  P(2, 0, 4, 1, '#4a2a10'); P(1, 1, 1, 1, '#4a2a10'); P(6, 1, 1, 1, '#4a2a10'); P(0, 2, 1, 4, '#4a2a10'); P(7, 2, 1, 4, '#4a2a10'); P(1, 6, 1, 1, '#4a2a10'); P(6, 6, 1, 1, '#4a2a10'); P(2, 7, 4, 1, '#4a2a10');
  P(2, 1, 4, 1, '#d8a838'); P(1, 2, 1, 4, '#d8a838'); P(6, 2, 1, 4, '#a87420'); P(2, 6, 4, 1, '#a87420'); P(2, 2, 4, 4, '#bfe4f0'); P(2, 2, 2, 1, '#ffffff'); P(2, 3, 1, 1, '#ffffff'); P(4, 4, 2, 2, '#8cc0d8');
  P(7, 6, 2, 1, '#4a2a10'); P(6, 7, 1, 2, '#4a2a10'); P(7, 7, 2, 2, '#7a3a16'); P(8, 8, 2, 2, '#7a3a16'); P(9, 9, 2, 2, '#5a2a0c'); P(10, 10, 2, 2, '#3a1a08'); P(7, 7, 1, 1, '#b8642a'); P(8, 8, 1, 1, '#b8642a'); P(9, 9, 1, 1, '#9a4a1c');
  akLupeU = c.toDataURL(); } catch (e) { akLupeU = ''; } return akLupeU; };
function akToggle() { const o = sheetObj, id = o && (o.id !== undefined ? o.id : o); if (sheetKind !== 'file' || id == null) return false; akPin = akPin === id ? 0 : id; /* 32-FIX: andere Person anheften = wechseln */ akApply(); safe(() => ui.update()); return true; }
function akLoesen(zu) { akPin = 0; if (zu) ui.close(); else akApply(); }

// 32-FIX (Marcel 25.12.): angeheftete Akte verschwindet NIE still. Ist ein anderes Fenster offen (Gebäude, andere Person, Baumenü, Firmen, Suche, Briefe …),
// zeigt sie sich als Karte (PC: Porträt + Name + „gerade“) bzw. schmaler Chip am Handy – immer auf einer freien Stelle (nichts verdeckt), ein Tipp klappt sie wieder auf.
let akRaum = 0, kfixSig = '', kfixPl = '', kfixRu = 0, kfixNot = 0; const kfixPort = {};
const akAnders = () => !!(document.getElementById('fi-card') || document.getElementById('tippwahl') || document.getElementById('sfb-panel'));
function kfixCss() { if ($('kfixcss')) return; const st = document.createElement('style'); st.id = 'kfixcss'; st.textContent =
  '#kfix{position:fixed;z-index:58;display:flex;align-items:center;gap:6px;box-sizing:border-box;padding:4px 8px 4px 4px;cursor:pointer;color:#3a2410;background:linear-gradient(#fbf0d2,#ecd6a4);border:3px solid #8a5228;border-radius:10px;box-shadow:0 0 0 2px #e8c878,0 4px 0 rgba(45,22,6,.35);font-size:15px;line-height:1.1;user-select:none;-webkit-tap-highlight-color:transparent}'
  + '#kfix[hidden]{display:none}#kfix .kx-p{position:relative;flex:0 0 auto;width:44px;height:44px;border:2px solid #6b3a12;border-radius:6px;background:radial-gradient(circle at 50% 40%,#9cc890,#5a8a58);overflow:hidden}#kfix .kx-p img{width:40px;height:40px;display:block;image-rendering:pixelated}'
  + '#kfix .kx-pin{position:absolute;right:-1px;top:-1px;width:14px;height:14px;image-rendering:pixelated;filter:drop-shadow(0 1px 0 #fff8)}#kfix .kx-t{display:flex;flex-direction:column;min-width:0;gap:2px}#kfix .kx-t b{font-weight:400;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  + '#kfix .kx-t small{font-size:13px;opacity:.85;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#kfix .kx-t i{font-style:normal;font-size:12px;color:#7a4a10}'
  + '#kfix.kx-card{width:216px}#kfix.kx-h{width:auto;max-width:150px}#kfix.kx-h .kx-t small,#kfix.kx-h .kx-t i,#kfix.kx-v .kx-t small,#kfix.kx-v .kx-t i,#kfix.kx-m .kx-t{display:none}'
  + '#kfix.kx-v{flex-direction:column;gap:2px;width:62px;padding:4px 3px}#kfix.kx-v .kx-t b{font-size:13px;max-width:54px;text-align:center}#kfix.kx-m{padding:2px;border-radius:8px}#kfix:active{transform:translateY(1px)}';
  document.head.appendChild(st); }

// 32-FIX (Nachbesserung): breiter Bildschirm → die VOLLE angeheftete Akte bleibt als Seitenleiste rechts (#aksheet, eigene Zeichen-Schleife), andere Fenster rücken links daneben.
const akWide = () => innerWidth >= 1150 && innerHeight >= 560;
let akCssN = -1;
function akCloneCss() { const out = [], RX = /#sheet(?![\w-])/g, walk = (rules, o) => { for (const r of rules) { if (r.selectorText && RX.test(r.selectorText)) { RX.lastIndex = 0; const sel = r.selectorText.split(',').filter(x => /#sheet(?![\w-])/.test(x)).map(x => x.replace(/body\.kakpin\s+/g, '').replace(/#sheet(?![\w-])/g, '#aksheet')).join(','); if (sel) o.push(sel + '{' + r.style.cssText + '}'); }
      else if (r.cssRules && r.media) { const sub = []; walk(r.cssRules, sub); if (sub.length) o.push('@media ' + r.media.mediaText + '{' + sub.join('') + '}'); } RX.lastIndex = 0; } };
  let n = 0; for (const sh of document.styleSheets) { try { n += sh.cssRules.length; } catch (e) { /* fremd */ } } if (n === akCssN && $('akclone')) return; akCssN = n;
  for (const sh of document.styleSheets) { if (sh.ownerNode && sh.ownerNode.id === 'akclone') continue; try { walk(sh.cssRules, out); } catch (e) { /* fremd */ } }
  let st = $('akclone'); if (!st) { st = document.createElement('style'); st.id = 'akclone'; document.head.appendChild(st); }
  st.textContent = out.join('\n') + '\n#aksheet{position:fixed!important;top:calc(env(safe-area-inset-top) + 64px)!important;bottom:calc(env(safe-area-inset-bottom) + 96px)!important;right:calc(env(safe-area-inset-right) + 6px)!important;left:auto!important;width:min(30vw,400px)!important;max-width:none!important;transform:none!important;translate:none!important;margin:0!important;height:auto!important;max-height:none!important;z-index:25!important;display:flex;flex-direction:column;overflow:hidden}'
    + '#aksheet>.body{flex:1 1 auto;min-height:0;overflow:auto}#aksheet #akpb2{position:absolute;top:6px;right:54px;z-index:3;min-height:40px;height:40px;padding:2px 10px;display:flex;align-items:center;gap:5px;font-size:15px;white-space:nowrap;background:#e8c878!important;border-color:#8a5a1c!important;color:#3a2408!important}#aksheet #akpb2 img.kakico{width:20px;height:20px;image-rendering:pixelated;transform:rotate(-30deg)}#aksheet .kf-hd{padding-right:120px}'; }
function akSeiteHost(id) { akSeiteWeg(true); akCloneCss(); const a = document.createElement('div'); a.id = 'aksheet'; a.className = 'kbig kpinned'; a._id = id;
  a.innerHTML = '<button class="x" id="aksx" aria-label="' + esc(T('close')) + '">✕</button><button type="button" class="ghost" id="akpb2" title="' + esc(t('w2_akLos')) + '">' + akIco() + '<span>' + esc(t('w2_akLos')) + '</span></button><div class="body" id="kfb"></div>';
  document.body.appendChild(a); const los = e => { e.stopPropagation(); safe(() => window.SND && SND.play('klick')); akPin = 0; akSeiteWeg(); }; a.querySelector('#aksx').onclick = los; a.querySelector('#akpb2').onclick = los;
  for (const evn of ['pointerdown', 'wheel', 'touchstart']) a.addEventListener(evn, e => e.stopPropagation(), { passive: true });
  document.body.classList.add('akside'); return a; }
function akSeiteWeg(still) { const a = $('aksheet'); if (a) { clearInterval(a._t); a.remove(); }
  document.body.classList.remove('akside'); if (still) return;
  for (const e of document.querySelectorAll('[data-akpl]')) { for (const k of ['left', 'top', 'right', 'bottom', 'transform', 'translate', 'margin', 'width', 'max-width']) e.style.removeProperty(k); delete e.dataset.akpl; if (e.dataset.pcf) { e._pcfK = null; e.classList.toggle('akx'); e.classList.toggle('akx'); } } }
function akSeiteAuf() { if (!akPin || !akWide() || !safe(() => GG().person(akPin), null)) return false; let ft = '', sc = {}; if (akMine()) { ft = akNow ? akNow.ftab || '' : ''; const sh = $('sheet'); for (const q of AKSC) { const e = q === '#sheet' ? sh : sh.querySelector(q); if (e && e.scrollTop) sc[q] = e.scrollTop; } }
  const a = ui.file({ id: akPin, ftab: ft, _side: 1 }); const rs = () => { for (const q in sc) { const e = q === '#sheet' ? a : a.querySelector(q); if (e) e.scrollTop = sc[q]; } }; rs(); requestAnimationFrame(rs); return true; }
function akSeiteZurueck() { const a = $('aksheet'); if (!a) return false; const sc = {}; for (const q of AKSC) { const e = q === '#sheet' ? a : a.querySelector(q); if (e && e.scrollTop) sc[q] = e.scrollTop; } const ft = a._ftab ? a._ftab() : '';
  akSeiteWeg(); return ui.akteZurueck({ id: akPin, ftab: ft, sc, wh: [] }); }
const AKWIN = ['sheet', 'fi-card', 'sfb-panel', 'tippwahl', 'kdlg', 'nx-card', 'k2brief', 'rp-card', 'bs-card', 'gb-card'];
function akPlatz() { const a = $('aksheet'); if (!a) return;
  { let bt = 0; const dk = $('dock'); if (dk && getComputedStyle(dk).visibility !== 'hidden' && getComputedStyle(dk).display !== 'none') { const r = dk.getBoundingClientRect(); if (r.width > 8 && r.height > 8 && r.right > innerWidth - 420) bt = innerHeight - r.top + 8; }
    const want = bt ? Math.round(bt) + 'px' : ''; if (a._bt !== want) { a._bt = want; if (want) a.style.setProperty('bottom', want, 'important'); else a.style.removeProperty('bottom'); } }   // untere Leiste sichtbar (z. B. bei der Suche) → darüber enden
  const A = a.getBoundingClientRect(), setI = (e, k, v) => e.style.setProperty(k, v, 'important');
  for (const id of AKWIN) { const e = $(id); if (!e || e.hidden || !e.isConnected || getComputedStyle(e).display === 'none') continue; const r = e.getBoundingClientRect(); if (r.width < 2) continue;
    if (!(r.right > A.left - 8 && r.left < A.right && r.bottom > A.top && r.top < A.bottom)) continue;
    const R0 = A.left - 8; let w = r.width; if (w > R0 - 6) { w = R0 - 6; setI(e, 'width', Math.round(w) + 'px'); setI(e, 'max-width', 'none'); }
    setI(e, 'left', Math.round(Math.max(6, R0 - w)) + 'px'); setI(e, 'top', Math.round(r.top) + 'px'); setI(e, 'right', 'auto'); setI(e, 'bottom', 'auto'); setI(e, 'transform', 'none'); setI(e, 'translate', 'none'); setI(e, 'margin', '0'); e.dataset.akpl = '1'; } }
{ const hk = () => { const sh = $('sheet'); if (!sh) return setTimeout(hk, 400); new MutationObserver(() => { if ($('aksheet')) { akPlatz(); requestAnimationFrame(akPlatz); } }).observe(sh, { attributes: true, childList: true, attributeFilter: ['hidden', 'class', 'style'] }); }; setTimeout(hk, 0); }
const KX_SH = ['kx-card', 'kx-h', 'kx-v', 'kx-m'];
function kfixFrei(el, x, y) { let L; try { L = document.elementsFromPoint(x, y); } catch (e) { return false; } const tb = $('toasts');
  for (const e of L) { if (el.contains(e) || (tb && tb.contains(e))) continue; if (e === document.documentElement || e === document.body || e.tagName === 'CANVAS') return true; const r = e.getBoundingClientRect(); if (r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9) continue; return false; } return true; }
function kfixPlatz(el) { const W = innerWidth, H = innerHeight, M = 6;
  for (const sh of KX_SH) { if (sh === 'kx-card' && W < 700) continue; for (const c of KX_SH) el.classList.toggle(c, c === sh); el.style.left = '-999px'; el.style.top = '0px'; const w = el.offsetWidth, h = el.offsetHeight, st = W > 900 ? 16 : 8, ax = W - w / 2 - M, ay = H * 0.42, C = [];
    for (let y = M; y + h + M <= H; y += st) for (let x = M; x + w + M <= W; x += st) C.push([x, y, (x + w / 2 - ax) ** 2 + (y + h / 2 - ay) ** 2]);
    C.sort((a, b) => a[2] - b[2]);
    for (const [x, y] of C) { if (!kfixFrei(el, x + w / 2, y + h / 2)) continue; let ok = true; for (const fx of [-6, w * .25, w / 2, w * .75, w + 6]) { for (const fy of [-6, h * .25, h / 2, h * .75, h + 6]) if (!kfixFrei(el, x + fx, y + fy)) { ok = false; break; } if (!ok) break; }
      if (ok) { el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; return true; } } }
  return false; }
function kfixTick() { const G = GG(); if (!G || !G.S || !G.S.people) return; let el = $('kfix');
  if (akPin && !safe(() => G.person(akPin), null)) akPin = 0;
  { const a = $('aksheet'); if (a && (!akPin || a._id !== akPin || !akWide() || akMine())) { akSeiteWeg(); } else if (!a && akPin && akWide() && !akMine() && (sheetKind || akAnders())) safe(() => akSeiteAuf()); if ($('aksheet')) akPlatz(); }   /* 32-FIX: Seitenleiste */
  if (akPin && !sheetKind && !akAnders() && $('sheet') && $('sheet').hidden) { if (++kfixRu >= 2) { kfixRu = 0; if (!akSeiteZurueck()) safe(() => ui.file(akPin)); } } else kfixRu = 0;   // nichts anderes offen → volle Akte zurück
  const zeig = !!akPin && !akMine() && !$('aksheet');
  let film = false; if (zeig) { try { for (const e of document.elementsFromPoint(innerWidth / 2, innerHeight / 2)) { if (e.tagName === 'CANVAS' || e === document.body || e === document.documentElement) break; if (e.id === 'kdlgbk' || e.id === 'kfix' || (el && el.contains(e))) continue; const r = e.getBoundingClientRect(); if (r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9) { film = true; break; } } } catch (e) { /* egal */ } }   // Filme/Vollbild: nicht drüber
  if (!zeig || film) { if (el) el.hidden = true; kfixPl = ''; return; }
  kfixCss(); if (!el) { el = document.createElement('div'); el.id = 'kfix'; el.setAttribute('role', 'button'); el.tabIndex = 0; document.body.appendChild(el);
    const auf = ev => { ev.stopPropagation(); ev.preventDefault(); safe(() => window.SND && SND.play('klick')); if (document.getElementById('fi-card')) safe(() => FINDER.close()); if (akPin) ui.file(akPin); };
    el.onclick = auf; el.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') auf(ev); }; for (const evn of ['pointerdown', 'touchstart']) el.addEventListener(evn, ev => ev.stopPropagation(), { passive: true }); }
  const d = safe(() => G.person(akPin), null); if (!d) return; const sig = akPin + '|' + d.moodKey + '|' + (d.doing || d.gerade || '') + '|' + LANG;
  if (sig !== kfixSig) { kfixSig = sig; const pk = akPin + ':' + d.moodKey; let u = kfixPort[pk]; if (!u) { const c = safe(() => portrait(d.look, d.moodKey, 0, d), null); u = kfixPort[pk] = c ? c.toDataURL() : ''; }
    const nm = String(d.name || ''), fn = d.first || nm.split(' ')[0], tx = LANG === 'en' ? 'Pinned file – tap to open' : 'Angeheftete Akte – antippen zum Öffnen'; el.title = tx; el.setAttribute('aria-label', tx + ': ' + nm);
    el.innerHTML = '<div class="kx-p">' + (u ? '<img alt="" src="' + u + '">' : '') + akIco().replace('kakico', 'kx-pin') + '</div><div class="kx-t"><b data-f="' + esc(fn) + '">' + esc(nm) + '</b><small>' + esc(T('k_now')) + ' ' + esc(d.doing || d.gerade || '…') + '</small><i>' + esc(LANG === 'en' ? 'Open file ›' : 'Akte öffnen ›') + '</i></div>'; kfixPl = ''; }
  { const b = el.querySelector('.kx-t b'); if (b) b.textContent = el.classList.contains('kx-card') ? String(d.name || '') : b.dataset.f; }
  el.hidden = false;
  const R = q => { const e = document.querySelector(q); if (!e || e.hidden) return ''; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(','); };
  const pl = [innerWidth, innerHeight, sheetKind, R('#sheet'), R('#fi-card'), R('#kdlg'), R('#tippwahl'), R('#place'), R('#tbar'), R('#hband'), kfixSig].join(';');
  if (pl === kfixPl && performance.now() > kfixNot) { const r = el.getBoundingClientRect(); let ok = true; for (const fx of [-5, r.width * .25, r.width / 2, r.width * .75, r.width + 5]) { for (const fy of [-5, r.height * .25, r.height / 2, r.height * .75, r.height + 5]) if (!kfixFrei(el, r.left + fx, r.top + fy)) { ok = false; break; } if (!ok) break; } if (!ok) kfixPl = ''; }   // später aufgetauchte Knöpfe (Suche …) → neu legen
  if (pl !== kfixPl) { kfixPl = pl; el.style.visibility = 'hidden'; const ok = kfixPlatz(el); kfixNot = ok ? 0 : performance.now() + 2000; if (!ok) { for (const c of KX_SH) el.classList.toggle(c, c === 'kx-m'); el.style.left = '6px'; el.style.top = Math.round(innerHeight * 0.5) + 'px'; }
    { const b = el.querySelector('.kx-t b'); if (b) b.textContent = el.classList.contains('kx-card') ? String(d.name || '') : b.dataset.f; } el.style.visibility = ''; } }
setInterval(() => { try { kfixTick(); } catch (e) { /* nie stören */ } }, 300);
addEventListener('keydown', e => { if (e.code !== 'Space' && e.key !== ' ') return; if (e.ctrlKey || e.metaKey || e.altKey) return; const tg = e.target; if (tg && (/^(input|textarea|select)$/i.test(tg.tagName) || tg.isContentEditable)) return;
  if (sheetKind !== 'file') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || akMine()) return; /* 32-FIX: Leertaste nur anheften, Lösen nur über den Knopf */ akToggle(); }, true);   // Leertaste in der Akte = anheften/lösen (sonst Pause wie bisher)
function bar(v, col) { return '<span class="kbar"><i style="width:' + Math.max(0, Math.min(100, v || 0)) + '%;background:' + col + '"></i></span>'; }
let lastCat = null, lastSub = {};
try { lastCat = localStorage.getItem('nebeltal_cat'); } catch (e) { /* kein Speicher */ }
let mode = null, curTool = null; // 'ghost' | 'paint'
const stageOf = () => safe(() => GG().stage !== undefined ? GG().stage : GG().S.stage, 0) || 0;
const stageNm = n => tt('s_stage' + n) || n;
const lockWhy = d => { if ((d.tier || 0) > stageOf()) { const n = safe(() => GG().nextStage, null); return T('k_lockWhy', { s: stageNm(d.tier) }) + (n ? ' ' + T('k_lockNeed', { p: n.pop, pn: n.popNow, a: n.ansehen, an: n.ansehenNow }) + (n.fest ? '' : ' ' + T('k_lockFest')) : ''); } return reqOf(d) ? (tt(reqOf(d)) || lockOf(d)) + (window.LEITER && /^s_fs_/.test(reqOf(d)) ? '.' + LEITER.warum(d.id) : '') /* 69-LEITER */ : lockOf(d); };
const SWATCH = { rosa: '#f4a8c4', mint: '#9fe0c0', tuerkis: '#35c4c0', koralle: '#ff7f6a', senf: '#d9a520', creme: '#f3e6c0', orange: '#ff9838', weiss: '#f6f2ea', rot: '#d83a34', blau: '#3a6ad8', himmel: '#8cc8f0', gruen: '#3fa858', gelb: '#f4d83a', lila: '#8a4ac0', flieder: '#c0a8e0', pink: '#f04aa0', schwarz: '#26222a', grau: '#8a8a92', weinrot: '#7a2434', oliv: '#7a7a3a', navy: '#243a6a', violett: '#5a2a8a' }, cap1 = s => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
const reqOf = d => { const id = Object.keys(GG().BDEF).find(k => GG().BDEF[k] === d); return id ? safe(() => SIM.reqLock(id), '') : ''; };
const lockOf = d => (d.tier || 0) > stageOf() ? T('k_needStage', { n: stageNm(d.tier) }) : reqOf(d) ? (reqOf(d) === 's_req_baeckerei' ? T('k_needBak') : (tt(reqOf(d)) || T('k_needBak'))) : (d.unlock && GG().S && GG().S.fame < d.unlock) ? T('locked', { n: d.unlock }) : '';
function toolOff() { const G = GG(); try { if (G.setTool) G.setTool(null); } catch (e) { /* egal */ } try { G.setGhost && G.setGhost(null); } catch (e) { /* egal */ } mode = null; curTool = null; $('tbar').hidden = true; $('place').hidden = true; window.ui && ui.lage && ui.lage(); }
function pickTool(id) {
  if (window.STORY && STORY.onTool && safe(() => STORY.onTool(id), false)) return;   // Rosie erklärt etwas, bevor der Bau-Schatten erscheint
  const G = GG(), d = G.BDEF[id], S = G.S, lk = lockOf(d);
  const shake = () => { const c = document.querySelector('#sheet .card[data-t="' + id + '"]'); if (c) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); } try { navigator.vibrate && navigator.vibrate([12, 40, 12]); } catch (e) { /* egal */ } };
  if (lk) { shake(); return ui.toast(lockWhy(d)); }
  if (id === 'park' && window.FWEG && G.BDEF.park_mal && S.gold >= (d.cost || 0)) return pickTool('park_mal');   /* 42-FLAECHE: Park wird wie jede Fläche aufgezogen */
  if (S.gold < (d.cost || 0)) { shake(); return ui.toast(T('k_poorX', { g: fmt((d.cost || 0) - Math.floor(S.gold)) })); }
  if (!(window.PCF && PCF.keepBuild())) ui.close(); curTool = id;   // PCFENSTER: am PC bleibt das Baumenü beim Bauen offen
  if (typeof G.setTool === 'function') G.setTool(id); else G.setGhost(id);
  if (G.ghost && !isRoad(id)) { mode = 'ghost'; ui.placing(); } else { mode = 'paint'; showTbar(); }
  try { navigator.vibrate && navigator.vibrate(8); } catch (e) { /* egal */ }
}
function showTbar() {
  const id = curTool; if (!id) return; const d = GG().BDEF[id];
  $('tbimg').src = thumb(id);
  $('tbhint').textContent = bName(id) + ' · ' + (id === 'road_remove' || id === 'water_fill' /* 29-WASSER */ ? T('k_removeHint') : /^road_/.test(id) ? T('k_roadHint') : T('k_paintHint'));
  $('tbcost').textContent = d.cost ? d.cost + '\u00a0G ' + T('k_perTile') : '';
  $('tbtxt').classList.toggle('poor', GG().S.gold < (d.cost || 0));
  $('tbdone').textContent = T('k_done'); $('tbar').hidden = false; $('place').hidden = true;
}
// ---------- Anheften ----------
{ const st = document.createElement('style'); st.textContent = '#sheet .who h2{hyphens:auto;overflow-wrap:anywhere;padding-right:48px}'; document.head.appendChild(st); }   // 48: lange Namen (Gebrauchtwagenplatz) nicht unter das X
let pins = []; try { pins = JSON.parse(localStorage.getItem('nebeltal_pins') || '[]').filter(x => +x); } catch (e) { pins = []; }
let pinS = null;   // 27B-MENSCHEN: Pins im Spielstand (S.pins); alte Geräte-Pins werden beim ersten Laden übernommen
const pinSync = () => { const S0 = safe(() => GG().S, null); if (!S0 || S0 === pinS) return; pinS = S0; if (Array.isArray(S0.pins)) pins = S0.pins.filter(x => +x).slice(0, 5); else S0.pins = pins.slice(); try { localStorage.setItem('nebeltal_pins', JSON.stringify(pins)); } catch (e) { /* egal */ } };
const savePins = () => { try { localStorage.setItem('nebeltal_pins', JSON.stringify(pins)); } catch (e) { /* egal */ } const S0 = safe(() => GG().S, null); if (S0) { S0.pins = pins.slice(); pinS = S0; } };
let pinSig = '';
// MELD M3 (Meldungen-Konzept 5): Handy = nur Gesicht 36 px + ein Eck-Punkt (rot Antrag/Warnung > grün Szene läuft > gold neue Zeile);
// höchstens ein Chip klappt nach rechts auf (nur rot/grün), mind. 4 s, Wechsel frühestens nach 10 s; Tipp = kurz aufklappen, 2. Tipp = Akte. PC: Text wechselt höchstens alle 10 s.
const pinX = { open: 0, t0: -1e9, why: '', tap: 0, tapT: -1e9, txt: {}, dotT: -1e9, dots: {} };
const VP31 = { w: innerWidth, h: innerHeight, n: 0 }; addEventListener('resize', () => { VP31.w = innerWidth; VP31.h = innerHeight; VP31.n++; });   // 31-PERF: Fenstergröße merken – innerWidth nach DOM-Änderungen erzwingt sonst jedes Mal ein Layout
const pinCompact = () => VP31.w <= 480 || VP31.h <= 430;
function pinDots(ds) {   // höchstens 1× je Sekunde
  const now = performance.now(); if (now - pinX.dotT < 900) return pinX.dots; pinX.dotT = now; const out = {}, N = window.NEWS, SL = window.STADTLEBEN, lv = N ? N.level : 'normal';
  const tt = o => o == null ? '' : typeof o === 'string' ? o : (LANG === 'en' ? o.en : o.de) || o.de || '';
  for (const d of ds) { let dot = '', s = '';
    const A = safe(() => (SL && SL.antraege || []).find(a => !a.done && a.pids && Object.values(a.pids).includes(d.id)), null), rows = safe(() => N && N.pinWho ? N.pinWho(d.id) : [], []);
    const warn = rows.find(o => o.lv === 'A' && o.u);
    if (A || warn) { dot = 'r'; s = warn ? tt(warn.t) : T('k_pinAnt'); }
    else if (lv !== 'ruhig') { const I = safe(() => SL && SL._run && SL._run.find(I => !I.done && I.def && I.def.g === 'S' && Object.values(I.roles || {}).some(p => p && p.id === d.id)), null);
      if (I) { dot = 'g'; s = I.news ? tt(I.news.t) : (d.doing || ''); } else if (rows.some(o => o.u && o.lv === 'B')) dot = 'y'; }
    out[d.id] = { dot, s }; }
  return (pinX.dots = out);
}
// 31-WUNSCH2: Baumenü – welche angehefteten Personen wünschen sich dieses Gebäude (Porträt + Vorname wie die Anheft-Schilder)
const bmPort = {};
function bmWishers(t0) { const S0 = safe(() => GG().S, null); if (!S0) return []; pinSync(); const o = [], seen = new Set();
  for (const w of S0.wishes || []) { if (w.t !== t0 || seen.has(w.pid)) continue; const p = safe(() => SIM.personById(w.pid), null); if (!p) continue; seen.add(w.pid); o.push({ id: p.id, first: p.first || '', pin: pins.includes(p.id) }); }
  return o.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0)); }
function bmPinWish(t0) { return bmWishers(t0).filter(x => x.pin).map(x => { const d = safe(() => GG().person(x.id), null); if (!d) return null; const k = x.id + ':' + d.moodKey; let u = bmPort[k]; if (!u) { const c = safe(() => portrait(d.look, d.moodKey, 0, d), null); u = bmPort[k] = c ? c.toDataURL() : ''; } return Object.assign({ url: u }, x); }).filter(Boolean); }
function drawPins() {
  const box = $('kpins'); if (!box) return; const G = GG(); if (!G.person) { box.innerHTML = ''; return; } pinSync();   // 27B-MENSCHEN
  const ds = pins.map(id => safe(() => G.person(id), null)).filter(Boolean); if (ds.length !== pins.length && G.S && G.S.people) { pins = ds.map(d => d.id); savePins(); }
  const cm = pinCompact(), now = performance.now(), dots = pinDots(ds), st = id => (dots[id] || {}).dot || '';
  let lab = '';
  if (cm) {
    const live = id => st(id) === 'r' || st(id) === 'g', cand = ds.filter(d => live(d.id)).sort((a, b) => (st(a.id) === 'r' ? 0 : 1) - (st(b.id) === 'r' ? 0 : 1));
    if (pinX.tap && now - pinX.tapT < 4000 && ds.some(d => d.id === pinX.tap)) { pinX.open = pinX.tap; pinX.why = 'tap'; }
    else { if (pinX.why === 'tap') { pinX.open = 0; pinX.why = ''; } pinX.tap = 0;
      if (pinX.open && !live(pinX.open) && now - pinX.t0 >= 4000) { pinX.open = 0; pinX.why = ''; }
      const c0 = cand[0]; if (c0 && c0.id !== pinX.open && now - pinX.t0 >= 10000 && (!pinX.open || !live(pinX.open) || (st(pinX.open) === 'g' && st(c0.id) === 'r'))) { pinX.open = c0.id; pinX.t0 = now; pinX.why = 'st'; } }
    const od = ds.find(d => d.id === pinX.open); if (od) lab = pinX.why === 'tap' ? (od.doing || '') : ((dots[od.id] || {}).s || od.doing || '');
  } else for (const d of ds) { const o = pinX.txt[d.id]; if (!o || (o.s !== (d.doing || '') && now - o.t >= 10000)) pinX.txt[d.id] = { s: d.doing || '', t: now }; }
  const pinLab = () => { if (!cm) return; let w = 0; for (const c of box.children) w = Math.max(w, c.offsetLeft + c.offsetWidth); for (const s of box.querySelectorAll('.pl')) { const b = s.parentNode; s.style.left = Math.max(42, w - b.offsetLeft + 4) + 'px'; } };   // aufgeklappt rechts neben der ganzen Leiste (auch mit 3. Spalte)
  const lwD = id => window.LW ? safe(() => LW.dots(id), null) : null;   // 27B-MENSCHEN: 3 kleine Siegel-Punkte unter dem Gesicht
  const sig = (cm ? 'c' : 'p') + ds.map(d => d.id + st(d.id) + String(lwD(d.id) || '') + (d.following ? 'f' : '') + d.moodKey + (cm ? (d.id === pinX.open ? '!' + lab : '') : (pinX.txt[d.id] || {}).s)).join('|') + LANG + '|' + VP31.n; if (sig === pinSig) { if (now - (pinX.labT || 0) > 2000) { pinX.labT = now; pinLab(); } return; } /* 31-PERF: nichts geändert → Etiketten nur alle 2 s nachmessen (pinLab las sonst 4×/s Layout-Maße) */ pinSig = sig; box.innerHTML = ''; box.classList.toggle('kc', cm);
  for (const d of ds) { const b = document.createElement('button'); b.className = (d.following ? 'fol' : ''); b.appendChild(portrait(d.look, d.moodKey, 0, d));
    const dt = st(d.id); if (dt) { const p = document.createElement('i'); p.className = 'pd ' + dt; b.appendChild(p); }
    { const lw = lwD(d.id); if (lw) { const q = document.createElement('span'); q.className = 'lwd'; q.innerHTML = lw.map(x => '<i' + (x ? ' class="on"' : '') + '></i>').join(''); b.appendChild(q); } }   // 27B-MENSCHEN
    const s = document.createElement('span');
    if (cm) { if (d.id === pinX.open) { s.className = 'pl'; s.innerHTML = esc(d.first || d.name) + '<small>' + esc(lab) + '</small>'; b.appendChild(s); b.classList.add('auf'); } b.setAttribute('aria-label', d.first || d.name || ''); }
    else { s.innerHTML = esc(d.first || d.name) + '<small>' + esc((pinX.txt[d.id] || {}).s || '') + '</small>'; b.appendChild(s); }
    b.onclick = () => { safe(() => G.focus && d.x !== undefined && !d.inside && G.focus(d.x, d.y));
      if (cm && pinX.open !== d.id && !(window.LRKEEP && LRKEEP())) { pinX.tap = d.id;   /* 28-LINKS: bei offenem Fenster gleich die Akte */ pinX.tapT = performance.now(); pinSig = ''; drawPins(); return; }   // 1. Tipp: kurz aufklappen
      ui.file(d); };
    box.appendChild(b); }
  pinLab();
}
// NA26: Meldungen nie über einem offenen Fenster (Blatt, Karten, Dialoge): zurückhalten, bis es zu ist (höchstens 3, Tages-Meldung nur die neueste)
const NAQ = [], NA_SKIP = new Set(['toasts', 'banner', 'dv-fps', 'game']), NA_WIN = '#sheet, .nx-card, #kdlg, .fd-card, #k2brief, #sfb-panel, .bn-res'; let naT = 0, naOn = 0;
function naKey(s) { try { return window.NEWS && NEWS.keyOf ? NEWS.keyOf(s) : null; } catch (e) { return null; } }
function naZu() { const box = $('toasts'); if (!box || !document.body) return false; const br = box.getBoundingClientRect(), y0 = br.top, y1 = br.top + Math.max(br.height, 84);
  for (const e of document.querySelectorAll(NA_WIN)) { if (e.hidden) continue; const r = e.getBoundingClientRect(); if (r.height >= 100 && r.width >= 160 && r.bottom > y0 && r.top < y1 && r.right > br.left && r.left < br.right && getComputedStyle(e).display !== 'none') return true; }   // bekannte Fenster immer
  for (const e of document.body.children) { if (e === box || NA_SKIP.has(e.id) || e.hidden) continue; const cs = getComputedStyle(e); if ((cs.position !== 'fixed' && cs.position !== 'absolute') || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
    if (!(parseInt(cs.zIndex, 10) >= 20)) continue; const r = e.getBoundingClientRect(); if (r.height < 100 || r.width < 160) continue; if (r.bottom > y0 && r.top < y1 && r.right > br.left && r.left < br.right) return true; }
  return false; }
function naHold(s, minor, k) { if (k === 's_dawn') for (let i = NAQ.length - 1; i >= 0; i--) if (NAQ[i].k === 's_dawn') NAQ.splice(i, 1); NAQ.push({ s, minor, k }); while (NAQ.length > 1) NAQ.shift(); }   // MELD: nach dem Fenster höchstens 1 zurückgehaltene Karte, Rest steht in der Glocke
function naTick() { const box = $('toasts'); if (!box || (!NAQ.length && !box.children.length)) { if (box) box.style.visibility = ''; return; } const zu = naZu(); box.style.visibility = zu ? 'hidden' : '';
  if (zu) naT = performance.now();   /* MELD: erst 2 s nach dem Schließen */
  if (!zu && NAQ.length && performance.now() - naT > 2000) { naT = performance.now(); const a = NAQ.shift(); safe(() => window.ui.toast(a.s, a.minor, true)); } }
// ---------- 31-KARTE: Texte und Aussehen von Rosie-Karte, Tagebuch und Fenster-Punkten ----------
Object.assign(I18N.de, { k_tb: 'Tagebuch', k_tbSo: 'Was bisher geschah', k_tbLeer: 'Noch keine Einträge. Was Rosie und die anderen erzählen, steht hier zum Nachlesen.', k_tbKap: 'Kapitel {n}', k_tbTag: 'Tag {n}', k_tbFrueher: 'früher', k_tbNeu: '{n} neu', k_flMehr: 'lesen' });
Object.assign(I18N.en, { k_tb: 'Journal', k_tbSo: 'The story so far', k_tbLeer: 'No entries yet. What Rosie and the others tell you is kept here to read again.', k_tbKap: 'Chapter {n}', k_tbTag: 'Day {n}', k_tbFrueher: 'earlier', k_tbNeu: '{n} new', k_flMehr: 'read' });
let kflOn = 0;
// 31-WUNSCH2: erledigte Aufgaben – sichtbar, abgeschlossen (grüner Pixel-Haken, ausgegraut, kein Knopf), einklappbar „Erledigt (n)“.
// Gerade fertig gewordene erscheinen kurz als Karte mit Haken-Effekt, dann rutschen sie in den Block. Offenes Fenster prüft jede Sekunde auf neu Erledigtes.
let hakURL = ''; const haken = () => { if (!hakURL) { const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d'), P = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  P(0, 0, 12, 12, '#2f7a2a'); P(1, 1, 10, 10, '#6fd08a'); const pts = [[2, 6], [3, 7], [4, 8], [5, 7], [6, 6], [7, 5], [8, 4], [9, 3]]; for (const [a, b] of pts) { P(a, b, 2, 2, '#fff8e6'); } P(1, 1, 10, 1, '#9ff0b0'); hakURL = c.toDataURL(); } return '<img class="khak" alt="" src="' + hakURL + '">'; };
const gSeen = new Set(); let gSeenInit = false, gNeu = [], gOpen = { story: false, brett: false }, gTimer = 0, gSig = '';
function gDoneHtml(art, list) { if (!list.length) return ''; const neu = gSeenInit ? list.filter(o => !gSeen.has(o.k)) : []; for (const o of neu) gNeu.push(o.k);
  const fertig = neu.map(o => '<div class="kg-act kfertig"><b>' + haken() + ' ' + esc(o.title) + '</b><em>' + esc(t('w2_erl', { g: fmt(o.gold) })) + '</em></div>').join('');
  const rest = list.filter(o => !neu.includes(o));
  return fertig + (rest.length ? '<details class="kdone" data-art="' + art + '"' + (gOpen[art] ? ' open' : '') + '><summary>' + haken() + ' ' + esc(t('w2_erlN', { n: rest.length })) + '</summary><ul>' + rest.map(o => '<li>' + haken() + '<span>' + esc(o.title) + '</span><em>' + esc(o.gold ? t('w2_erl', { g: fmt(o.gold) }) : t('w2_erl0')) + '</em></li>').join('') + '</ul></details>' : ''); }
// 32-KAP: Kapitel-Block oben im Aufgaben-Fenster – Kapitel 1/2/3 mit Haken bzw. „jetzt: …“, Schritte je Kapitel zum Aufklappen (Liste scrollt selbst).
// Nach Kapitel 3: „Fogwick gehört dir – freies Spiel“ mit Rückblick und „Was dich noch erwartet“ (Großbauten mit Einwohner-Schwelle, Firmen, Busnetz, Fundstücke). Demo: nur Kapitel 1.
const KK = { de: { kap: 'Kapitel {n}', kw: 'Kapitel', ks: 'Kap.', jetzt: 'jetzt: {t}', bald: 'Startet mit einem Brief im Rathaus', zu: 'kommt noch', schritt: 'Schritt {a}/{b}', fertig: 'geschafft',
    frei: 'Fogwick gehört dir – freies Spiel', freiP: 'Die Geschichte ist erzählt. Fogwick wächst weiter, so weit du willst.', rb: 'Rückblick', einw: 'Einwohner', jahre: 'Jahre', alb: 'Album-Seiten', fund: 'Fundstücke', gross: 'Großbauten',
    ew: 'Was dich noch erwartet', abE: 'ab {n} Einwohnern', nochE: 'noch {n} Einwohner', geht: 'jetzt möglich', gebaut: 'gebaut', firma: 'Firmen mit bis zu {m} Mitgliedern', bus: 'Busnetz mit bis zu {m} Linien', busN: '{n}/{m} Linien', alleF: 'Alle Fundstücke finden',
    t1: 'Neuer Anfang', t2: 'Das Licht in der Sternwarte', t3: 'Das Signal aus den Hollow Works' },
  en: { kap: 'Chapter {n}', kw: 'Chapter', ks: 'Ch.', jetzt: 'now: {t}', bald: 'Begins with a letter at the town hall', zu: 'still to come', schritt: 'Step {a}/{b}', fertig: 'complete',
    frei: 'Fogwick is yours – free play', freiP: 'The story has been told. Fogwick keeps growing, as far as you like.', rb: 'Looking back', einw: 'Residents', jahre: 'Years', alb: 'Album pages', fund: 'Finds', gross: 'Landmarks',
    ew: 'Still ahead', abE: 'from {n} residents', nochE: '{n} more residents', geht: 'available now', gebaut: 'built', firma: 'Companies with up to {m} members', bus: 'Bus network with up to {m} lines', busN: '{n}/{m} lines', alleF: 'Find every find',
    t1: 'A New Beginning', t2: 'The Light in the Observatory', t3: 'The Signal from the Hollow Works' } };
const kkT = (k, o) => { let s = (KK[LANG] || KK.de)[k] || KK.de[k] || k; if (o) for (const n in o) s = s.split('{' + n + '}').join(o[n]); return s; };
let kkOpen = 0;   /* aufgeklapptes Kapitel (0 = keins) */
function kkData() { const G = GG(), S0 = G.S; if (!S0 || !window.STORY) return null; const F = S0.flags || {}, demo = !!window.FOGWICK_DEMO, kap = +F.kapitel || 1;
  const st1 = S0.story || { i: 0, done: {} }, Q1 = safe(() => STORY.quests, []) || [];
  const l1 = Q1.map((q, i) => ({ title: safe(() => STORY.tx(q.title), q.id), done: !!(st1.done || {})[q.id], active: i === st1.i && !F.kapEnd && !F.free }));
  const l2 = demo ? [] : safe(() => window.K2 ? K2.list : [], []) || [], l3 = demo ? [] : safe(() => window.K3 ? K3.list : [], []) || [];
  const c = [{ n: 1, list: l1, ok: !!(F.kapEnd || F.free || (Q1.length && st1.i >= Q1.length)), on: kap < 2 }];
  if (!demo && window.K2) c.push({ n: 2, list: l2, ok: !!(F.k2end || kap >= 3), on: kap === 2 });
  if (!demo && window.K3) c.push({ n: 3, list: l3, ok: !!F.k3end, on: kap >= 3 });
  for (const k of c) { k.t = kkT('t' + k.n); k.dn = k.list.filter(q => q.done).length; }
  const cu = safe(() => STORY.current, null), ak = c.find(k => !k.ok);
  return { c, frei: !demo && c.length === 3 && c.every(k => k.ok), ak, cu }; }
function kkHtml(D) { if (!D) return '';
  const chip = k => { const st = k.ok ? 'ok' : k === D.ak ? 'now' : 'zu', klick = k.ok || (k === D.ak && k.list.some(q => q.done));
    return '<span class="kk-c ' + st + (kkOpen === k.n ? ' auf' : '') + (klick ? ' kl" role="button" tabindex="0" data-kk="' + k.n + '"' : '"') + '>' + (k.ok ? haken() : '<i class="kk-d"></i>') + '<span><b class="kk-w">' + esc(kkT('kw')) + '</b><b class="kk-k">' + esc(kkT('ks')) + '</b> ' + k.n + (k === D.ak && k.list.length ? ' · ' + Math.min(k.list.length, k.dn + 1) + '/' + k.list.length : '') + '</span>' + (klick ? '<i class="kk-v"></i>' : '') + '</span>'; };
  let h = '<div class="kkap"><div class="kk-row">' + D.c.map(chip).join('') + '</div>';
  if (D.ak) { const k = D.ak, run = k.on && D.cu && (k.n === 1 ? !D.cu.chapter : D.cu.chapter === k.n);
    h += '<p class="kk-now"><b>' + esc(kkT('kap', { n: k.n })) + ' · ' + esc(k.t) + '</b><span>' + (run ? esc(kkT('jetzt', { t: D.cu.title })) : esc(kkT('bald'))) + '</span></p>'; }
  const o = D.c.find(k => k.n === kkOpen);
  if (o) h += '<ul class="kk-l"><li class="kk-h">' + esc(kkT('kap', { n: o.n }) + ' · ' + o.t) + '<em>' + o.dn + '/' + o.list.length + '</em></li>' + o.list.map(q => '<li class="' + (q.done ? 'dn' : q.active ? 'ak' : 'of') + '">' + (q.done ? haken() : '<i class="kk-d"></i>') + '<span>' + esc(q.title) + '</span></li>').join('') + '</ul>';
  return h + '</div>'; }
function kkFrei() { const G = GG(), S0 = G.S, pop = S0.people.length, B = G.BDEF || {}, bm = t => safe(() => ui._bm.bName(t), t), hat = t => S0.b.some(b => b.t === t);
  const gross = Object.keys(B).filter(k => B[k] && B[k].gross && B[k].need && B[k].need.pop).sort((a, b) => B[a].need.pop - B[b].need.pop);
  const y = safe(() => G.calendar().year, 1985), alb = safe(() => ALBUM.count(), 0), fn = safe(() => FUND.found().length, 0), ft = safe(() => FUND.TOTAL, 0), gb = gross.filter(hat).length;
  const cell = (k, v) => '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>';
  const it = (name, sub, ok) => '<li class="' + (ok ? 'dn' : '') + '">' + (ok ? haken() : '<i class="kk-d"></i>') + '<span>' + esc(name) + '</span><em>' + esc(sub) + '</em></li>';
  const pS = n => pop >= n ? kkT('geht') : kkT('nochE', { n: n - pop });
  let L = gross.map(k => { const n = B[k].need.pop; return { n, h: it(bm(k), hat(k) ? kkT('gebaut') : kkT('abE', { n }) + ' · ' + pS(n), hat(k)) }; });
  const mem = 6, mPop = 650; L.push({ n: mPop, h: it(kkT('firma', { m: mem }), pop >= mPop ? kkT('geht') : kkT('abE', { n: mPop }) + ' · ' + pS(mPop), pop >= mPop) });
  { const nl = safe(() => (S0.busnetz && S0.busnetz.linien || []).length, 0); L.push({ n: 0, h: it(kkT('bus', { m: 4 }), kkT('busN', { n: nl, m: 4 }), nl >= 4) }); }
  if (ft) L.push({ n: 1e9, h: it(kkT('alleF'), fn + '/' + ft, fn >= ft) });
  L = L.sort((a, b) => a.n - b.n);
  return '<div class="kfrei"><h3>' + haken() + ' ' + esc(kkT('frei')) + '</h3><p class="mut sm">' + esc(kkT('freiP')) + '</p><small class="mut">' + esc(kkT('rb')) + '</small><div class="kf-rb">' + cell(kkT('einw'), pop) + cell(kkT('jahre'), y > 1985 ? '1985–' + y : '1985') + cell(kkT('alb'), alb) + cell(kkT('fund'), fn + '/' + ft) + cell(kkT('gross'), gb + '/' + gross.length) + '</div>'
    + safe(() => window.FREIZIEL ? FREIZIEL.html() : '', '') /* 33-ZIEL: Ziel-Leiter */ + '<small class="mut">' + esc(kkT('ew')) + '</small><ul class="kf-ew">' + L.map(o => o.h).join('') + '</ul></div>'; }
function kkCss() { if ($('k32kap')) return; const st = document.createElement('style'); st.id = 'k32kap';
  st.textContent = '#sheet.kgoals .body{overflow-y:auto;overscroll-behavior:contain}'
    + '#sheet .kkap{margin:0 0 8px}#sheet .kk-row{display:flex;flex-wrap:wrap;gap:6px}#sheet .kk-c{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:3px 10px;border-radius:8px;border:2px solid #b8a888;background:#ece4d2;color:#6a6050;font-size:15px;line-height:1.1;cursor:default;box-sizing:border-box}#sheet .kk-c.kl{cursor:pointer}'
    + '#sheet .kk-c.ok{border-color:#3f8a3a;background:#dff3d6;color:#2f5a22}#sheet .kk-c.now{border-color:#b8741a;background:#fff1cf;color:#5a3a10}#sheet .kk-c.zu{opacity:.6}#sheet .kk-c.auf{box-shadow:inset 0 0 0 2px rgba(90,60,20,.25)}'
    + '#sheet .kk-v{border:5px solid transparent;border-top-color:currentColor;transform:translateY(3px);opacity:.7}#sheet .kk-c.auf .kk-v{transform:rotate(180deg) translateY(3px)}'
    + '#sheet i.kk-d{flex:none;display:inline-block;width:10px;height:10px;margin:0 4px;border-radius:2px;background:#b8a888;box-shadow:0 0 0 2px #ece4d2,0 0 0 3px #b8a888}#sheet .kk-c.now i.kk-d{background:#e8a030;box-shadow:0 0 0 2px #fff1cf,0 0 0 3px #b8741a}'
    + '#sheet .kk-now{margin:6px 0 0;display:flex;flex-wrap:wrap;gap:0 8px;align-items:baseline;font-size:15px;line-height:1.25}#sheet .kk-now b{font-size:15px}#sheet .kk-now span{min-width:0}#sheet .kk-now em{font-style:normal;font-size:13px;color:#7a5a2c;white-space:nowrap}'
    + '#sheet ul.kk-l,#sheet ul.kf-ew{list-style:none;margin:6px 0 0;padding:0 8px 4px;border:2px solid #b8a888;border-radius:8px;background:#f4eddd;max-height:min(34vh,240px);overflow-y:auto;overscroll-behavior:contain}'
    + '#sheet ul.kk-l li,#sheet ul.kf-ew li{display:flex;align-items:center;gap:6px;padding:4px 0;border-top:1px dashed #c8b898;font-size:14px;line-height:1.2}#sheet ul.kk-l li:first-child,#sheet ul.kf-ew li:first-child{border-top:0}'
    + '#sheet ul.kk-l li span,#sheet ul.kf-ew li span{flex:1;min-width:0}#sheet ul.kk-l li.dn span{opacity:.8}#sheet ul.kk-l li.of{opacity:.55}#sheet ul.kk-l li.ak span{font-weight:700;color:#5a3a10}#sheet ul.kk-l li.kk-h{font-size:13px;color:#7a5a2c;position:sticky;top:0;background:#f4eddd}#sheet ul.kk-l em,#sheet ul.kf-ew em{margin-left:auto;font-style:normal;font-size:13px;color:#7a5a2c;text-align:right}#sheet ul.kf-ew li.dn em{color:#3f7a3a}'
    + '#sheet .kfrei{margin:4px 0 8px;padding:8px 10px;border:2px solid #3f8a3a;border-radius:10px;background:#eef6e4}#sheet .kfrei h3{margin:0 0 2px;display:flex;align-items:center;gap:6px;font-size:18px;color:#2f5a22}#sheet .kfrei p{margin:0 0 6px}'
    + '#sheet .kf-rb{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:4px 6px;margin:2px 0 8px}#sheet .kf-rb div{display:flex;flex-direction:column;padding:3px 6px;border-radius:6px;background:#f7f1e2;border:1px solid #c8b898;min-width:0}#sheet .kf-rb span{font-size:12px;color:#7a5a2c}#sheet .kf-rb b{font-size:17px}'
    + '#sheet .kfrei ul.kf-ew{max-height:none;overflow:visible;background:#f7f1e2}#sheet ul.kf-ew li{flex-wrap:wrap;gap:0 6px}#sheet ul.kf-ew li span{flex:1 1 60%}#sheet ul.kf-ew li em{flex:1 0 100%;margin:0;padding-left:30px;text-align:left;box-sizing:border-box}#sheet ul.kf-ew li.dn em{flex:0 0 auto;padding-left:0;margin-left:auto}#sheet ul.kf-ew li.dn{flex-wrap:nowrap}@media (min-width:700px){#sheet ul.kf-ew li{flex-wrap:nowrap}#sheet ul.kf-ew li em{flex:0 1 auto;padding-left:0;margin-left:auto;text-align:right}}' + '#sheet .kk-row{gap:5px}#sheet .kk-c{padding:3px 8px}#sheet .kk-c b{font-weight:inherit}#sheet .kk-k{display:none}@media (max-width:480px){#sheet .kk-w{display:none}#sheet .kk-k{display:inline}#sheet .kk-c{padding:3px 6px;gap:4px}}';
  document.head.appendChild(st); }
function gSigNow() { return safe(() => (window.STORY && STORY.list ? STORY.list.filter(q => q.done).length : 0) + ':' + (window.BRETT && BRETT.on ? BRETT.done + ':' + BRETT.list.map(v => v.cur).join(',') : ''), ''); }
function gDoneWire() { gDoneCss(); const sh = $('sheet'); if (!sh) return;
  for (const d of sh.querySelectorAll('details.kdone')) d.addEventListener('toggle', () => { gOpen[d.dataset.art] = d.open; });
  /* alles jetzt Gezeigte gilt als gesehen; neu Erledigtes wird nach dem Effekt (1,8 s) in den Block geschoben */
  const merken = () => { safe(() => { for (const q of (STORY.list || [])) if (q.done) gSeen.add('s:' + q.title); }); safe(() => { for (const h of (BRETT.hist || [])) gSeen.add('b:' + h.type + ':' + h.day + ':' + h.title); }); gSeenInit = true; };
  const hatte = gNeu.length; gNeu = []; merken(); gSig = gSigNow();
  if (hatte) setTimeout(() => { if (sheetKind === 'goals') { const b = sh.querySelector('.body'), st = b ? b.scrollTop : 0, scM = scrMerk(); ui.goals(); const b2 = $('sheet').querySelector('.body'); if (b2) b2.scrollTop = st; scrSetz(scM); } }, 1800);   /* 32-SCROLL */
  clearInterval(gTimer); gTimer = setInterval(() => { if (sheetKind !== 'goals') { clearInterval(gTimer); return; } if (!scrRuhig()) return;   /* 32-SCROLL */ const s2 = gSigNow(); if (s2 !== gSig) { gSig = s2; const b = sh.querySelector('.body'), st = b ? b.scrollTop : 0, scM = scrMerk(); gSeenInit = true; ui.goals(); const b2 = $('sheet').querySelector('.body'); if (b2) b2.scrollTop = st; scrSetz(scM); } }, 1000); }
// 31-WUNSCH2: Bau-Schatten in der Umschau (render.js renderOverview ruft OVGHOST): Grundriss mit Außenlinie (gültig warm-gold, ungültig sanft rot),
// Eingang, Wunschplatz-Bereich und Haus-Bild; Weg-Plan zeichnet ui.roadCheck wie nah (gelbe Punkte, G.clientOf stimmt in jeder Zoomstufe).
// 31-WUNSCH2: Boden-Hervorhebung beim Platzieren (render.js ruft BAUBODEN im Licht-Bild): saubere, leicht leuchtende Außenlinie um den Grundriss
// (gültig warm-weiß/gold, ungültig sanftes Rot nur an der Linie), innen nur ein Hauch Tönung; Wunschbereich = zart getönte Fläche + weiche Randlinie.
window.BAUBODEN = o => { const { ghost: g, d, ok, cx, cy, VW, VH, fR, fG, fB, NOF, toScreen, tintTile, tS } = o, pu = 0.5 + 0.5 * Math.sin(tS * 2.6);
  const px = (vx, vy, c, a) => { vx = Math.round(vx); vy = Math.round(vy); if (vx < 0 || vy < 0 || vx >= VW || vy >= VH) return; const q = vy * VW + vx; fR[q] = fR[q] * (1 - a) + c[0] * a; fG[q] = fG[q] * (1 - a) + c[1] * a; fB[q] = fB[q] * (1 - a) + c[2] * a; NOF[q] = 1; };
  const seg = (ax, ay, bx, by, c, a, glow) => { const p = toScreen(ax, ay, 0), q = toScreen(bx, by, 0), n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))));
    for (let k = 0; k <= n; k++) { const X = p[0] + (q[0] - p[0]) * k / n - cx, Y = p[1] + (q[1] - p[1]) * k / n - cy; px(X, Y, c, a); px(X, Y - 1, c, a * 0.85); if (glow) { px(X, Y + 1, glow, 0.35); px(X, Y - 2, glow, 0.35); px(X - 1, Y, glow, 0.25); px(X + 1, Y, glow, 0.25); } } };
  /* Wunschbereich: Felder mit Manhattan-Abstand ≤ r um den Wunschplatz, nur Boden, Randlinie an den Außenkanten */
  for (const w of o.wish || []) { const r = w.r || 3, inA = (x, y) => Math.abs(x - w.hx) + Math.abs(y - w.hy) <= r, fc = w.ok ? [1.0, 1.9, 1.15] : [2.0, 1.75, 1.05], lc = w.ok ? [1.5, 2.6, 1.6] : [2.6, 2.25, 1.35];
    for (let y = w.hy - r; y <= w.hy + r; y++) for (let x = w.hx - r; x <= w.hx + r; x++) { if (!inA(x, y)) continue; tintTile(x, y, fc, 0.13, cx, cy, 2);
      if (!inA(x, y - 1)) seg(x * 16, y * 16, (x + 1) * 16, y * 16, lc, 0.7); if (!inA(x, y + 1)) seg(x * 16, (y + 1) * 16, (x + 1) * 16, (y + 1) * 16, lc, 0.7); if (!inA(x - 1, y)) seg(x * 16, y * 16, x * 16, (y + 1) * 16, lc, 0.7); if (!inA(x + 1, y)) seg((x + 1) * 16, y * 16, (x + 1) * 16, (y + 1) * 16, lc, 0.7); }
    tintTile(w.hx, w.hy, lc, 0.35, cx, cy, 2); }
  /* Grundriss */
  const x0 = g.x * 16, y0 = g.y * 16, x1 = (g.x + d.w) * 16, y1 = (g.y + d.h) * 16, lc = ok ? [2.9, 2.55, 1.7] : [2.6, 0.85, 0.7], gl = ok ? [2.2, 1.7, 0.7] : [1.8, 0.4, 0.3], a = ok ? 0.8 + 0.2 * pu : 0.95;
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) tintTile(g.x + i, g.y + j, ok ? [2.3, 2.1, 1.5] : [1.6, 0.6, 0.5], ok ? 0.1 + 0.05 * pu : 0.08, cx, cy, 2);
  seg(x0, y0, x1, y0, lc, a, gl); seg(x1, y0, x1, y1, lc, a, gl); seg(x1, y1, x0, y1, lc, a, gl); seg(x0, y1, x0, y0, lc, a, gl);
  return true; };
const ovImg = {};
/* 32-FERN: Bau-Schatten der Übersicht mit dem echten, gedrehten Modell (render.js G.ghostBild) an seinem Platz; ganz weit draußen mind. 14 px breit (um die Mitte vergrößert) */
function ovGB(ctx, P, g, SC, ok) { const b = safe(() => GG().ghostBild && GG().ghostBild(), null); if (!b || !b.c) return false; const o = P(g.x, g.y), k = Math.max(SC, 14 / Math.max(1, b.w)), x0 = o[0] - b.ax * SC, y0 = o[1] - b.ay * SC, cx = x0 + b.w * SC / 2, by = y0 + b.h * SC;
  ctx.globalAlpha = ok ? 0.95 : 0.6; ctx.imageSmoothingEnabled = k < 1; ctx.drawImage(b.c, cx - b.w * k / 2, by - b.h * k, b.w * k, b.h * k); ctx.globalAlpha = 1; return true; }
window.OVGHOST = (ctx, toScreen, cam, SC, g) => { const d = safe(() => SIM.PD(g.t), null); if (!d) return; const ok = safe(() => GG().canGhost(), false), warten = !!(ui.wegW && ui.wegW.warten && !ui.wegW.plan);
  const P = (X, Y) => { const s0 = toScreen(X * 16, Y * 16, 0); return [(s0[0] - cam.x) * SC, (s0[1] - cam.y) * SC]; };
  const poly = (x0, y0, w, h) => { const a = [P(x0, y0), P(x0 + w, y0), P(x0 + w, y0 + h), P(x0, y0 + h)]; ctx.beginPath(); ctx.moveTo(a[0][0], a[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(a[i][0], a[i][1]); ctx.closePath(); return a; };
  ctx.save();
  for (const w of safe(() => GG().ghostWish(), []) || []) { const r = w.r || 3, c = P(w.hx + 0.5, w.hy + 0.5), ex = P(w.hx + 0.5 + r, w.hy + 0.5)[0] - c[0], ey = P(w.hx + 0.5 + r, w.hy + 0.5 + r)[1] - c[1];
    const rx = Math.max(8, Math.hypot(ex, ey) * 1.05), ry = rx / 2; ctx.beginPath(); ctx.ellipse(c[0], c[1], rx, ry, 0, 0, 7); ctx.fillStyle = w.ok ? 'rgba(120,220,140,.18)' : 'rgba(255,214,120,.16)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = w.ok ? 'rgba(160,240,170,.85)' : 'rgba(255,224,150,.8)'; ctx.stroke(); }
  const col = ok ? (warten ? '#ffd27a' : '#fff0c0') : '#ff8a78';
  poly(g.x, g.y, d.w, d.h); ctx.fillStyle = ok ? 'rgba(255,240,190,.22)' : 'rgba(255,120,100,.18)'; ctx.fill();
  ctx.shadowColor = ok ? 'rgba(255,220,140,.9)' : 'rgba(255,90,70,.8)'; ctx.shadowBlur = 6; ctx.lineWidth = Math.max(1.5, Math.min(3, SC * 2)); ctx.strokeStyle = col; ctx.stroke(); ctx.shadowBlur = 0;
  { const c = P(g.x + d.w / 2, g.y + d.h / 2), rx = Math.max(20, Math.abs(P(g.x + d.w, g.y)[0] - P(g.x, g.y + d.h)[0]) * 0.75), t0 = performance.now() / 1000;   /* weit draußen: pulsierender Ring, damit der kleine Schatten auffällt */
    ctx.beginPath(); ctx.ellipse(c[0], c[1], rx * (1 + 0.08 * Math.sin(t0 * 4)), rx * 0.5 * (1 + 0.08 * Math.sin(t0 * 4)), 0, 0, 7); ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); ctx.setLineDash([]); }
  if (!ovGB(ctx, P, g, SC, ok)) /* 32-FERN: Haus-Bild in aktueller Drehung, sonst wie bisher das Vorschaubild */ { const u = thumb(g.t); let im = ovImg[g.t]; if (!im && u) { im = ovImg[g.t] = new Image(); im.src = u; } const c = P(g.x + d.w / 2, g.y + d.h / 2), wd = Math.max(14, Math.abs(P(g.x + d.w, g.y)[0] - P(g.x, g.y + d.h)[0]) * 0.9);
    if (im && im.complete && im.naturalWidth) { ctx.globalAlpha = ok ? 0.95 : 0.6; ctx.imageSmoothingEnabled = false; const hh = wd * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, c[0] - wd / 2, c[1] - hh * 0.8, wd, hh); ctx.globalAlpha = 1; } }
  { const dr = safe(() => SIM.doorOf({ t: g.t, x: g.x, y: g.y }), null); if (dr) { const c = P(dr[0] + 0.5, dr[1] + 0.5), r = Math.max(2.5, SC * 4); ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 7); ctx.fillStyle = '#ffd24a'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#5a3010'; ctx.stroke(); } }
  ctx.restore(); };
function akCss() { if ($('k31akte')) return; const st = document.createElement('style'); st.id = 'k31akte';
  st.textContent = '#kakpb{position:absolute;top:6px;right:54px;z-index:3;min-height:40px;height:40px;padding:2px 10px;display:flex;align-items:center;gap:5px;font-size:15px;white-space:nowrap}#kakpb img.kakico{width:20px;height:20px;image-rendering:pixelated}#kakpb.on{background:#e8c878!important;border-color:#8a5a1c!important;color:#3a2408!important}#kakpb.on img.kakico{transform:rotate(-30deg)}@media (orientation:portrait){#sheet.kbig .kf-hd{padding-right:92px}#kakpb span{display:none}}@media (orientation:landscape) and (max-height:520px){#sheet:not(.kpinned) #kakpb{top:54px;right:6px;padding:2px 9px}#kakpb span{display:none}}#kfb .kf-hd{position:sticky;top:0;z-index:2;background:var(--pap,#f8ecd0);box-shadow:0 3px 0 -1px #c9a46a66;margin-top:-1px;padding-top:1px}@media not all and (max-height:480px) and (min-width:640px){#kfb .kf-l{display:contents}}#sheet .x,#sheet #kakpb,#sheet #akpb2{z-index:4}'   /* 32-JOB2: Kopfzeile (Bild, Name) bleibt stehen, der Inhalt scrollt darunter – X und „Offen lassen“ liegen nie über Text */   /* 32-JOB: quer (844×390) lag „Offen lassen“ über der Kachel „Vorlieben“ – nur Symbol, unter dem Schließen-Knopf in der freien rechten Spalte */
    + '#sheet.kpinned #kfb{padding-top:2px}body.kakpin #sheet.kpinned{box-shadow:0 0 0 2px var(--woodD,#5a3010),0 6px 0 2px rgba(45,22,6,.35),0 0 0 5px #e8c878!important}'
    /* Handy hochkant: rechts neben der linken Knopf-Leiste, fast bis zum unteren Rand (39-AKTE: doppelt so lang); beim Bauen kürzer, damit die Bau-Leiste frei bleibt */
    + '@media (orientation:portrait){body.kakpin #sheet.kpinned{top:calc(env(safe-area-inset-top) + 122px)!important;bottom:auto!important;left:68px!important;right:6px!important;width:auto!important;max-width:none!important;transform:none!important;height:auto!important;max-height:min(80vh,calc(100vh - 134px - env(safe-area-inset-top) - env(safe-area-inset-bottom)),720px)!important;z-index:25}body.kakpin:has(#place:not([hidden])) #sheet.kpinned{max-height:min(48vh,calc(100vh - 290px))!important}body.kakpin #sheet.kpinned .kf-grid{display:block!important}body.kakpin #sheet.kpinned .kf-tiles{grid-template-columns:repeat(2,minmax(0,1fr))!important}#sheet.kpinned #kakpb span{display:none}}'
    /* quer: rechts angedockt, über dem Bau-Knopf */
    + '@media (orientation:landscape) and (max-height:520px){body.kakpin:has(#place:not([hidden])) #sheet.kpinned{bottom:calc(env(safe-area-inset-bottom) + 132px)!important}body.kakpin #sheet.kpinned{top:calc(env(safe-area-inset-top) + 64px)!important;bottom:calc(env(safe-area-inset-bottom) + 96px)!important;left:auto!important;right:calc(env(safe-area-inset-right) + 6px)!important;width:min(48vw,400px)!important;max-width:none!important;transform:none!important;height:auto!important;max-height:none!important;z-index:25}body.kakpin #sheet.kpinned .kf-grid{display:block!important}#sheet.kpinned #kakpb span{display:none}}'
    /* PC: schwebend rechts (verschiebbar über pcfenster.js) */
    + '@media (orientation:landscape) and (min-height:521px){body.kakpin #sheet.kpinned{top:calc(env(safe-area-inset-top) + 60px);bottom:auto;left:auto;right:12px;transform:none;width:min(440px,44vw);max-height:calc(100vh - 190px)!important;z-index:25}body.kakpin:has(#place:not([hidden])) #sheet.kpinned{max-height:calc(100vh - 260px)!important}body.kakpin #sheet.kpinned .kf-grid{display:block}}';
  document.head.appendChild(st); }
function gDoneCss() { if ($('k31erl')) return; const st = document.createElement('style'); st.id = 'k31erl';
  st.textContent = 'img.khak{width:18px;height:18px;image-rendering:pixelated;vertical-align:-3px;flex:none}'
    + '#sheet details.kdone{margin:8px 0 2px;border:2px solid #b8a888;border-radius:8px;background:#ece4d2;color:#6a6050}#sheet details.kdone summary{cursor:pointer;padding:5px 8px;font-size:16px;list-style:none;display:flex;align-items:center;gap:6px;min-height:34px}#sheet details.kdone summary::-webkit-details-marker{display:none}'
    + '#sheet details.kdone summary::after{content:"";margin-left:auto;border:6px solid transparent;border-top-color:#8a7a5a;transform:translateY(3px)}#sheet details.kdone[open] summary::after{transform:rotate(180deg) translateY(3px)}'
    + '#sheet details.kdone ul{margin:0;padding:0 8px 6px;list-style:none;max-height:none}#sheet details.kdone li{display:flex;align-items:center;gap:6px;padding:3px 0;border-top:1px dashed #c8b898;font-size:14px;line-height:1.15}#sheet details.kdone li span{flex:1;min-width:0;text-decoration:line-through;text-decoration-color:#9a8a6a;opacity:.85}#sheet details.kdone li em{font-style:normal;font-size:13px;color:#3f7a3a;white-space:nowrap}'
    + '#sheet .kg-act.kfertig{background:#dff3d6!important;border-color:#3f8a3a!important;animation:kfertig 1.8s ease forwards;overflow:hidden}#sheet .kg-act.kfertig b{display:flex;align-items:center;gap:6px}#sheet .kg-act.kfertig img.khak{width:24px;height:24px;animation:khakpop .5s ease-out}#sheet .kg-act.kfertig em{color:#2f6a22}'
    + '@keyframes khakpop{0%{transform:scale(.2)}60%{transform:scale(1.35)}100%{transform:scale(1)}}@keyframes kfertig{0%,70%{opacity:1;max-height:120px}100%{opacity:.35;max-height:120px;filter:grayscale(.6)}}';
  document.head.appendChild(st); }
function kflCss() { if (kflOn) return; kflOn = 1; const st = document.createElement('style'); st.id = 'k31karte'; st.textContent =
  '#toasts .kfl{pointer-events:none;display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:0 8px;width:100%;max-width:400px;box-sizing:border-box;padding:5px 8px 5px 5px;background:linear-gradient(#fff6dc,#f1dcab);border:3px solid #7a4a1c;border-radius:10px;box-shadow:0 0 0 1px #3b2414,inset 0 2px 0 #fffbea,0 3px 0 rgba(45,22,6,.45);color:#3b2414;transition:opacity .4s,transform .4s;animation:kflIn .35s ease-out}' +
  '#toasts .kfl.out{opacity:0;transform:translateY(-8px)}@keyframes kflIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:none}}' +
  '#toasts .kfl.ghost{background:linear-gradient(#eef3f4,#cfdde0);border-color:#4a6670}' +
  '.kfl-p{width:44px;height:44px;border:2px solid #7a4a1c;border-radius:6px;background:#e9d2a0;overflow:hidden;align-self:start}.kfl-p canvas{width:40px;height:40px;image-rendering:pixelated;display:block;margin:0}' +
  '.kfl-t{min-width:0;line-height:1.15}.kfl-w{font-size:14px;color:#7a4a10;font-weight:400}.kfl-n{display:inline-block;margin-left:6px;min-width:16px;padding:0 4px;border-radius:8px;background:#b0306a;color:#fff;font-size:12px;line-height:16px;text-align:center;vertical-align:1px}' +
  '.kfl-k{margin:1px 0 0;font-size:15px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.kfl-g{display:block;margin-top:1px;line-height:1.35;font-size:13px;color:#7a5a2c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.kfl-p,.kfl-m{pointer-events:auto;cursor:pointer}.kfl-m{font-style:normal;font-size:12px;color:#fff8e6;background:#6a4a24;border:2px solid #3a2410;border-radius:3px;padding:2px 6px;align-self:center}' +
  '@media (max-height:520px){#toasts .kfl{padding:3px 8px 3px 4px}.kfl-p{width:34px;height:34px}.kfl-p canvas{width:30px;height:30px}.kfl-w{font-size:13px}.kfl-k{font-size:14px;-webkit-line-clamp:1}.kfl-g{font-size:12px}}' +   /* 31-KARTE: quer ist #toasts nur 78 px hoch – Karte kompakt, nichts abgeschnitten */
  'body.dlg-open #toasts .kfl,body.ksheet #toasts .kfl,body:has(#sfb-panel) #toasts .kfl{display:none}' +
  '.kd-dots{position:absolute;left:10px;bottom:7px;display:flex;gap:4px;pointer-events:none}.kd-dots[hidden]{display:none}.kd-dots i{width:7px;height:7px;border-radius:50%;border:1.5px solid #8a6a34;box-sizing:border-box}.kd-dots i.on{background:#8a6a34}' +
  '#sheet.ktbs .body.ktb{overflow:auto;min-height:0;flex:1 1 auto;-webkit-overflow-scrolling:touch}.ktb-so{background:#fff3d0;border:2px solid #c9a46a;border-radius:6px;padding:4px 8px;margin:0 0 6px}.ktb-so small{color:#7a5a2c}.ktb-so p{margin:2px 0 0;font-size:14px;line-height:1.3}' +
  '.ktb h3{margin:8px 0 3px;font-size:16px;color:#7a4a10}.ktb-l{list-style:none;margin:0;padding:0}.ktb-l li{border-bottom:1px solid #d8bc86}' +
  '.ktb-e{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:0 6px;align-items:baseline;width:100%;padding:6px 2px;font-size:15px;color:#3b2414}.ktb-e small{color:#8a6a34;font-size:13px;white-space:nowrap}' +
  '.ktb-dot{width:8px;height:8px;border-radius:50%;align-self:center}.ktb-l li.neu .ktb-dot{background:#b0306a}.ktb-l li.auf .ktb-e span{color:#7a4a10}' +
  '.ktb-full{padding:0 4px 8px 20px;font-size:14px;line-height:1.3}.ktb-full p{margin:3px 0}.ktb-full b{font-weight:400;color:#7a4a10}' +
  '#sheet h2 .ktb-go{float:right;margin:0 40px 0 6px;min-height:0;padding:3px 9px;font-size:15px;line-height:1.1}.ktb-n{display:inline-block;margin-left:5px;min-width:16px;padding:0 4px;border-radius:8px;background:#b0306a;color:#fff;font-size:12px;line-height:16px;font-weight:400;text-align:center}';
  document.head.appendChild(st); }
function ktopSet() { let y = 0; for (const id of ['top', 'goal', 'khud']) { const n = $(id); if (!n || n.hidden) continue; const r = n.getBoundingClientRect(); if (r.height && r.top < innerHeight * 0.4) y = Math.max(y, r.bottom); } document.documentElement.style.setProperty('--ktop', Math.round(y + 6) + 'px'); }   // 31-KARTE: auch für die Rosie-Karte
function naInit() { if (naOn) return; naOn = 1; setInterval(naTick, 500); }
// ---------- 28-WERHIER: „Wer ist hier?“ in der Gebäude-Karte + Zurück-Stapel Gebäude → Akte → Akte ----------
const whL = (de, en) => (window.LANG === 'en' ? en : de);
const WH_IC = {   // 12×12, gezeichnet (keine Emojis)
  c: ['............', '............', '.xxx........', 'x...x.......', 'x...xxxxxxx.', 'x...x...x.x.', '.xxx....x.x.', '............'],
  s: ['....xxxx....', '...x....x...', '..xxxxxxxx..', 'xxxxxxxxxxxx', '..xxxxxxxx..', '..xx.xx.xx..', '..xx.xx.xx..', '..xxxxxxxx..', '...xxxxxx...'],
  k: ['...x..x.....', '....x..x....', '............', '.xxxxxxxx...', '.xxxxxxxxxx.', '.xxxxxxxx..x', '.xxxxxxxxxx.', '..xxxxxx....', 'xxxxxxxxxx..'],
  w: ['.....xx.....', '....xxxx....', '...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.', '..xxxxxxxx..', '..x.xxxx.x..', '..xxx..xxx..', '..xxx..xxx..'],
};
const WH_COL = { c: ['#b8783e', '#6a4018'], s: ['#4f7fd9', '#24407a'], k: ['#5a9a52', '#2c5a28'], w: ['#c9573a', '#6e2414'] }, whImgC = {};
function whImg(g) { if (whImgC[g]) return whImgC[g]; const c = document.createElement('canvas'); c.width = 12; c.height = 12; const x = c.getContext('2d'), m = WH_IC[g], oy = Math.floor((12 - m.length) / 2);
  m.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] === 'x') { x.fillStyle = WH_COL[g][1]; x.fillRect(i + 1 > 11 ? i : i + 1, y + oy + 1 > 11 ? y + oy : y + oy + 1, 1, 1); } });
  m.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] === 'x') { x.fillStyle = WH_COL[g][0]; x.fillRect(i, y + oy, 1, 1); } }); return (whImgC[g] = c.toDataURL()); }
let whCss = 0; function whStyle() { if (whCss) return; whCss = 1; const st = document.createElement('style'); st.textContent =
  '.wh{margin-top:6px}.wh-h{display:flex;align-items:center;gap:6px;margin:8px 0 4px;font-weight:bold}.wh-h img{width:24px;height:24px;image-rendering:pixelated}.wh-h.warn{color:var(--red,#c0392b)}'
  + '.wh-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:5px}.wh-l.sc{max-height:138px;overflow-y:auto;padding-right:2px}'
  + '.wh-l button,.wh-l span.wh-v{min-height:40px;padding:2px 8px 2px 10px;font-size:16px;text-align:left;border-left:5px solid #888;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink,#2a1a0c);display:flex;align-items:center;gap:5px;min-width:0}'
  + '.wh-l button>i{overflow:hidden;text-overflow:ellipsis;font-style:normal}'
  + '#sheet .wh-c .wh-l button{border-left-color:#b8783e!important;background:linear-gradient(#ffe489,#f6c843)!important}#sheet .wh-s .wh-l button{border-left-color:#4f7fd9!important;background:#e4ecf7!important}#sheet .wh-k .wh-l button{border-left-color:#5a9a52!important;background:#e6f0d4!important}#sheet .wh-w .wh-l button{border-left-color:#c9573a!important;background:#f7e0d2!important}#sheet .wh-k .wh-l button.wh-more{background:#f4f8ec!important}'
  + '.wh-l button.frei{opacity:.7}.wh-dot{width:8px;height:8px;border-radius:50%;background:#3a9a3a;flex:none;box-shadow:0 0 0 1px #1c4a1c}'
  + '.wh-l span.wh-v{border:2px dashed #b09070;border-left:5px dashed #b09070;background:transparent;color:#8a6a4a;border-radius:6px}.wh-l button.wh-more{border-left-color:#5a9a52;background:#f4f8ec;justify-content:center}'
  + '#whnav{display:flex;gap:6px;margin:0 0 6px}#whnav button{min-height:36px;max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
  document.head.appendChild(st); }
const whOpen = {};
function werHier(b, d, I) {
  whStyle(); if (d.lease && I.betrieb === 'leer') return ''; const G = GG(), per = id => safe(() => SIM.personById(id), null);
  const btn = (p, cls, inner) => '<button class="ghost' + (cls ? ' ' + cls : '') + '" data-p="' + p.id + '" title="' + esc(p.name) + '">' + (inner || '') + '<i>' + esc(p.name) + '</i></button>';
  const grp = (g, title, items, warn) => '<div class="wh-g wh-' + g + '"><div class="wh-h' + (warn ? ' warn' : '') + '"><img src="' + whImg(g) + '" alt="">' + esc(title) + '</div><div class="wh-l">' + items + '</div></div>';
  let h = ''; const farm = !!d.farm, res = I.units ? [] : (I.residents || []), resIds = new Set(res.map(p => p.id));
  const chef = farm ? null : I.chef, staff = (I.staff || []).filter(p => !(chef && p.id === chef.id) && !(farm && resIds.has(p.id)));
  if (farm && res.length) h += grp('c', whL('Hof-Familie', 'Farm family') + ' (' + res.length + ')', res.map(p => btn(p)).join(''));
  if (chef) h += grp('c', chef.r === 'inhaber' ? whL('Inhaber', 'Owner') : whL('Pächter', 'Tenant'), btn(chef));
  if (d.jobs && I.betrieb !== 'leer') { const n = (I.staff || []).length, m = I.jobs || d.jobs, warn = n < m && !I.closed;
    const items = staff.map(p => btn(p, p.da ? '' : 'frei', p.da ? '<span class="wh-dot" title="' + esc(whL('im Dienst', 'on duty')) + '"></span>' : '')).join('') + (warn ? '<span class="wh-v">' + esc(whL('Stelle frei', 'Vacancy')) + '</span>' : '');
    if (items) h += grp('s', (farm ? whL('Helfer', 'Farmhands') : b.firma ? whL('Belegschaft', 'Workforce') : whL('Personal', 'Staff')) + ' ' + n + '/' + m, items, warn); }
  if (!farm && res.length) { const L = res.map(p => per(p.id)).filter(Boolean), fam = L.length > 1 && L.every(p => p.last === L[0].last);
    h += grp('w', fam ? t('s_fam', { n: L[0].last }) + ' (' + L.length + ')' : whL('Bewohner', 'Residents') + ' (' + res.length + ')', res.map(p => btn(p)).join('')); }
  const dr = I.drinnen || [], shop = d.jobs && !d.cap && !(b.firma && !d.rooms) && !farm;
  if (d.jobs && !I.open && !I.closed && !d.cap && !farm && !dr.length) h += '<p class="sm mut">' + esc(whL('Geschlossen – niemand da.', 'Closed – nobody here.')) + '</p>';
  else if (dr.length && !(b.firma && !d.rooms)) { const word = d.rooms ? whL('Gäste', 'Guests') : d.cap ? whL('Besuch', 'Visitors') : shop ? whL('Kunden', 'Customers') : whL('Besucher', 'Visitors'), op = !!whOpen[b.id], vis = op ? dr : dr.slice(0, 6);
    h += '<div class="wh-g wh-k"><div class="wh-h"><img src="' + whImg('k') + '" alt="">' + esc(word) + ' (' + dr.length + ')</div><div class="wh-l' + (op && dr.length > 6 ? ' sc' : '') + '">' + vis.map(p => btn(p)).join('') + (dr.length > 6 && !op ? '<button class="ghost wh-more" data-whm="1">' + esc(whL('+' + (dr.length - 6) + ' weitere', '+' + (dr.length - 6) + ' more')) + '</button>' : '') + '</div></div>'; }
  else if (shop && I.open) h += '<p class="sm mut">' + esc(d.rooms ? whL('Gerade sind keine Gäste da.', 'No guests right now.') : whL('Gerade ist kein Kunde da.', 'No customers right now.')) + '</p>';
  return h ? '<div class="wh"><h3>' + esc(whL('Wer ist hier?', 'Who’s here?')) + '</h3>' + h + '</div>' : '';
}
let whStk = [], whCur = 0;   // Zurück-Stapel: [{ k: 'b'|'p', id, to, sc }] – höchstens 4
function whGo(from, to) { whStk.push(Object.assign(from, { to })); if (whStk.length > 4) whStk.shift(); window.ui.file({ id: to }); }
function whBack() { while (whStk.length) { const e = whStk.pop(); if (e.k === 'b') { const b = (GG().S.b || []).find(q => q.id === e.id); if (!b) continue; window.ui.binfo(b); const bd = $('sheet') && $('sheet').querySelector('.body'); if (bd) bd.scrollTop = e.sc || 0; return true; }
    if (!safe(() => SIM.personById(e.id), null)) continue; window.ui.file({ id: e.id }); return true; } window.ui.close(); return false; }
function whNav(id) { whCur = id; const top = whStk[whStk.length - 1]; if (!top || top.to !== id) { whStk = []; return; } const s = $('sheet'), bd = s && s.querySelector('.body'); if (!bd) return;
  let nm = ''; if (top.k === 'b') { const b = (GG().S.b || []).find(q => q.id === top.id); nm = b ? safe(() => SIM.bn(b), b.t) : ''; } else { const p = safe(() => SIM.personById(top.id), null); nm = p ? p.first : ''; }
  const n = document.createElement('div'); n.id = 'whnav'; n.innerHTML = '<button type="button" class="ghost">‹ ' + esc(String(nm).length > 22 ? String(nm).slice(0, 21) + '…' : nm) + '</button>'; s.insertBefore(n, bd); const t0 = performance.now();
  n.firstChild.onclick = ev => { if (ev.isTrusted && performance.now() - t0 < 350) return; safe(() => window.SND && SND.play('klick')); whBack(); }; }
addEventListener('keydown', e => { if (e.key !== 'Escape' || !window.ui || window.ui.open !== 'file' || $('kdlg')) return; const top = whStk[whStk.length - 1]; if (!top || top.to !== whCur) return; if (e.target && e.target.matches && e.target.matches('input,textarea')) return; e.preventDefault(); e.stopImmediatePropagation(); whBack(); }, true);
window.ui = {
  muted: false,
  update() {
    const G = GG(), S = G.S; if (!S) return;
    const sT = (e, v) => { if (e && e.textContent !== String(v)) e.textContent = v; }, sH = (e, h) => { if (e && e._h31 !== h) { e._h31 = h; e.innerHTML = h; } }, sV = (e, v) => { if (e && e.hidden !== !!v) e.hidden = !!v; };   // 31-PERF: nur schreiben, was sich geändert hat (jedes Schreiben = Stil/Layout neu, 4×/s)
    try {
      sT($('gold'), fmt(S.gold));
      const cal = safe(() => G.calendar(), null), narrow = VP31.w < 560;   // 31-PERF
      if ($('fame')) sT($('fame'), safe(() => G.ansehen, Math.floor(S.fame || 0)));
      if ($('day')) sT($('day'), cal ? (narrow ? (cal.narrow || cal.dom + '. ' + String(cal.monthName).slice(0, 3)) + ' ' + cal.clock : cal.short + ' · ' + cal.clock) : T('day') + ' ' + S.day);
      for (const b of document.querySelectorAll('#speed button')) b.classList.toggle('on', G.paused ? b.dataset.s === '0' : (+b.dataset.s === S.speed));
      const pop = safe(() => G.pop, null), herz = safe(() => G.herz, null);
      sH($('kpop'), pop === null ? '' : ico('pop') + fmt(pop)); sV($('kpop'), pop === null);
      sH($('kherz'), herz === null ? '' : ico('heart') + '<span class="hb"><i style="width:' + herz + '%"></i></span>' + herz + ' %'); sV($('kherz'), herz === null);
      const sn = safe(() => G.stageName, ''); sT($('kstage'), sn || ''); sV($('kstage'), !sn || narrow);   // 31-PERF
      { const pc = $('kpost'), un = safe(() => (window.STORY && STORY.tutorial) ? 0 : G.post.unread, 0) || 0; if (pc) { pc.hidden = false; if (pc.dataset.n !== String(un)) { pc.dataset.n = String(un); pc.classList.toggle('k0', !un); pc.innerHTML = '<svg viewBox="0 0 18 13"><rect x="1" y="1" width="16" height="11" fill="#fff3d6" stroke="#6b4a1c" stroke-width="1.5"/><path d="M1 1l8 6 8-6" fill="none" stroke="#6b4a1c" stroke-width="1.5"/></svg><b class="kqn">' + un + '</b>'; } } }   /* 32-FIRMA: Brief immer sichtbar, bei 0 gedämpft */
      const qn = safe(() => G.queue.length, 0) || 0; $('kq').hidden = false; { const kq = $('kq'), nb = kq.querySelector('b.kqn'); if (!nb) { kq.innerHTML = ico('bag') + '<b class="kqn"></b>'; } const nn = kq.querySelector('b.kqn'); if (nn.textContent !== String(qn)) { nn.textContent = String(qn); kq.classList.toggle('k0', !qn); } }   /* 32-FIRMA: Tasche immer sichtbar, bei 0 gedämpft */
      { const fb = $('kfirma'), H = safe(() => window.FIRMEN && FIRMEN.hud ? FIRMEN.hud() : null, null); if (fb) { fb.hidden = !H; if (H) { const sg = H.src.length + '|' + H.src.slice(-24) + '|' + H.lock + '|' + H.n + '|' + H.neu; if (fb.dataset.sg !== sg) { fb.dataset.sg = sg; fb.innerHTML = '<img src="' + H.src + '" alt=""><b class="kqn">' + (H.lock ? '' : H.n) + '</b>'; fb.classList.toggle('klock', !!H.lock); fb.classList.toggle('k0', !H.n || !!H.lock); fb.classList.toggle('kneu', !!H.neu); fb.title = H.t; fb.setAttribute('aria-label', H.lock ? (LANG === 'en' ? 'Companies – locked' : 'Firmen – gesperrt') : (LANG === 'en' ? 'Companies' : 'Firmen')); } } } }   /* 32-FIRMA: Firmenschild, gesperrt bis eine Firma möglich ist */   // 28-TAP: Knoten behalten (Neubau je Takt hat Klicks verschluckt)
      const q = safe(() => window.STORY && STORY.current, null), go = $('goal');
      if (go) { if (q) { sV(go, false); if (q.z) { sH(go, esc(q.title) + QZAHL(q)); } else { go._h31 = null; sT(go, q.title + (q.max > 1 ? ' ' + q.cur + '/' + q.max : '')); } } else if (window.STORY && STORY.side) { go._h31 = null; sV(go, false); sT(go, STORY.side.title + ' – ' + STORY.side.short); } else if (window.BRETT && BRETT.on && BRETT.list.length) { const v = BRETT.list[0]; go._h31 = null; sV(go, false); sT(go, v.title + (v.max > 1 ? ' ' + v.cur + '/' + v.max : '')); } else if (window.STORY && !(G.S.flags && G.S.flags.free)) { go._h31 = null; sV(go, false); sT(go, T('allGoals')); } else sV(go, true); }   // 31-PERF: sT/sV
      drawPins();
      { const bk = $('kdlgbk'); if (bk && !$('kdlg')) bk.remove(); }
      { const dl = $('kdlg'); if (dl && window.STORY && !STORY.showing) { dl._orph = (dl._orph || 0) + 1; if (dl._orph >= 2) { console.warn('verwaister Dialog entfernt: ' + String(dl.textContent || '').slice(0, 70)); dl._kill ? dl._kill() : dl.remove(); const b2 = $('kdlgbk'); b2 && b2.remove(); } } }   // Sicherheitsnetz: ein Dialog ohne Besitzer darf das Spiel nie blockieren   // Sicherheitsnetz: nie eine unsichtbare Sperre ohne Dialog
      { const fid = safe(() => G.following, 0), fb = $('kfol'); if (fb) { if (fid && !sheetKind) { const fp = safe(() => G.person(fid), null); if (fp) { const pnd = pins.includes(fid), sg = fid + LANG + (pnd ? 'p' : ''); if (fb.dataset.sg !== sg) { fb.dataset.sg = sg; fb.innerHTML = ico('eye') + ' ' + esc(T('k_folBar')) + ' <b>' + esc(fp.name) + '</b> <span class="kfol-pin' + (pnd ? ' on' : '') + '" data-pin="1">' + ico('pin') + ' ' + esc(T(pnd ? 'k_unpin' : 'k_pin')) + '</span> ✕'; }   /* 31-FOLPIN */ fb.hidden = false; } else fb.hidden = true; } else fb.hidden = true; } }
      ui.lage && ui.lage();
      { const wy = $('kwhy'); if (wy) { const k = G.ghost && !$('place').hidden ? safe(() => G.ghostWhy(), '') : ''; const gw = !k && G.ghost && !$('place').hidden ? safe(() => G.ghostWish(), []) : []; wy.classList.toggle('good', !k && gw.length && gw.some(x => x.ok)); wy.classList.toggle('hint', !k && gw.length && !gw.some(x => x.ok)); if (k) { wy.textContent = tt(k) || T('cantPlace'); wy.hidden = false; } else if (gw.length) { const okN = gw.filter(x => x.ok); wy.textContent = okN.length ? t('s_gw_ok', { n: okN.map(x => x.name).join(', ') }) : t('s_gw_far', { n: gw[0].name, d: gw[0].dist - gw[0].r }); wy.hidden = false; } else wy.hidden = true; } }
      if (sheetKind === 'build') ui.buildRefresh();
      if (mode === 'paint') { if (!curTool || ('tool' in G && G.tool !== curTool && G.tool !== undefined)) { mode = null; $('tbar').hidden = true; } else $('tbtxt').classList.toggle('poor', S.gold < (G.BDEF[curTool].cost || 0)); }
      if (G.ghost && !$('place').hidden) { $('okb').disabled = !G.canGhost() || S.gold < (safe(() => SIM.relocating, 0) ? SIM.moveCost() : (G.BDEF[G.ghost.t].cost || 0) - safe(() => window.BAUANTRAG ? BAUANTRAG.anteil(G.ghost.t) : 0, 0) + (ui.wegW && ui.wegW.plan ? ui.wegW.plan.cost : 0))   /* BAUANTRAG */ || safe(() => { const mb = SIM.movingB; return !!mb && mb.x === G.ghost.x && mb.y === G.ghost.y && SIM.rotOf(mb) === SIM.rot; /* DREH */ }, false); }
    } catch (e) { /* Logik noch nicht fertig geladen */ }
  },
  toast(s, minor, raw) {
    if (!raw && window.NEWS && NEWS.toast && NEWS.toast(s, minor)) return;   // NEWS: Meldungs-Bündelung (neuigkeiten.js): Antworten auf eigene Handlungen sofort, sonst höchstens 1 Karte je 8 s, Unwichtiges nur in den Stapel
    const k = naKey(s); if (naZu()) return naHold(s, minor, k);   // NA26: nie über einem offenen Fenster – warten, bis es zu ist
    const el = document.createElement('div'); el.className = 'toast' + (minor ? ' minor' : ''); el.textContent = s; if (k) el.dataset.k = k;
    const box = $('toasts'); if (k === 's_dawn') for (const o of box.querySelectorAll('[data-k="s_dawn"]')) o.remove();   // NA26: Tages-Meldung nie gestapelt – nur die neueste
    { const fl = box.querySelector('.kfl'); if (fl) fl.after(el); else box.prepend(el); const ts = box.querySelectorAll('.toast'); for (let k = 2; k < ts.length; k++) ts[k].remove(); }   // 31-KARTE: Rosie-Karte bleibt oben, nur Meldungen zählen
    ktopSet();   // Meldungen unter Ziel-Zettel und Post-Symbol, nie darüber
    setTimeout(() => el.classList.add('out'), minor ? 2600 : 3600); setTimeout(() => el.remove(), minor ? 3200 : 4200);
  },
  banner(s, col) { const b = $('banner'); b.textContent = s; b.style.color = col || '#ffefc2'; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); },
  close() { if (akMine() && !akRaum) {   /* 32-FIX */ if (safe(() => GG().person(akPin), null)) return; akPin = 0; }   /* 31-WUNSCH2: angeheftete Akte schließt nur über ✕ oder Leertaste */
    safe(() => ui.tempoZurueck && ui.tempoZurueck('karte'));   // TEMPO1
    whStk = [];   // 28-WERHIER: X schließt ganz und leert den Stapel
    safe(() => GG().hold(false)); clearInterval(sheetT); document.body.classList.remove('ksheet'); $('sheet').hidden = true; $('sheet').className = ''; document.body.classList.remove('kakpin'); sheetKind = null; sheetObj = null; safe(() => GG().unselect && GG().unselect());
    if (akPin) { clearTimeout(akT); akT = setTimeout(() => { if (!akPin || sheetKind || akAnders()) return; /* 32-FIX */ if (safe(() => GG().person(akPin), null)) ui.file(akPin); else akPin = 0; }, 80); } },   /* 31-WUNSCH2: angeheftete Akte kommt nach anderen Fenstern zurück */
  // Spielername ändern (auch für alte Spielstände): Name + Anrede, gespeichert im Spielstand und für neue Spiele
  nameCard() { const G = GG(), P = G.S.player || {}; let an = P.anrede || 'hallo';
    sheet('pname', '<h2>' + esc(t('s_pn_title')) + '</h2><div class="body kpname"><p class="mut">' + esc(t('s_pn_hint')) + '</p><input id="kpnin" maxlength="16" autocomplete="off" placeholder="' + esc(t('s_pn_ph')) + '" value="' + esc(P.name || '') + '"><div class="row kpnan">' + ['lieber', 'liebe', 'hallo'].map(k => '<button data-an="' + k + '" class="' + (k === an ? 'pri' : 'ghost') + '">' + esc(t('s_pn_' + k)) + '</button>').join('') + '</div><div class="row"><button id="kpnok" class="pri">' + esc(t('s_pn_ok')) + '</button></div></div>', null, 'kfit');
    for (const b of document.querySelectorAll('.kpnan button')) b.onclick = () => { an = b.dataset.an; for (const x of document.querySelectorAll('.kpnan button')) x.className = x === b ? 'pri' : 'ghost'; };
    const ok = () => { const n = $('kpnin').value.trim().slice(0, 16); if (!n) { $('kpnin').focus(); return; } G.S.player = { name: n, anrede: an }; try { localStorage.setItem('fogwick_player', JSON.stringify(G.S.player)); } catch (e) { } safe(() => G.save()); ui.close(); ui.toast(t('s_pn_saved')); };
    $('kpnok').onclick = ok; $('kpnin').onkeydown = e => { if (e.key === 'Enter') ok(); }; },
  _lupe: () => akLupe(),
  _akFixRaum: () => { if (!akMine()) return false; if (akWide()) safe(() => akSeiteAuf()); akRaum = 1; try { ui.close(); } finally { akRaum = 0; } return true; },   /* 32-FIX: Suche & Co. – angeheftete Akte wird zur Karte (finder.js) */   /* 32-PORTRAIT: für firmen.js */
  _bm: { pinWish: t0 => bmPinWish(t0), wishers: t0 => bmWishers(t0), /* 31-WUNSCH2 */ lockOf: d => lockOf(d), lockWhy: d => lockWhy(d), thumb: id => thumb(id), bName: id => bName(id), bDesc: id => bDesc(id), pickTool: id => pickTool(id), cats: () => cats(), catName: id => catName(id), isRoad: id => isRoad(id), fmt: n => fmt(n), get lastCat() { return lastCat; }, set lastCat(v) { lastCat = v; } },   // für js/baumenu.js
  get open() { return sheetKind; }, get akPin() { return akPin; } /* 53 */, _sheet: (k, h, o, c) => sheet(k, h, o, c),

  // ---------- Questfenster wie in Dungeon Village: Porträt, Name, Schreibmaschinen-Text, antippen = weiter ----------
  dialog(d) {
    d = d || {}; kflCss(); const old = $('kdlg'); if (old) { old._kill && old._kill(); }
    const lines = (Array.isArray(d.lines) ? d.lines : [d.text || d.lines || '']).map(x => String(x == null ? '' : x)), el = document.createElement('div'), hasCh = !!(d.choices && d.choices.length);
    if (d._skipEnd && d.kurz && !hasCh) lines[lines.length - 1] = String(d.kurz);   // 31-KARTE: übersprungen → Kurz-Satz statt letzter Blase (Antworten behalten die Frage)
    const seqMehr = () => !!(d.seqRest && d.seqRest());
    el.id = 'kdlg'; el.className = (d.letter ? 'letter ' : '') + (d.ghost ? 'ghost' : ''); el.setAttribute('role', 'dialog'); el.dataset.dialogOpen = '1';
    const tag = d.questDone ? '<span class="kd-tag done">' + esc(T('k_questDone')) + ' ' + esc(d.questDone.title || '') + '</span>' : d.quest ? '<span class="kd-tag">' + esc(T('k_quest')) + ': ' + esc(d.quest.title || '') + '</span>' : d.letter ? '<span class="kd-tag mail">' + esc(T('k_letter')) + '</span>' : '';
    el.innerHTML = '<div class="kd-l"><div class="kd-port"></div><div class="kd-name"></div></div><div class="kd-paper">' + (lines.length > 1 || seqMehr() ? '<button class="kd-skip" type="button">' + esc(LANG === 'en' ? 'Skip »' : 'Überspringen »') + '</button>' : '') + (tag ? tag + '<br>' : '') + '<div class="kd-tx"></div><div class="kd-goal" hidden></div><div class="kd-dots" aria-hidden="true"></div><div class="kd-next" hidden><span></span><i></i></div></div><div class="kd-ch"></div>';
    const pf = el.querySelector('.kd-port'); const pw = portWho(d); const sbc = d.spurBild && window.SPURBILD && SPURBILD.copy(d.spurBild, 'kpc'); pf.appendChild(sbc || portrait(pw.look, d.mood, d.ghost, pw.person));   // SPURBILD: Orts-Bild statt Platzhalter   // PORTRAET const bb = d.mood && bubbleImg(d.mood); if (bb) pf.appendChild(bb);
    const nm = el.querySelector('.kd-name'); nm.textContent = d.who || ''; nm.hidden = !d.who; if (d.spurBild && /\S{12,}/.test(d.who || '')) nm.style.fontSize = 'calc(13px * var(--fzg, 1))';   // SPURBILD: lange Ortsnamen passen ins Schild
    document.body.appendChild(el); document.body.classList.add('dlg-open');
    const skB = el.querySelector('.kd-skip');
    // 32-PORTRAIT: Porträt/Namensschild eines echten Bewohners antippen → seine Akte; der Dialog ruht unsichtbar (gleiche Zeile, Antworten bleiben) und kommt zurück, sobald die Akte zu ist
    { const aid = !d.ghost && !d.spurBild && pw.pid && safe(() => GG().person(pw.pid), null) ? pw.pid : 0;
      if (aid) { el.classList.add('kd-akt'); const lu = akLupe(); if (lu && d.who) { const im = document.createElement('img'); im.className = 'kd-lupe'; im.alt = ''; im.src = lu; nm.appendChild(im); }
        const kl = el.querySelector('.kd-l'); kl.setAttribute('role', 'button'); kl.tabIndex = 0; kl.title = LANG === 'en' ? 'Open file' : 'Akte öffnen';
        const zur = () => { if (dead || !weg) return; clearInterval(wegT); { const zn = $('kdzur'); zn && zn.remove(); } if (sheetKind === 'file') ui.close(); /* 32-FIX: angeheftete bleibt (close prüft akMine) */ weg = false; el.style.display = ''; const b0 = $('kdlgbk'); if (b0) b0.style.display = ''; document.body.classList.add('dlg-open'); };
        const navZ = () => { const s0 = $('sheet'); if (!s0 || sheetKind !== 'file' || $('kdzur')) return; const bd = s0.querySelector('.body'); if (!bd) return; const wn = $('whnav'); const n0 = document.createElement('div'); n0.id = 'kdzur'; n0.className = 'kdzur'; n0.innerHTML = '<button type="button" class="ghost">‹ ' + esc(LANG === 'en' ? (d.letter ? 'Back to the letter' : 'Back to the talk') : (d.letter ? 'Zurück zum Brief' : 'Zurück zum Gespräch')) + '</button>'; if (wn) wn.after(n0); else s0.insertBefore(n0, bd); const t0 = performance.now(); n0.firstChild.onclick = ev => { ev.stopPropagation(); if (ev.isTrusted && performance.now() - t0 < 350) return; safe(() => window.SND && SND.play('klick')); zur(); }; };
        const geh = ev => { ev.stopPropagation(); ev.preventDefault(); if (dead || weg) return; safe(() => window.SND && SND.play('klick')); const pin0 = akPin; weg = true; el.style.display = 'none'; const b0 = $('kdlgbk'); if (b0) b0.style.display = 'none';
          ui.file({ id: aid }); navZ();
          wegT = setInterval(() => { if (dead) return clearInterval(wegT); const k = ui.open; if (k === 'file') { navZ(); if (!(akPin === aid && pin0 !== aid)) return; }   /* 32-FIX */ else if (k) return; zur(); }, 150); };   // zu (oder frisch angeheftet) → Dialog zurück; andere Fenster aus der Akte (Firma …) abwarten
        kl.onclick = geh; kl.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') geh(ev); }; } }
    const tx = el.querySelector('.kd-tx'), ch = el.querySelector('.kd-ch'), nx = el.querySelector('.kd-next'), goal = el.querySelector('.kd-goal');
    let i = 0, n = 0, full = false, tm = 0, dead = false, chT = 0, sperre = 0, weg = false, wegT = 0; const dotsEl = el.querySelector('.kd-dots');   // 31-KARTE · 32-PORTRAIT: weg = Dialog ruht, solange die Akte offen ist
    let bk = $('kdlgbk'); if (!bk) { bk = document.createElement('div'); bk.id = 'kdlgbk'; document.body.appendChild(bk); for (const evn of ['pointerdown', 'pointerup', 'click', 'touchstart']) bk.addEventListener(evn, e => { e.preventDefault(); e.stopPropagation(); }, { passive: false }); }
    const kill = () => { if (dead) return; dead = true; clearInterval(tm); clearInterval(wegT); { const zn = $('kdzur'); zn && zn.remove(); } /* 32-PORTRAIT */ el.remove(); if (!$('kdlg')) { document.body.classList.remove('dlg-open'); const b2 = $('kdlgbk'); b2 && b2.remove(); } };
    el._kill = kill;
    const finish = c => { kill(); try { if (c && (c.fn || c.run || c.onPick)) (c.fn || c.onPick || c.run)(); else if (d.onClose) d.onClose(); else if (d.done) d.done(); } catch (e) { console.error(e); } };
    const done = () => {
      clearInterval(tm); full = true; tx.textContent = lines[i];
      if (i < lines.length - 1) { nx.hidden = false; nx.firstChild.textContent = T('k_next'); return; }
      if (d.quest && d.quest.goal) { goal.hidden = false; goal.textContent = '» ' + d.quest.goal; }
      if (d.questDone && d.questDone.gold) { goal.hidden = false; goal.textContent = T('k_reward', { g: fmt(d.questDone.gold) }); }
      let cs = d.choices && d.choices.length ? d.choices : null;
      if (cs && d.menu === 'rathaus' && ui.ausbauRH && !cs.some(c => c.id === 'ausbau')) { cs = cs.slice(); cs.splice(Math.min(2, cs.length), 0, { id: 'ausbau', label: T('s_rh_ausbau'), run: () => { try { d.onClose && d.onClose(); } catch (e) { /* egal */ } ui.ausbauRH(); } }); }   // STUFEN: Rathaus & Haltestelle ausbauen   // 28-HAENGER: Rathaus-Dialog sauber beenden – sonst bleibt er unsichtbar „offen“ (Zeit steht, Tipps stauen sich bis zur 20-s-Notbremse)
      if (!cs) { nx.hidden = false; nx.firstChild.textContent = T(lines.length > 1 || d.quest ? 'k_ok' : 'k_close'); return; }
      nx.hidden = true; ch.innerHTML = '';
      cs.forEach((c, k) => { const b = document.createElement('button'); b.textContent = c.label || c.text || ''; b.dataset.id = c.id || ''; if (k === 0 && cs.length > 1) b.className = 'pri'; if (c.bild) { const im = document.createElement('img'); im.alt = ''; im.src = c.bild; b.prepend(im); b.className = 'bild'; ch.classList.add('k34b'); } /* 34-KRAFT: Bild auf dem Antwort-Knopf */ b.onclick = e => { e.stopPropagation(); if (performance.now() - chT < 400) return; finish(c); }; ch.appendChild(b); }); chT = performance.now();
    };
    const showLine = () => {
      n = 0; full = false; ch.innerHTML = ''; nx.hidden = true; goal.hidden = true; clearInterval(tm); tx.textContent = ''; if (skB) skB.hidden = i >= lines.length - 1 && !seqMehr();   // 31-SKIP · 31-KARTE: auch beim letzten Satz, wenn noch Fenster der Folge warten
      { const D = d.dots || {}, tot = (D.vor || 0) + lines.length + (D.rest || 0), at = (D.vor || 0) + i; dotsEl.hidden = tot < 2; if (tot >= 2) { let h = ''; for (let k = 0; k < Math.min(tot, 12); k++) h += '<i class="' + (k <= at ? 'on' : '') + '"></i>'; dotsEl.innerHTML = h; } }   // 31-KARTE: Punkte „● ● ○“ für noch kommende Blasen
      let t0 = performance.now(), hold = 0, lastTick = 0; const cps = d.fast ? 160 : 110;   /* 31-ROSIE: schneller tippen (vorher 60) */ tm = setInterval(() => { const s = lines[i], now = performance.now(); if (now < hold || weg) { t0 += now - (lastTick || now); lastTick = now; return; } lastTick = now; const want = Math.min(s.length, Math.max(n + 1, Math.floor((now - t0) / 1000 * cps))); let stop = want; for (let k = n; k < want; k++) if ('.!?…'.includes(s[k]) && k < s.length - 1) { stop = k + 1; hold = now + 110; t0 = now - stop / cps * 1000; break; } n = stop; tx.textContent = s.slice(0, n); const c = s[n - 1]; if (c && c !== ' ') tick(); if (n >= s.length) done(); }, 16);
    };
    if (skB) skB.onclick = ev => { ev.stopPropagation(); if (dead) return; if (seqMehr() && d.onSkipAll && d.onSkipAll()) { kill(); return; } ui._skipT = d.seq == null ? performance.now() : 0; if (d.kurz && !hasCh) lines[lines.length - 1] = String(d.kurz); i = lines.length - 1; showLine(); done(); };   // 31-SKIP: gleich zum letzten Satz + Antworten · 31-KARTE: über die echte Folge (onSkipAll in story.js)
    el.onclick = ev => { if (dead || !(ev.target.closest && ev.target.closest('.kd-paper'))) return; if (performance.now() < sperre) return; if (!full) { sperre = performance.now() + 250; return done(); }   /* 31-KARTE: Tipp beim Schreiben = Text fertig + 250 ms Sperre gegen Doppel-Tipp */ if (i < lines.length - 1) { i++; showLine(); return; } if (!(d.choices && d.choices.length)) finish(null); };
    showLine();
    if (d._skipEnd || (d.seq == null && performance.now() - (ui._skipT || -1e9) < 2500)) { if (d.seq == null) ui._skipT = performance.now(); i = lines.length - 1; showLine(); done(); }   // 31-KARTE: Folge übersprungen → gleich ans Ende · 31-ROSIE (nur noch ohne Folgen-ID): Überspringen gilt für die ganze Folge (nächstes Fenster gleich beim letzten Satz)
    return { close: kill, el };
  },

  // ---------- 31-KARTE: Stufe B „Rosie-Karte“ – klein, im Platz der Meldungen, sperrt nichts (Zeit läuft) ----------
  fluester(d) {
    d = d || {}; kflCss(); const box = $('toasts'); if (!box) return; const F = ui._fl || (ui._fl = { last: -1e9, pend: null, t: 0 }), now = performance.now();
    const merge = (a, b) => Object.assign({}, b, { items: (a.items || []).concat(b.items || []), keys: (a.keys || []).concat(b.keys || []), goal: b.goal || '', n: (a.n || 1) + (b.n || 1), t0: a.t0 || now });   // Ziel nur von der neuesten (sonst stünde ein altes Ziel da)
    let el = box.querySelector('.kfl');
    if (el && el._d && !el.classList.contains('out')) { d = merge(el._d, d); }   // mehrere werden gesammelt: die neueste oben, alle beim Antippen
    else if (!d._now && now - F.last < 20000) { F.pend = F.pend ? merge(F.pend, d) : d; clearTimeout(F.t); F.t = setTimeout(() => { const p = F.pend; F.pend = null; if (p) ui.fluester(Object.assign(p, { _now: 1 })); }, 20000 - (now - F.last)); return; }   // höchstens eine Karte alle 20 s
    else { if (el) el.remove(); el = document.createElement('div'); el.className = 'kfl'; el.setAttribute('role', 'button'); el.tabIndex = 0; box.prepend(el); F.last = now; }
    if (!d.t0) d.t0 = now; el._d = d; el.classList.toggle('ghost', !!d.ghost);
    el.innerHTML = '<div class="kfl-p"></div><div class="kfl-t"><b class="kfl-w"></b>' + ((d.n || 1) > 1 ? '<span class="kfl-n">' + (d.n | 0) + '</span>' : '') + '<p class="kfl-k"></p>' + (d.goal ? '<small class="kfl-g"></small>' : '') + '</div><i class="kfl-m">' + esc(T('k_flMehr')) + '</i>';
    const pw = portWho(d), sb = d.spurBild && window.SPURBILD && safe(() => SPURBILD.copy(d.spurBild, 'kpc'), null); el.querySelector('.kfl-p').appendChild(sb || portrait(pw.look, d.mood, d.ghost, pw.person));
    el.querySelector('.kfl-w').textContent = d.who || ''; el.querySelector('.kfl-k').textContent = d.kurz || ''; if (d.goal) el.querySelector('.kfl-g').textContent = '» ' + d.goal;
    ktopSet(); let life = 6000 + 60 * (String(d.kurz || '').length + String(d.goal || '').length); clearInterval(el._t);
    el._t = setInterval(() => { if (!el.isConnected) return clearInterval(el._t); const g0 = GG(), bau = !!(g0 && (g0.ghost || g0.tool)) || !!ui.open, zu = bau || box.style.visibility === 'hidden' || document.body.classList.contains('dlg-open') || document.body.classList.contains('ksheet'); el.style.display = bau ? 'none' : ''; if (!zu) life -= 250; if (life > 0 && performance.now() - d.t0 < 60000) return; clearInterval(el._t); el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 250);   // Lesezeit zählt nur, solange sie zu sehen ist
    el.onclick = ev => { if (!(ev.target.closest && ev.target.closest('.kfl-p,.kfl-m'))) return; ev.stopPropagation(); if (el.classList.contains('out')) return;   /* nur Bild und „lesen“ fangen Tipps – der Rest lässt sie zur Karte durch */ clearInterval(el._t); el.remove(); safe(() => window.SND && SND.play('klick')); safe(() => d.open && d.open(d.items, d.keys)); };   // Tipp → voller Text als Szene (tap: 1)
  },
  // ---------- 31-KARTE: Stufe C „Tagebuch“ – alles zum Nachlesen, neueste oben, nach Kapitel ----------
  tagebuch() {
    kflCss(); const L = safe(() => STORY.tagebuch ? STORY.tagebuch() : [], []) || [], kz = x => { x = String(x || ''); if (x.length <= 90) return x; const c = x.slice(0, 89), k = c.lastIndexOf(' '); return (k > 50 ? c.slice(0, k) : c) + ' …'; }, so = L.filter(e => !/^FS/.test(e.k)) /* 70-FEIER: nur Geschichte */.slice(0, 3).reverse().map(e => kz(e.kurz)).filter(Boolean);   // „Was bisher geschah“: die letzten 3 Kurz-Sätze, je höchstens 90 Zeichen
    let h = '<h2>' + esc(T('k_tb')) + '</h2><div class="body ktb">';
    if (!L.length) h += '<p class="mut">' + esc(T('k_tbLeer')) + '</p>';
    else { h += '<div class="ktb-so"><small>' + esc(T('k_tbSo')) + '</small><p>' + esc(so.join(' ')) + '</p></div>'; let kap = null;
      for (const e of L) { if (e.kap !== kap) { if (kap !== null) h += '</ul>'; kap = e.kap; h += '<h3>' + esc(T('k_tbKap', { n: kap })) + '</h3><ul class="ktb-l">'; }
        h += '<li class="' + (e.neu ? 'neu' : '') + '"><button class="ktb-e" data-tb="' + e.i + '" type="button"><i class="ktb-dot"></i><span>' + esc(e.kurz) + '</span><small>' + esc(e.day < 0 ? T('k_tbFrueher') : T('k_tbTag', { n: e.day + 1 })) + '</small></button><div class="ktb-full" hidden>' + e.blocks.map(b => '<p>' + (b.who ? '<b>' + esc(b.who) + ':</b> ' : '') + b.lines.map(esc).join(' ') + '</p>').join('') + '</div></li>'; }
      h += '</ul>'; }
    sheet('tagebuch', h + '</div>', null, 'ktbs');
    for (const b of document.querySelectorAll('#sheet [data-tb]')) b.onclick = () => { const li = b.parentNode, f = li.querySelector('.ktb-full'); f.hidden = !f.hidden; li.classList.toggle('auf', !f.hidden); if (li.classList.contains('neu')) { li.classList.remove('neu'); safe(() => STORY.tbRead(+b.dataset.tb)); } safe(() => window.SND && SND.play('klick')); };
  },

  // ---------- Akte ----------
  file(d0) {
    const G = GG(), id = d0 && (d0.id !== undefined ? d0.id : d0); let sig = '', ftab = (d0 && typeof d0.ftab === 'string') ? d0.ftab : '', memPg = 0; const SIDE = !!(d0 && d0._side); let AKH = null; const AKQ = k => AKH ? AKH.querySelector('#' + k) : null; /* 32-FIX: SIDE = angeheftete Akte als Seitenleiste neben anderen Fenstern */ if (!SIDE) akNow = { id, get ftab() { return ftab; } }; /* 32-NAH2 */ const openT = performance.now();   // der Tap, der die Akte öffnet, darf keine Kachel auslösen
    /* 32-FIX: andere Person angetippt → eigene Akte; die angeheftete bleibt als Karte sichtbar (früher: angeheftete wechselte) */
    const s = SIDE ? akSeiteHost(id) : sheet('file', '<div class="body" id="kfb"></div>', d0, 'kbig'); AKH = s; if (SIDE) s._ftab = () => ftab; else akBtn(); akCss();   /* 32-FIX */
    if (!SIDE) safe(() => whNav(id));   // 28-WERHIER: „‹ Wirtshaus“ / „‹ Joyce“
    let akScM = null, akScFt = null;   /* 32-SCROLL */
    let draw = () => {   // TEMPO1: let (wird unten für den Tempo-Check umhüllt)
      const box = AKQ('kfb'); if (!box || (SIDE ? !AKH.isConnected : sheetKind !== 'file')) return SIDE ? clearInterval(AKH._t) : clearInterval(sheetT);   /* 32-FIX */
      const d = safe(() => G.person(id), null) || (d0 && d0.name ? d0 : null); if (!d) return SIDE ? akSeiteWeg() : ui.close();
      pinSync(); const LWA = window.LW ? safe(() => LW.akte(d.id), null) : null, lvK = d.lvK != null ? d.lvK : (d.hearts || 0), lwT = k => window.LW ? safe(() => LW.tx(k), k) : k, lwLock = s0 => '<p class="lw-lock">' + ico('lock') + ' ' + esc(s0) + '</p>', q1 = s0 => (LANG === 'en' ? '“' + s0 + '”' : '„' + s0 + '“');   // 27B-MENSCHEN
      const pinned = pins.includes(d.id), tr = d.traits || [], known = tr.filter(x => x.known !== false), hidden = tr.length - known.length;
      const mems = d.memories || [], MP = 5, pages = Math.max(1, Math.ceil(mems.length / MP)); if (memPg >= pages) memPg = 0;
      const wishes = (d.wishes && d.wishes.length ? d.wishes : d.wish ? [d.wish] : []), sat = d.satis || [], satAvg = sat.length ? Math.round(sat.reduce((s, x) => s + x.pct, 0) / sat.length) : d.mood;
      const kn = d.known !== false, Q = '<span class="chip q">?</span>', H = d.housing, fam = d.family || [], col = v => v > 60 ? '#6fd08a' : v > 35 ? '#ffd27a' : '#ff6a5a';
      const kv = rows => '<div class="kf-kv">' + rows.filter(r => r && r[1] !== '' && r[1] != null).map(r => '<span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>').join('') + '</div>';
      const TILES = [
        ['char', T('k_tChar'), kn ? known.slice(0, 2).map(x => x.name).join(', ') : '?'],
        ['like', T('k_tLike'), (d.interests || []).slice(0, 2).map(x => x.name).join(', ')],
        ['dis', T('k_tDis'), kn ? (d.dislikes || []).slice(0, 2).map(x => x.name).join(', ') : '?'],
        ['sat', T('k_tSat'), lvK >= 1 ? satAvg + ' %' : '?'],   // 27B-MENSCHEN: ab Bekannter
        ['home', T('k_tHome'), H ? (H.sitText || H.name) : T('k_noHome')],
        ['wish', T('k_tWish'), (wishes.length ? String(wishes.length) : '–') + (LWA && LWA.erreicht.length ? ' · ' + LWA.tile : '')],   // 27B-MENSCHEN: Zähler „erreicht“
        ['work', T('k_tWork'), d.konto !== undefined ? fmt(d.konto) + '\u00a0G' + (d.wealth ? ' · ' + d.wealth : '') : ''],   // 28-GELD: Konto immer sichtbar (Marcel 23.12.: Geld ist Planungs-Info)
        ...(d.fam ? [['fam', T('k_fam'), String(d.fam.n)], ['fr', T('k_friends'), String((d.friends || []).length)]] : [['fr', T('k_tFr'), String((d.friends || []).length + fam.length)]]),   // FAM
        ['mem', T('k_mem'), String(mems.length)],
        ['look', T('k_tLook'), (d.marks || [])[0] ? partName(d.marks[0]) : ''],
      ];
      const hmB = () => { const pp = safe(() => SIM.personById(d.id), null), hb = pp && pp.home && safe(() => SIM.bOf(pp.home), null); return hb && window.HAUS && safe(() => HAUS.can(hb), false) ? hb : null; };   // 28-WOHNEN: Wohnort antippbar → Haus-Ansicht
      const lwSt = () => window.JOBA ? safe(() => JOBA.zeile(d.id), '') /* 32-JOB: dieselbe Liste wie der Knopf */ : window.LW && LW.stelleHtml ? safe(() => LW.stelleHtml(d.id), '') : '';   // 28-STELLE: Stelle vermitteln
      const elSec = k => { const r = d['el' + k]; return r && r.length ? '<h3>' + esc(d.elH[k.toLowerCase()]) + '</h3>' + kv(r) : ''; };   // 30-LEBEN: Akte-Zeilen „Mein Ding“ / „Meine Leute“ / „Was mich freut“ (js/eigenes-leben.js)
      const pane = {
        char:() => '<h3>' + esc(T('k_typ')) + '</h3><div class="chips"><span class="chip mk">' + esc(d.typ || d.archName || '') + '</span>' + (d.group ? '<span class="chip mk">' + esc(d.group) + '</span>' : '') + '</div><h3>' + esc(T('k_traits')) + '</h3><div class="chips">' + known.map(x => '<span class="chip">' + esc(x.name) + '</span>').join('') + (hidden ? Q.repeat(Math.min(4, hidden)) : '') + '</div>' + (hidden ? '<p class="sm mut">' + esc(T('k_unknown')) + '</p>' : ''),
        like: () => (d.favColor ? '<div class="kf-kv"><span>' + esc(T('k_favCol')) + '</span><b>' + (kn ? '<i class="kf-sw" style="background:' + (SWATCH[d.favColor.id] || '#888') + '"></i>' + esc(cap1(d.favColor.name)) + (d.favWorn ? '' : ' <small class="mut">' + esc(T('k_favNot')) + '</small>') : '?') + '</b></div>' : '') + '<div class="chips">' + (d.interests || []).map(x => '<span class="chip int">' + esc(x.name) + '</span>').join('') + '</div>' + (d.lieblingsort ? kv([[T('k_favPlace'), d.lieblingsort]]) : '') + elSec('Ding') + elSec('Freut'),   // 30-LEBEN
        dis: () => '<div class="chips">' + (d.dislikes || []).map((x, n) => kn || n < 1 ? '<span class="chip no">' + esc(x.name) + '</span>' : Q).join('') + '</div>' + (kn ? '' : '<p class="sm mut">' + esc(T('k_unknown')) + '</p>'),
        sat: () => lvK < 1 && LWA ? lwLock(LWA.kennen || '') : '<div class="kf-sat">' + sat.map(x => '<span>' + esc(x.name) + '</span>' + bar(x.pct, col(x.pct)) + '<small>' + esc(x.why) + '</small>').join('') + '</div>' + (d.pressure ? '<p class="warn">' + ico('cloud') + ' ' + esc(d.pressureText) + '</p>' : ''),
        home: () => H ? '<p class="kf-sit s-' + esc(H.sit || 'passt') + '"><b>' + esc(H.sitText || '') + '</b> – ' + esc(H.sitWhy || '') + '</p>' + (hmB() ? '<p class="kf-fl"><button class="ghost" id="kfhaus">' + ico('house') + ' ' + esc(LANG === 'en' ? (H.unit ? 'See flat ' + H.unit : 'See the home') : (H.unit ? 'Wohnung ' + H.unit + ' ansehen' : 'Zuhause ansehen')) + '</button></p>' : '') +   /* 28-WOHNEN */ kv([[T('k_tHome'), H.name + (H.unit ? ' · ' + (tt('s_u_whg') ? t('s_u_whg', { n: H.unit }) : H.unit) : '')], [T('k_rentL'), H.mieteM ? H.mieteM + '\u00a0G / ' + T('k_monthHH') : '–'], [T('k_mates'), H.mit.length ? H.mit.map(x => x.first).join(', ') : T('k_alone')]]) + '<div class="kfx">' + '<span>' + esc(T('k_noise')) + '</span>' + bar(H.fx.laerm / 3 * 100, '#ff9a5a') + '<span>' + esc(T('k_fumes')) + '</span>' + bar(H.fx.abgas / 3 * 100, '#b08a6a') + '<span>' + esc(T('k_charm')) + '</span>' + bar(H.fx.anziehung / 6 * 100, '#6fd08a') + '<span>' + esc(T('k_land')) + '</span>' + bar((H.land || 0) / 160 * 100, '#ffd27a') + '</div>' : '<p class="mut">' + esc(d.queue ? T('k_inQueue') : T('k_noHome')) + '</p>',
        wish: () => '<h3>' + esc(T('k_wNow')) + '</h3>' + (wishes.length ? '<ul class="kf-wl">' + wishes.map(x => '<li>' + ico('quest') + ' ' + esc(x) + '</li>').join('') + '</ul>' : '<p class="mut sm">' + esc(T('k_noWish')) + '</p>') +
          (!LWA ? '<h3>' + esc(T('k_goal')) + '</h3><p>' + esc(String(d.zielText || '–').replace(/^(Ziel|Goal): /, '')) + '</p>' + (d.zielProgress !== undefined ? '<div class="kf-bar one">' + bar(d.zielProgress, '#ffd27a') + '<span>' + d.zielProgress + ' %</span></div>' : '') : lwPane() + (window.FOERDER ? safe(() => FOERDER.html(d.id), '') : '') + (window.GED ? safe(() => GED.akteHtml(d.id), '') : '') /* 30-STIMME: Das vergess ich dir nicht */),   // 27B-MENSCHEN: Lebensweg statt Balken · 29-FOERDER: Umschlag + Mut machen
        ask: () => askPane(),   // 27B-MENSCHEN: Auf ein Wort → Fragen
        job: () => window.JOBA ? safe(() => JOBA.html(d.id), '') : '',   /* 32-JOB: Job anbieten */
        work: () => (window.WOHLUI && d.wohl ? WOHLUI.akte(d) : '') + kv([[T('k_work'), d.job],   /* WOHL */ [T('k_shift'), d.schichtText], [T('k_perf'), d.leistung ? d.leistung + ' %' : ''], (window.BILDUNG ? safe(() => BILDUNG.akteRow(d.id), null) : null) /* 29-EDU */, [T('k_account'), d.konto !== undefined ? fmt(d.konto) + '\u00a0G' : ''], [T('k_form'), d.formText]]) + lwSt(),   /* 28-STELLE */   // 27B-MENSCHEN: Arbeit & Geld ab Vertrauter
        fam: () => { const F = d.fam; if (!F) return ''; const r = x => x.l.length ? '<h3>' + esc(x.h) + '</h3><div class="kf-fr kf-fam" data-fr="' + x.k + '"></div>' : '';   // FAM: Generationen alt → jung
          const any = F.rows.concat(F.after).some(x => x.l.length) || F.pa;
          return F.rows.map(r).join('') + '<h3>' + esc(!F.pa ? (window.LANG === 'en' ? 'Self' : 'Selbst') : window.FAM && F.paLine.indexOf(FAM.tx('rel_pa_p')) === 0 ? (window.LANG === 'en' ? 'Partner' : 'Paar') : (window.LANG === 'en' ? 'Married' : 'Ehe')) + '</h3><div class="kf-fr kf-fam" data-fr="ich"></div>'   /* FAM: Überschrift nach Status statt Vorname */ + '' + (F.paLine ? '<p class="kf-fl">' + ico('heart') + ' ' + esc(F.paLine) + '</p>' : '') + (F.gb ? '<p class="kf-fl mut">' + esc(F.gb) + '</p>' : '') + (F.baum ? '<p class="kf-fl"><button class="ghost" id="kfbaum">' + esc(F.baum.txt) + '</button></p>' : '') + F.after.map(r).join('') + (any ? '' : '<p class="mut sm">' + esc(window.FAM ? FAM.tx('leer') : '') + '</p>'); },
        fr: () => (d.known2 ? '<div class="kf-fr" id="kffr"></div>' + (d.known2.be.length ? '<h3>' + esc(d.known2.beH) + '</h3><div class="kf-fr" id="kfbe"></div>' : '') + (d.crush ? '<p class="sm">' + ico('heart') + ' ' + esc(T('k_crush', { n: d.crush })) + '</p>' : '') : (fam.length ? '<h3>' + esc(T('k_fam')) + '</h3><div class="kf-fr" id="kffa"></div>' : '') + '<h3>' + esc(T('k_friends')) + '</h3><div class="kf-fr" id="kffr"></div>' + (d.crush ? '<p class="sm">' + ico('heart') + ' ' + esc(T('k_crush', { n: d.crush })) + '</p>' : '')) + (window.MEIN ? safe(() => MEIN.akteFr(d.id), '') : '') + elSec('Leute'),   // 30-STIMME: Über andere · 30-LEBEN: Meine Leute
        mem: () => (mems.length ? '<ul class="kf-mem">' + mems.slice(memPg * MP, memPg * MP + MP).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' + (pages > 1 ? '<div class="kf-pg"><button class="ghost" data-pg="-1">‹</button><span>' + (memPg + 1) + ' / ' + pages + '</span><button class="ghost" data-pg="1">›</button></div>' : '') : '<p class="mut sm">' + esc(T('k_noMem')) + '</p>'),
        look: () => (d.favColor && kn ? '<div class="kf-kv"><span>' + esc(T('k_favCol')) + '</span><b><i class="kf-sw" style="background:' + (SWATCH[d.favColor.id] || '#888') + '"></i>' + esc(cap1(d.favColor.name)) + '</b></div>' : '') + '<h3>' + esc(T('k_marks')) + '</h3>' + ((d.marks || []).length ? '<div class="chips">' + d.marks.map(x => '<span class="chip mk">' + esc(partName(x)) + '</span>').join('') + '</div>' : '') + '<div class="kf-big"></div>',
      };
      function lwPane() {   // 27B-MENSCHEN: Ziel-Satz + 3 Siegel + Was {Name} so sagt + Erreicht
        let h = '';
        if (!LWA.kind) { h += '<h3>' + esc(lwT('lw_h')) + (LWA.wort ? ' <small class="lw-wort">· ' + esc(LWA.wort) + '</small>' : '') + '</h3>';
          if (LWA.locked) h += lwLock(LWA.kennen); else h += '<p class="lw-satz">' + esc(q1(LWA.satz)) + '</p>' + (d.ziel === 'traum' && d.zielText ? '<p class="sm mut">' + esc(String(d.zielText).replace(/^(Ziel|Goal): /, '')) + '</p>' : '');
          h += '<div class="lw-seals">' + LWA.seals.map(x => '<div class="lw-s ' + x.st + '"><img src="' + x.img + '" alt=""><b>' + esc(x.title) + '</b>' + (x.when ? '<small>' + esc(x.when) + '</small>' : '') + (x.why ? '<small>' + esc(x.why) + '</small>' : '') + (x.weg ? '<small class="lw-weg">' + esc(x.weg) + '</small>' : '') /* 31-BUG */ + '</div>').join('') + '</div>';
          if (!LWA.locked) { if (LWA.zf) h += '<p class="sm mut">' + esc(LWA.zfText) + '</p>'; h += '<h3>' + esc(LWA.sagtH) + '</h3><p class="lw-sagt">' + esc(q1(LWA.sagt.join(' '))) + '</p>'; } }
        h += '<h3>' + esc(lwT('lw_erreicht')) + ' <small class="lw-wort">· ' + esc(LWA.zaehl) + '</small></h3>' + (LWA.erreicht.length ? '<ul class="lw-er">' + LWA.erreicht.map(x => '<li class="' + x.ic + '">' + ico(x.ic === 'z' ? 'star' : 'tick') + '<span>' + esc(x.t) + (x.wann ? ' <small>' + esc(x.wann) + '</small>' : '') + '</span></li>').join('') + '</ul>' : '<p class="mut sm">' + esc(lwT('lw_nichts')) + '</p>');
        return h; }
      const gsGw = window.GESCH ? safe(() => GESCH.gewohnheit(d.id), null) : null;   // GESCH
      function askPane() { const F = LWA && LWA.fragen; if (!F) return '<p class="mut sm">' + esc(T('k_noWish')) + '</p>';
        if (window.FRAGEN) { const fh = safe(() => FRAGEN.html(d.id, F, { gsQ: gsQ(F), stelle: lwSt() }), ''); if (fh) return fh; }   // 30-FRAGEN: Hand + lebende Antworten
        return (window.STIMME ? safe(() => STIMME.kopf(d.id, F), '') : '') /* 30-STIMME: Kopf-Zeile im Ton */ + '<p class="sm mut">' + esc(F.hint) + '</p><div class="lw-q">' + F.q.map(x => '<div class="lw-qi"><button class="' + (x.lock || F.heute ? 'ghost' : 'pri') + '" data-lwq="' + x.id + '"' + (x.lock || F.heute ? ' disabled' : '') + '>' + esc(x.label) + (x.lock ? ' <small>' + ico('lock') + ' ' + esc(x.lockT) + '</small>' : '') + '</button>' + (x.ans ? '<p class="lw-ans">' + esc(q1(x.ans)) + ' <small class="mut">' + esc(x.wann) + '</small></p>' : '') + '</div>').join('') + gsQ(F) + (window.GED ? safe(() => GED.chip(d.id), '') : '') /* 30-STIMME: Weißt du noch? */ + '</div>' + lwSt(); }   /* 28-STELLE */
      function gsQ(F) { const g = window.GESCH ? safe(() => GESCH.frageInfo(d.id), null) : null; if (!g) return ''; const off = F.heute || g.heute;   // GESCH: vierter Frage-Chip „Was machst du hier?“ – nur am Ort im Zeitfenster, teilt sich die 1 Frage am Tag
        return '<div class="lw-qi"><button class="' + (off ? 'ghost' : 'pri') + '" data-gsq="1"' + (off ? ' disabled' : '') + '>' + esc(g.label) + '</button>' + (g.ans ? '<p class="lw-ans">' + esc(q1(g.ans)) + '</p>' : '') + '</div>'; }
      const right = ftab && pane[ftab] ? '<div class="kf-subh"><button class="ghost" id="kfback">‹ ' + esc(T('k_back')) + '</button><b>' + esc((TILES.find(x => x[0] === ftab) || [])[1] || (ftab === 'ask' && LWA && LWA.fragen ? LWA.fragen.h : '') || (ftab === 'job' && window.JOBA ? safe(() => JOBA.titel(d.id), '') : '') /* 32-JOB */) + '</b></div><div class="kf-pane" data-pane="' + ftab + '">' + pane[ftab]() + '</div>'
        : '<div class="kf-tiles">' + TILES.map(x => { const nu = x[0] === 'wish' && window.LW && LW.neuErreicht && safe(() => LW.neuErreicht(d.id), false);   /* 31-BUG: neu Erreichtes – warm-gelb + Stern */
          return '<button class="ghost' + (nu ? ' kf-neu' : '') + '" data-tab="' + x[0] + '"><b>' + esc(x[1]) + '</b><small>' + esc(x[2] || '') + '</small>' + (nu ? '<img class="kf-stern" alt="" src="' + LW.sternImg() + '">' : '') + '</button>'; }).join('') + '</div>';
      const html = '<div class="kf-grid"><div class="kf-l"><div class="kf-hd"><div class="kf-port"></div><div><h2>' + esc(d.name) + '</h2><div class="kf-sub">' + [d.age ? T('k_age', { n: d.age }) : '', d.job].filter(Boolean).map(esc).join(' · ') + '</div>' +
        '<div class="kf-sub"><i class="kf-dot" style="background:' + col(d.mood) + '"></i>' + esc(d.moodText || '') + (d.queue ? ' · ' + esc(T('k_inQueue')) : '') + '</div>' +
        '<div>' + hearts(d.hearts || 0) + ' <span class="sm mut">' + esc(d.heartsName || '') + '</span></div></div></div>' +
        '<p class="kf-now"><b>' + esc(T('k_now')) + '</b> <span>' + esc(d.doing || d.gerade || '…') + '</span></p>' + (gsGw ? '<p class="kf-now kf-gw" style="font-size:calc(' + (innerHeight <= 480 ? 13 : 15) + 'px * var(--fzg, 1));line-height:1.2;margin:0 0 2px"><b>' + esc(gsGw.h) + '</b> <span>' + esc(gsGw.t) + '</span></p>' : '') + '<div class="row" id="kfrow"></div></div>' +   /* GESCH: Gewohnheit (erst nach Antippen am Ort) */
        '<div class="kf-r">' + right + '</div></div>';
      const ns = html + (d.actions || []).map(x => x.label).join('|') + pinned + (d.friends || []).map(f => f.id).join() + (d.fam ? d.fam.n + ':' + d.fam.rows.concat(d.fam.after).map(r => r.l.map(x => x.id + x.st + x.age).join()).join('/') : '') + (d.known2 ? d.known2.be.map(f => f.id).join() : '') + d.moodKey + d.following + memPg + ftab; if (ns === sig) return; sig = ns;
      akScM = scrMerk(box.closest('#sheet,#aksheet') || box); if (akScM && akScFt !== ftab) akScM.l = akScM.l.filter(x => x[0] === null || x[0] === '#kfb'); akScFt = ftab; box.innerHTML = html;   /* 32-SCROLL: Scroll erst setzen, wenn alles (Bilder, Freunde) drin ist */
      box.querySelector('.kf-port').appendChild(portrait(d.look, d.moodKey, 0, d));
      box.querySelectorAll('[data-tab]').forEach(b => b.onclick = ev => { if (ev && ev.isTrusted && performance.now() - openT < 450) return; ftab = b.dataset.tab; memPg = 0; if (ftab === 'wish' && window.LW && LW.gesehen) safe(() => LW.gesehen(d.id)); /* 31-BUG */ draw(); }); if (AKQ('kfback')) AKQ('kfback').onclick = () => { ftab = ''; draw(); };
      const fa = AKQ('kffa'); if (fa) for (const f of fam) { const b = document.createElement('button'); b.className = 'ghost'; b.appendChild(portrait(f.look, 'froh')); const sp = document.createElement('span'); sp.textContent = f.first + ' (' + f.age + ')'; b.appendChild(sp); b.onclick = () => whGo({ k: 'p', id: d.id }, f.id) /* 28-WERHIER */; fa.appendChild(b); }
      if (d.fam) {   // FAM: Chips – lebend mit Bild und antippbar, sonst still (Stein / Koffer / Rahmen)
        const chip = (box2, f, self) => { if (f.tap || self) { const b = document.createElement('button'); b.className = 'ghost' + (self ? ' self' : ''); b.appendChild(portrait(f.look, 'froh', 0, { age: f.age, sex: f.s })); const sp = document.createElement('span'); sp.textContent = f.first + (f.age != null ? ' (' + f.age + ')' : ''); b.appendChild(sp); if (!self) b.onclick = () => whGo({ k: 'p', id: d.id }, f.id) /* 28-WERHIER */; else b.disabled = true; box2.appendChild(b); return; }
          const el = document.createElement('span'); el.className = 'kf-fx ' + (f.st === 'fort' ? 'st' : f.st === 'seit' ? 'se' : 'we'); el.appendChild(famIco(f.st)); const sp = document.createElement('span'); sp.innerHTML = esc(f.first) + '<small>' + esc(f.lab || '') + '</small>'; el.appendChild(sp); box2.appendChild(el); };
        box.querySelectorAll('[data-fr]').forEach(el => { const k = el.dataset.fr; if (k === 'ich') { chip(el, { first: d.first, age: d.age, look: d.look, s: d.sex }, true); if (d.fam.pa) chip(el, d.fam.pa); return; } const r = d.fam.rows.concat(d.fam.after).find(x => x.k === k); if (r) for (const f of r.l) chip(el, f); });
        const bb = AKQ('kfbaum'); if (bb && d.fam.baum) bb.onclick = () => { ui.close(); try { window.STADTLEBEN && STADTLEBEN.jump ? STADTLEBEN.jump(d.fam.baum.x, d.fam.baum.y) : window.G && G.cine && G.cine.go && G.cine.go(d.fam.baum.x, d.fam.baum.y); } catch (e) { /* egal */ } };
      }
      box.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { memPg = (memPg + +b.dataset.pg + pages) % pages; draw(); });
      if (window.FRAGEN) safe(() => FRAGEN.bind(box, d.id, () => { sig = ''; draw(); }));   // 30-FRAGEN
      if (window.JOBA) safe(() => JOBA.bind(box, d.id, v => { if (v != null) { ftab = v; memPg = 0; } sig = ''; draw(); }));   /* 32-JOB */
      box.querySelectorAll('[data-lwq]').forEach(b => b.onclick = () => { if (b.disabled) return; safe(() => LW.fragen(d.id, b.dataset.lwq)); window.SND && safe(() => SND.play('klick')); sig = ''; draw(); });   // 27B-MENSCHEN
      box.querySelectorAll('[data-gsq]').forEach(b => b.onclick = () => { if (b.disabled) return; safe(() => GESCH.fragen(d.id)); window.SND && safe(() => SND.play('klick')); sig = ''; draw(); });   // GESCH
      if (AKQ('kfhaus')) AKQ('kfhaus').onclick = () => { const hb = hmB(); if (!hb) return; const pp = safe(() => SIM.personById(d.id), null), U = safe(() => SIM.DB(hb).units, 0) || 0, per = U <= 4 ? 6 : 9, pg = U && pp ? Math.floor((pp.unit || 0) / per) : 0;   // 28-WOHNEN
        ui.close(); const rein = () => {
        if (safe(() => HAUS.open(hb, { page: pg, back: () => { try { ui.file({ id: d.id }); } catch (e) { /* egal */ } } })   /* 28-ZURUECK */, false) && HAUS.state && pp) { HAUS.state.sel = pp.id; HAUS.state.lkey = ''; HAUS.state.sig = ''; } };
        if (window.FINDER && FINDER.hier) return setTimeout(() => FINDER.hier(hb, ((o) => window.LANG === 'en' ? o.en : o.de)({ de: d.first + ' wohnt hier', en: d.first + ' lives here' }), ((o) => window.LANG === 'en' ? o.en : o.de)({ de: 'Wohnung ansehen', en: 'Look inside' }), rein), 60);   /* 49: erst zeigen, WO das Haus steht */
        rein(); };
      box.querySelectorAll('[data-lwst]').forEach(b => b.onclick = () => { safe(() => LW.stelle(d.id, b.dataset.lwst)); window.SND && safe(() => SND.play('klick')); sig = ''; draw(); });   // 28-STELLE
      box.querySelectorAll('[data-foe]').forEach(b => b.onclick = () => { if (b.disabled) return; safe(() => FOERDER.act(d.id, b.dataset.foe)); window.SND && safe(() => SND.play('klick')); sig = ''; draw(); });   // 29-FOERDER
      const bigL = box.querySelector('.kf-big'); if (bigL) bigL.appendChild(portrait(d.look, d.moodKey, 0, d));
      const fr = AKQ('kffr'), mkF = (f, foe) => { const b = document.createElement('button'); b.className = foe === true ? 'foe ghost' : 'ghost'; b.appendChild(portrait(f.look, foe === true ? 'wuetend' : 'froh')); const sp = document.createElement('span'); sp.innerHTML = esc(f.first || f.name) + (f.crush ? ' ' + ico('heart') : '') + (f.band ? '<small>' + esc(f.band) + '</small>' : ''); b.appendChild(sp); b.onclick = () => whGo({ k: 'p', id: d.id }, f.id) /* 28-WERHIER */; (foe === 2 ? AKQ('kfbe') : fr).appendChild(b); };
      if (fr) { (d.friends || []).forEach(f => mkF(f)); if ((d.foes || []).length) { const h = document.createElement('h3'); h.textContent = T('k_foes'); h.style.flexBasis = '100%'; fr.appendChild(h); } (d.foes || []).forEach(f => mkF(f, true)); if (d.known2 && AKQ('kfbe')) d.known2.be.forEach(f => mkF(f, 2)); }   /* FAM: Bekannte */ if (fr && !fr.children.length) fr.innerHTML = '<span class="mut sm">' + esc(T('k_noFriends')) + '</span>';
      const row = AKQ('kfrow');
      for (const a of d.actions || []) { const b = document.createElement('button'); b.innerHTML = (a.id === 'follow' ? ico('eye') + ' ' : '') + esc(a.id === 'follow' ? T(d.following ? 'k_unfollow' : 'k_follow') : a.label); b.className = a.id === 'follow' ? 'pri' : 'ghost'; b.dataset.a = a.id; b.onclick = () => { safe(() => a.fn()); if (a.id === 'follow' && safe(() => G.following, 0)) ui.close(); else { sig = ''; draw(); } }; row.appendChild(b); }
      if (!d.queue && window.JOBA) safe(() => JOBA.knopf(row, d.id, ftab, v => { ftab = v; sig = ''; draw(); }));   /* 32-JOB: fester Knopf neben Folgen */
      if (!d.queue && LWA && !LWA.kind && LWA.fragen) { const b = document.createElement('button'); b.className = 'ghost' + (ftab === 'ask' ? ' on' : ''); b.dataset.a = 'fragen'; b.innerHTML = ico('quest') + ' ' + esc(lwT('lw_fr_btn')); b.onclick = () => { ftab = ftab === 'ask' ? '' : 'ask'; sig = ''; draw(); }; row.appendChild(b); }   // 27B-MENSCHEN: Knopf „Fragen“ neben Folgen/Anheften
      if (!d.queue) { const b = document.createElement('button'); b.className = 'ghost'; b.dataset.a = 'pin'; b.innerHTML = ico('pin') + ' ' + esc(T(pinned ? 'k_unpin' : 'k_pin')); b.onclick = () => { if (pinned) pins = pins.filter(x => x !== d.id); else { if (pins.length >= 5) return ui.toast(T('k_pinFull')); pins.push(d.id); } savePins(); pinSig = ''; sig = ''; drawPins(); draw(); }; row.appendChild(b); }
    };
    // TEMPO1: Akte einer Figur, die gerade in einer Stadtleben-Szene steckt → 1×; endet die Szene, zurück zum alten Tempo
    const tAkt = () => !!safe(() => window.STADTLEBEN && STADTLEBEN.aktiv && STADTLEBEN.aktiv(id), false); let tK = !SIDE && tAkt(); if (tK) ui.tempo1('karte');
    const draw0 = draw; draw = () => { draw0(); if (akScM) { const m = akScM; akScM = null; scrSetz(m); }   /* 32-SCROLL */ if (tK && sheetKind === 'file' && !tAkt()) { tK = false; ui.tempoZurueck('karte'); } };   // TEMPO1
    draw(); const drawT = () => { if (scrRuhig()) draw(); };   /* 32-SCROLL: Takt-Neuaufbau wartet, bis nicht mehr gescrollt wird */ if (SIDE) s._t = setInterval(drawT, 700); else sheetT = setInterval(drawT, 700); return s;   /* 32-FIX */
  },
  info(e) { if (e && e.stats) return ui.file(e); },
  akteMerk() { if (sheetKind !== 'file' || !akNow) return null; const sh = $('sheet'), sc = {}; if (sh) for (const q of AKSC) { const e = q === '#sheet' ? sh : sh.querySelector(q); if (e && e.scrollTop) sc[q] = e.scrollTop; } return { id: akNow.id, ftab: akNow.ftab, sc, wh: whStk.slice() }; },   // 32-NAH2: Stand der Akte (Person, Reiter, Scroll, Zurück-Stapel)
  akteZurueck(m) { if (!m || m.id == null || sheetKind) return false; if (!safe(() => GG().person(m.id), null)) return false; whStk = (m.wh || []).slice(); ui.file({ id: m.id, ftab: m.ftab || '' });   // 32-NAH2: Akte genau so wieder öffnen
    const rs = () => { const sh = $('sheet'); if (!sh || sheetKind !== 'file') return; for (const q in m.sc || {}) { const e = q === '#sheet' ? sh : sh.querySelector(q); if (e) e.scrollTop = m.sc[q]; } }; rs(); requestAnimationFrame(rs); setTimeout(rs, 120); return true; },

  // ---------- Steuern + Monatsbilanz ----------
  taxes() { return ui.finance('tax'); }, tax() { return ui.finance('tax'); }, balance() { return ui.finance('bal'); }, money() { return ui.finance('bal'); },
  finance(tab) {
    const G = GG(), S = G.S || {}; tab = tab === 'tax' ? 'tax' : 'bal';
    sheet('fin', '<div class="ktabs"><button data-t="bal" class="' + (tab === 'bal' ? 'on' : '') + '">' + esc(T('k_balance')) + '</button><button data-t="tax" class="' + (tab === 'tax' ? 'on' : '') + '">' + esc(T('k_taxes')) + '</button></div><div class="body" id="kfin"></div>', tab, 'kbig');
    for (const b of document.querySelectorAll('#sheet .ktabs button')) b.onclick = () => ui.finance(b.dataset.t);
    const box = $('kfin'), led = o => { o = o || {}; const ks = Object.keys(o).filter(k => Math.round(o[k])).sort((a, b) => o[b] - o[a]); let sum = 0, mx = 1; for (const k of ks) mx = Math.max(mx, Math.abs(o[k])); const r = ks.map(k => { sum += o[k]; return '<div class="lrow"><span>' + esc(T(k)) + '</span><b class="' + (o[k] < 0 ? 'neg' : 'pos') + '">' + (o[k] > 0 ? '+' : '') + fmt(o[k]) + '</b><i class="' + (o[k] < 0 ? 'n' : '') + '" style="width:' + Math.abs(o[k]) / mx * 100 + '%"></i></div>'; }).join(''); return (r || '<p class="mut sm">–</p>') + '<div class="lrow tot"><span>' + esc(T('k_sum')) + '</span><b class="' + (sum < 0 ? 'neg' : 'pos') + '">' + (sum > 0 ? '+' : '') + fmt(sum) + '\u00a0G</b></div>'; };
    if (tab === 'tax') {
      const taxes = safe(() => G.tax, null) || {}, keys = Object.keys(taxes).length ? Object.keys(taxes) : ['grund', 'gewerbe'];
      box.innerHTML = '<p class="sm mut">' + esc(T('k_taxHint')) + '</p>' + keys.map(k => '<div class="ktax"><label for="kt_' + k + '">' + esc(tt('k_tax' + k[0].toUpperCase() + k.slice(1), 's_ui_' + k) || k) + '</label><b id="ktv_' + k + '"></b><input id="kt_' + k + '" type="range" min="0" max="30" step="1"><small id="kth_' + k + '"></small></div>').join('') + (window.WG && WG.stipHtml ? safe(() => WG.stipHtml(), '') : '') /* LW3-2: Stipendien-Regler */ + '<h3>' + esc(T('k_thisMonth')) + '</h3><div id="kled"></div>';
      for (const k of keys) { const i = $('kt_' + k), v = $('ktv_' + k), h = $('kth_' + k), show = x => { v.textContent = x + ' %'; h.textContent = T(x <= 7 ? 'k_taxLow' : x <= 16 ? 'k_taxMid' : x <= 23 ? 'k_taxHigh' : 'k_taxMax'); h.className = x > 23 ? 'warn' : ''; }; i.value = taxes[k] === undefined ? 10 : taxes[k]; show(+i.value); i.oninput = () => { const r = safe(() => G.setTax(k, +i.value), +i.value); show(r === undefined ? +i.value : r); }; }
      if (window.WG && WG.stipBind) safe(() => WG.stipBind());   /* LW3-2 */
    } else {
      box.innerHTML = '<div class="kstat"><span>' + ico('coin') + ' ' + esc(T('k_cash')) + ' <b>' + fmt(S.gold) + '\u00a0G</b></span><span>' + ico('pop') + ' <b>' + fmt(safe(() => G.pop, 0)) + '</b></span><span>' + ico('heart') + ' <b>' + safe(() => G.herz, 0) + ' %</b></span><span>' + ico('star') + ' <b>' + safe(() => G.ansehen, 0) + '</b></span></div>' + (window.LW ? '<p class="sm lw-kasse">' + ico('tick') + ' ' + esc(safe(() => LW.kasse(), '')) + '</p>' : '') + '<h3>' + esc(T('k_today')) + ' · ' + esc(t('s_rate', { v: (safe(() => SIM.dayRate(), 0) >= 0 ? '+' : '−') + Math.abs(safe(() => SIM.dayRate(), 0)) })) + '</h3><div id="kday"></div><h3>' + esc(T('k_thisMonth')) + '</h3><div id="kled"></div><h3>' + esc(T('k_history')) + '</h3><canvas class="kchart" id="kchart" width="300" height="46"></canvas><div id="khist"></div>';
    }
    const fill = () => {
      if (sheetKind !== 'fin' || !$('kled')) return clearInterval(sheetT);
      const lh = led(safe(() => G.ledgerMonth, null) || safe(() => S.ledger.today, {})); if ($('kled')._h !== lh) { $('kled').innerHTML = lh; $('kled')._h = lh; }
      { const dh = led(safe(() => S.ledger.yesterday && Object.keys(S.ledger.yesterday).length ? S.ledger.yesterday : S.ledger.today, {})); if ($('kday') && $('kday')._h !== dh) { $('kday').innerHTML = dh; $('kday')._h = dh; } }
      const cv = $('kchart'); if (!cv) return; const H = (safe(() => G.ledgerHistory, []) || []).slice(-12), g = cv.getContext('2d'), W = cv.width, Hh = cv.height, mid = Math.round(Hh * 0.62);
      g.clearRect(0, 0, W, Hh); g.fillStyle = '#2a1a10'; for (let y = 6; y < Hh; y += 8) g.fillRect(0, y, W, 1); g.fillStyle = '#6b4a1c'; g.fillRect(0, mid, W, 1);
      if (H.length) { const mx = Math.max(50, ...H.map(r => Math.abs(r.sum))), bw = Math.floor((W - 8) / 12), mp = Math.max(1, ...H.map(r => r.pop || 0)); H.forEach((r, i) => { const h = Math.round(Math.abs(r.sum) / mx * (r.sum < 0 ? Hh - mid - 3 : mid - 4)), x = 4 + i * bw; g.fillStyle = r.sum < 0 ? '#ff6a5a' : '#6fd08a'; g.fillRect(x + 2, r.sum < 0 ? mid + 1 : mid - h, bw - 5, Math.max(1, h)); g.fillStyle = r.sum < 0 ? '#a8362c' : '#3e9a5c'; g.fillRect(x + bw - 5, r.sum < 0 ? mid + 1 : mid - h, 2, Math.max(1, h)); });
        g.fillStyle = '#3fe6ff'; H.forEach((r, i) => { const y = Hh - 4 - Math.round((r.pop || 0) / mp * (Hh - 10)); g.fillRect(4 + i * bw + Math.floor(bw / 2) - 1, y, 3, 3); if (i) { const y0 = Hh - 4 - Math.round((H[i - 1].pop || 0) / mp * (Hh - 10)), x0 = 4 + (i - 1) * bw + Math.floor(bw / 2), x1 = 4 + i * bw + Math.floor(bw / 2); for (let x = x0; x <= x1; x += 2) g.fillRect(x, Math.round(y0 + (y - y0) * (x - x0) / (x1 - x0)) + 1, 1, 1); } }); }
      const hh = H.length ? H.slice(-6).reverse().map(r => '<div class="lrow"><span>' + esc(r.name || '') + ' <span class="mut sm">' + ico('pop') + (r.pop || 0) + ' ' + ico('heart') + (r.herz || 0) + ' %</span></span><b class="' + (r.sum < 0 ? 'neg' : 'pos') + '">' + (r.sum > 0 ? '+' : '') + fmt(r.sum) + '\u00a0G</b></div>').join('') : '<p class="mut sm">' + esc(T('k_noHist')) + '</p>'; if ($('khist')._h !== hh) { $('khist').innerHTML = hh; $('khist')._h = hh; }
    };
    fill(); sheetT = setInterval(fill, 900);
  },

  // ---------- Zuzügler-Warteschlange mit Steckbriefen ----------
  queue() {
    const G = GG(); let sig = '';
    sheet('queue', '<h2>' + ico('bag') + ' ' + esc(T('k_queue')) + '</h2><p class="sm mut">' + esc(T('k_queueHint')) + '</p><div class="body" id="kqb"></div>', null, 'kbig');
    const draw = () => {
      const box = $('kqb'); if (!box || sheetKind !== 'queue') return clearInterval(sheetT);
      const Q = safe(() => G.queue, []) || [], day = safe(() => G.S.day, 0);
      const ns = Q.map(q => q.id + ':' + (q.members || []).length + ':' + safe(() => G.freeHomes((q.members || [1]).length).length, 0)).join('|') + day + LANG; if (ns === sig) return; sig = ns;
      if (!Q.length) { box.innerHTML = '<p class="empty">' + esc(T('k_queueEmpty')) + '</p>'; return; }
      box.innerHTML = '';
      for (const q of Q) {
        const ms = q.members || [], a = ms[0] || {}, pd = safe(() => G.person(a), null) || {}, nameOf = m => safe(() => window.PEOPLE.name(m), (m.first || '') + ' ' + (m.last || ''));
        const left = q.wait !== undefined ? Math.max(0, q.wait - (day - (q.since || 0))) : null, sav = Math.round(ms.reduce((s, m) => s + Math.max(0, m.geld || 0), 0));
        const homes = (safe(() => G.freeHomes(ms.length), []) || []).map(b => ({ b, ck: safe(() => G.homeCheck(q.id, b.id), { ok: true }) })).filter(x => x.ck && x.ck.ok).sort((x, y) => (y.ck.wish ? 1 : 0) - (x.ck.wish ? 1 : 0)).slice(0, 3);
        const el = document.createElement('div'); el.className = 'kq'; el.dataset.q = q.id;
        el.innerHTML = '<div class="kf-port"></div><div><h3>' + esc(ms.length > 1 ? T('k_family', { n: a.last || '' }) : nameOf(a)) + '</h3><div class="who">' + ms.map(m => esc(nameOf(m)) + ' (' + (m.age || '?') + ')' + (m.arch ? ', ' + esc(tt('s_arch_' + m.arch) || m.arch) : '')).join('<br>') + '</div>' +
          (pd.wish ? '<div class="wish">' + (/:/.test(pd.wish) ? '' : esc(T('k_wish')) + ': ') + esc(pd.wish) + '</div>' : '') + '<div class="sm">' + esc(T('k_savings')) + ' ' + fmt(sav) + '\u00a0G' + (left !== null ? ' · ' + esc(left <= 1 ? T('k_waits1') : T('k_waits', { n: left })) : '') + '</div></div><div class="row"></div>';
        el.querySelector('.kf-port').appendChild(portrait(pd.look || a.look, 'froh', 0, a));
        const row = el.querySelector('.row');
        if (!homes.length) { const s = document.createElement('span'); s.className = 'sm'; s.textContent = T('k_noHome'); row.appendChild(s); }
        for (const h of homes) { const d = G.BDEF[h.b.t] || {}, b = document.createElement('button'); b.className = 'pri'; b.dataset.home = h.b.id; b.innerHTML = ico('house') + ' ' + esc(T('k_take')) + ': ' + esc(bName(h.b.t)) + ' <small>(' + esc(T('k_free', { n: safe(() => G.freeIn(h.b), '?') })) + (d.miete ? ', ' + esc(T('k_rent', { m: Math.round(d.miete * (h.b.mf || 1)) })) : '') + ')</small>' + (h.ck.wish ? ' ' + ico('heart') : ''); b.title = h.ck.wish ? T('k_fits') : ''; b.onclick = () => { safe(() => G.acceptImmigrant(q.id, h.b.id)); sig = ''; draw(); ui.update(); }; row.appendChild(b); }
        const f = document.createElement('button'); f.textContent = tt('s_ui_file') || 'Akte'; f.onclick = () => ui.file({ id: a.id }); row.appendChild(f);
        const n = document.createElement('button'); n.className = 'no'; n.textContent = T('k_reject'); n.onclick = () => { safe(() => G.rejectImmigrant(q.id)); sig = ''; draw(); ui.update(); }; row.appendChild(n);
        box.appendChild(el);
      }
    };
    draw(); sheetT = setInterval(draw, 1000);
  },

  // ---------- Baumenü mit Kategorien und Unter-Reitern ----------
  build(catId, subId) {
    const G = GG(), CS = cats().filter(c => c.items.length); if (!CS.length) return;
    let cur = catId || lastCat; if (!CS.find(c => c.id === cur)) cur = CS[0].id;
    lastCat = cur; try { localStorage.setItem('nebeltal_cat', cur); } catch (e) { /* egal */ }
    const C = CS.find(c => c.id === cur), subs = C.subs && C.subs.length > 1 ? C.subs : [];
    let sub = subId !== undefined ? subId : lastSub[cur] || ''; if (!subs.find(s => s.id === sub)) sub = ''; lastSub[cur] = sub;
    const items = sub ? subs.find(s => s.id === sub).items : C.items;
    const tabs = CS.map(c => '<button class="tab' + (c.id === cur ? ' on' : '') + '" data-c="' + esc(c.id) + '" role="tab" aria-selected="' + (c.id === cur) + '"><img src="' + (window.SKIN ? SKIN.icon(c.id) : thumb(c.items[0])) + '" alt=""><span class="l">' + esc(catName(c.id)) + '</span></button>').join('');
    const subRow = subs.length ? '<div class="subs" role="tablist"><button class="sub' + (!sub ? ' on' : '') + '" data-s="">' + esc(T('k_all')) + '</button>' + subs.map(s => '<button class="sub' + (s.id === sub ? ' on' : '') + '" data-s="' + esc(s.id) + '">' + esc(subName(s.id)) + '</button>').join('') + '</div>' : '';
    const cards = items.length ? items.map(id => {
      const d = G.BDEF[id], road = isRoad(id), facts = [];
      if (!road && d.w) facts.push(d.w + '×' + d.h); if (d.cap || d.house) facts.push(T('k_homes', { n: d.cap || d.house })); if (d.jobs) facts.push(T('k_jobs', { n: d.jobs })); if (d.gewinn) facts.push(T('k_profit', { n: window.ERTRAG ? ERTRAG.gew(id) /* 71-ERTRAG */ : d.gewinn })); else if (d.miete) facts.push(T('k_rentM', { n: d.miete }));
      return '<button class="card" data-t="' + esc(id) + '"><span class="pic"><img src="' + thumb(id) + '" alt=""></span><b>' + esc(bName(id)) + '</b>' + (window.SKIN ? SKIN.chips(id) : '') + '<span class="facts">' + esc(facts.join(' · ')) + '</span><span class="eff">' + esc(bDesc(id)) + '</span>' +
        '<span class="cost">' + (d.cost ? fmt(d.cost) + '\u00a0G' : T('k_gratis')) + '</span>' + (road && d.cost ? '<span class="per">' + esc(T('k_perTile')) + '</span>' : '') + '<span class="lock"></span></button>';
    }).join('') : '<p class="empty">' + esc(T('k_empty')) + '</p>';
    sheet('build', '<div class="bhead"><div class="tabs" role="tablist">' + tabs + '</div></div><div class="bwrap">' + subRow + '<div class="cards">' + cards + '</div></div>', null, 'build');
    for (const b of document.querySelectorAll('#sheet .tab')) b.onclick = () => ui.build(b.dataset.c);
    for (const b of document.querySelectorAll('#sheet .sub')) b.onclick = () => ui.build(cur, b.dataset.s);
    for (const c of document.querySelectorAll('#sheet .card')) c.onclick = () => pickTool(c.dataset.t);
    const on = document.querySelector('#sheet .tab.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    ui.buildRefresh();
  },
  buildRefresh() {
    const G = GG(), S = G.S; if (!S) return;
    for (const c of document.querySelectorAll('#sheet .card')) { const d = G.BDEF[c.dataset.t]; if (!d) continue; const lk = lockOf(d); c.classList.toggle('locked', !!lk); c.classList.toggle('poor', !lk && S.gold < (d.cost || 0)); c.querySelector('.lock').textContent = lk; }
  },
  placing() {
    const G = GG(); if (!G.ghost) return;
    mode = 'ghost'; curTool = G.ghost.t; $('tbar').hidden = true;
    $('place').hidden = false; const rl = safe(() => SIM.relocating, 0);   // BAU2: Text der Leiste setzt ui.lage (Ergebnis statt „Tippe auf einen freien Platz“)
    if ($('rotb')) { $('rotb').setAttribute('aria-label', tt('k_dreh') || 'Drehen'); $('rotb').title = tt('k_drehTip') || ''; }
    $('placeimg').src = thumb(G.ghost.t); { const mb = SIM.movingB, gb = mb && mb.t === G.ghost.t && (mb.lv || 1) > 1 && safe(() => G.ghostBild(), null); if (gb && gb.c) $('placeimg').src = gb.c.toDataURL(); }   /* 48-FEHLER: Verschieben zeigt die echte Stufe */
    { const mf = safe(() => G.mehrfach, null), nb = $('nob'); $('place').classList.remove('mfend'); if (nb) nb.textContent = mf && mf.n ? T('k_done') : T('cancel'); ui._mfZ && ui._mfZ(); }   // MEHRFACH: nach dem ersten Setzen heißt „Abbrechen“ „Fertig“
    { const gr = safe(() => G.S.gruend, null), sh = (gr && gr.t === G.ghost.t ? gr.share : 0) + safe(() => window.BAUANTRAG ? BAUANTRAG.anteil(G.ghost.t) : 0, 0); /* BAUANTRAG */ $('okb').textContent = (rl === 2 ? t('s_up_yes') : T('place')) + ' (' + fmt(G.BDEF[G.ghost.t].cost - sh) + '\u00a0G)'; } ui.update(); ui.lage && ui.lage(); setTimeout(() => ui.keepGhost && ui.keepGhost(), 0);   // BAU2
  },
  endPlacing() { toolOff(); },
  tool(id) { pickTool(id); },

  // WIRKUNG: Texte der Karten-Legende
  _wkI18n: (() => { try { Object.assign(window.I18N.de, { s_wk_leg: 'Karte: Ring = Reichweite (durchgezogen = Plus, gestrichelt = Minus). Umrandete Häuser spüren es: grün Plus, rot Minus, gestreift beides.', s_wk_legC: 'Karte: Ring = Reichweite (durchgezogen = Plus, gestrichelt = Minus). Umrandete Häuser spüren es: grün Plus, rot Minus, gestreift beides. Punktlinie = Einzugsgebiet.' }); Object.assign(window.I18N.en, { s_wk_leg: 'Map: ring = reach (solid = plus, dashed = minus). Outlined homes feel it: green plus, red minus, striped both.', s_wk_legC: 'Map: ring = reach (solid = plus, dashed = minus). Outlined homes feel it: green plus, red minus, striped both. Dotted line = service area.' }); } catch (e) { /* ohne I18N */ } return 1; })(),
  // ---------- Gebäude-Tafel ----------
  binfo(b, refresh) {
    const G = GG(), S = G.S; if (!S || !S.b || !S.b.includes(b)) return ui.close();
    ui.wkB = b;   // WIRKUNG: render.js zeigt für dieses Gebäude die Wirkungs-Ansicht (auch wenn die Tafel aus einer Liste geöffnet wurde)
    const d = G.BDEF[b.t] || {}, I = safe(() => G.buildingInfo(b), null) || { lines: [], residents: [], staff: [], fx: null };
    const ppl = (title, arr) => arr && arr.length ? '<h3>' + esc(title) + '</h3><div class="plist">' + arr.map(p => '<button class="ghost" data-p="' + p.id + '">' + esc(p.name) + '</button>').join('') + '</div>' : '';
    const fx = I.fx ? '<div class="kfx"><span>' + esc(T('k_noise')) + '</span>' + bar(I.fx.laerm / 3 * 100, '#ff9a5a') + '<span>' + esc(T('k_fumes')) + '</span>' + bar(I.fx.abgas / 3 * 100, '#b08a6a') + '<span>' + esc(T('k_charm')) + '</span>' + bar(I.fx.anziehung / 6 * 100, '#6fd08a') + '<span>' + esc(T('k_land')) + '</span>' + bar((I.landValue || 0) / 160 * 100, '#ffd27a') + '</div>' : '';
    const auH = I.au && window.auImg ? '<h3>' + esc(t('s_bi_aus')) + '</h3><div class="klgl kaul">' + I.au.map(a => '<i class="' + (a[1] > 0 ? 'p' : 'm') + '"><span>' + auImg(a[0]) + ' ' + esc(t('s_ak_' + a[0])) + (a[3] && tt('s_auy_' + a[3]) ? ' <small>(' + esc(t('s_auy_' + a[3])) + ')</small>' : '') + '</span><u>' + (a[1] > 0 ? '+' : '−') + (window.LANG === 'en' ? String(Math.abs(a[1])) : String(Math.abs(a[1])).replace('.', ',')) /* 48-FEHLER */ + ' · ' + esc((a[2] === 1 ? t('s_lt_feld1') : t('s_lt_feld', { n: a[2] }))) + '</u></i>').join('') + '</div>' + (tt('s_wk_leg') ? '<p class="sm mut kwkleg">' + esc(t(d.cover ? 's_wk_legC' : 's_wk_leg')) + '</p>' : '') : '';   // WIRKUNG: Legende zur Karten-Ansicht (Ringe/umrandete Häuser)
    const grH = I.lage && I.lage.grp && I.lage.grp !== 'alle' ? '<p class="sm mut">' + esc(t('s_bi_grp', { g: t('s_g1_' + I.lage.grp) })) + '</p>' : '';
    const lgH = I.lage ? grH + '<h3>' + esc(t('s_lg_line', { l: I.lage.label, v: (I.lage.total > 0 ? '+' : I.lage.total < 0 ? '−' : '±') + Math.abs(I.lage.total) })) + '</h3><div class="klgl">' + (I.lage.items.length ? I.lage.items.slice(0, 5).map(r => '<i class="' + (r.v > 0 ? 'p' : 'm') + '"><span>' + esc((r.n > 1 ? r.n + '× ' : '') + r.name) + '</span><u>' + (r.v > 0 ? '+' : '−') + Math.abs(r.v) + '</u></i>').join('') : '<small>' + esc(t('s_lg_none')) + '</small>') + '</div>' : '';
    const h = '<div class="kbw"><div><div class="who"><img src="' + thumb(b.t) + '" alt=""><div><h2>' + (() => { const n = String(I.name || bName(b.t)), i = I.lvMax ? n.lastIndexOf(' · ') : -1; return i < 0 ? esc(n) : esc(n.slice(0, i)) + ' <small class="kst-lv">' + esc(n.slice(i + 3)) + '</small>'; })() /* STAT: Stufe als eigenes Schildchen, nie getrennt */ + '</h2><p class="sm mut">' + esc(bDesc(b.t)) + '</p></div></div>' + (window.WARN49 ? WARN49.kasten(b) : '') /* 49-FIRMA */ + (ui.statPh ? ui.statPh(b) : '') /* STAT */ + (window.ERTRAG ? ERTRAG.fensterHtml(b) : '') /* 71-ERTRAG */ + (ui.statLines ? ui.statLines(I.lines) : I.lines || []).map(l => '<p>' + esc(l) + '</p>').join('') + (I.rent ? '<div class="krent"><span>' + esc(t('s_rentT')) + '</span>' + I.rent.opts.map(o => '<button class="ghost' + (o.lv === I.rent.lv ? ' on' + (I.rent.unmut >= 0.3 ? ' w' : '') : '') + '" data-rl="' + o.lv + '">' + esc(o.label) + '<small>' + fmt(o.g) + '\u00a0G</small></button>').join('') + '</div><p class="sm mut">' + esc(I.rent.opts[I.rent.lv].hint) + '</p>' : '') + (I.pachtSel ? '<div class="krent"><span>' + esc(t('s_pachtT')) + '</span>' + I.pachtSel.opts.map(o => '<button class="ghost' + (o.lv === I.pachtSel.lv ? ' on' + (I.pachtSel.warn ? ' w' : '') : '') + '" data-pl="' + o.lv + '">' + esc(o.label) + '<small>' + fmt(o.g) + '\u00a0G</small></button>').join('') + '</div><p class="sm mut">' + esc(t('s_pachtM') + ' · ' + I.pachtSel.opts[I.pachtSel.lv].hint) + '</p>' : '') + (I.sort ? '<div class="krent"><span>' + esc(I.sort.label) + '</span>' + I.sort.opts.map(o => '<button class="ghost' + (o.id === I.sort.cur ? ' on' : '') + '" data-so="' + o.id + '">' + esc(o.label) + '</button>').join('') + '</div><p class="sm mut ksoh">' + esc(I.sort.hint) + '</p>' : '') +
      '<div class="row">' + (I.closed && I.reno != null ? '<button id="renb" class="pri"' + (I.reno ? ' data-cost="' + I.reno + '"' : '') + '>' + esc(I.reno ? T('k_restore', { g: fmt(I.reno) }) : (tt('s_btnRenoFree') || T('k_restore', { g: 0 }))) + '</button>' : '') + ((I.actions || []).filter(a => a.id !== 'reno' && !a.sub).map(a => '<button class="' + (a.id === 'stadt' || a.id === 'up' || a.id === 'reloc' || a.id === 'bank' /* BANKKNOPF */ ? 'pri' : 'ghost') + '" data-sa="' + esc(a.id) + '"' + (a.cost ? ' data-cost="' + a.cost + '"' : '') + '>' + esc(a.label) + '</button>').join('')) + (window.HAUS && HAUS.can(b) ? '<button class="ghost" data-haus="' + b.id + '">' + esc(HAUS.label()) + '</button>' : '') /* HAUS: Knopf „Ansehen“ (js/hausansicht.js) */ + (d.fixed ? '' : '<button id="delb" class="ghost">' + esc(T('k_tear')) + '</button>') + '</div>' + ((I.actions || []).some(a => a.sub) ? '<div class="row kft">' + I.actions.filter(a => a.sub).map(a => '<button class="' + (a.id === 'firmaBuy' ? 'pri' : 'ghost') + '" data-sa="' + esc(a.id) + '"' + (a.cost ? ' data-cost="' + a.cost + '"' : '') + '><b>' + esc(a.label) + '</b><small>' + esc(a.sub) + '</small></button>').join('') + '</div>' : '') /* FIRMTEXT: Firmen-Knöpfe mit Erklärzeile, eigene Reihe */ + '</div><div>' + (ui.statPh ? ui.statPh(b, 1) : '') /* STAT */ + (I.units && lgH ? lgH : (lgH || auH || fx)) + (I.units ? '<h3>' + esc(T('k_flats')) + ' · ' + I.units.filter(x => x.people.length).length + '/' + I.units.length + '</h3><div class="kunits">' + (I.units.length > 4 ? I.units.filter(x => x.people.length).slice(0, 6) : I.units).map(x => '<span>' + esc(tt('s_u_whg') ? t('s_u_whg', { n: x.n }) : x.n) + '</span><b class="' + (x.people.length ? '' : 'fr') + '"' + (x.people[0] ? ' data-p="' + x.people[0].id + '"' : '') + '>' + esc(x.label) + '</b>').join('') + '</div>' : '') + werHier(b, d, I) + '</div></div>';   /* 28-WERHIER: statt Bewohner/Personal-Listen */
    let scM = null;   /* 32-SCROLL */
    if (refresh && sheetKind === 'binfo' && $('sheet').querySelector('.body')) { if (h === ui._bh) return; if (ui._bh !== '' && !scrRuhig()) return;   /* 37-KLEIN: _bh leer = Knopf auf der Karte gedrückt → sofort neu (der Tipp selbst zählte sonst als Wischen: 1–2 s alte Stufe) */ scM = scrMerk();   /* 32-SCROLL: nie während Wischen neu bauen */ const whs = $('sheet').querySelector('.wh-l.sc'), whY = whs ? whs.scrollTop : 0; $('sheet').querySelector('.body').innerHTML = h; const whs2 = $('sheet').querySelector('.wh-l.sc'); if (whs2) whs2.scrollTop = whY; }   /* 28-WERHIER: aufgeklappte Liste behält Scroll */ else { ui._bt0 = performance.now(); sheet('binfo', '<div class="body">' + h + '</div>', b); sheetT = setInterval(() => sheetKind === 'binfo' && sheetObj === b ? ui.binfo(b, true) : clearInterval(sheetT), 1200); }
    ui._bh = h; if (ui.statFill) ui.statFill();   // STAT
        { const sh = $('sheet'), bd = sh && sh.querySelector(':scope > .body'), w = bd && bd.querySelector('.kbw .who'); if (w) { let hd = sh.querySelector(':scope > .kbi-hd'); if (!hd) { hd = document.createElement('div'); hd.className = 'kbi-hd'; sh.insertBefore(hd, bd); } hd.replaceChildren(w); } }   /* 32-SCROLL: Kopf (Bild, Name, X) steht fest, nur der Inhalt scrollt darunter – nichts liegt unter dem X */
    if (scM) scrSetz(scM);   /* 32-SCROLL: Scroll-Stand nach dem Neuaufbau zurück */
    if (window.BF49) safe(() => BF49.nach(b, refresh)); if (window.WARN49) WARN49.bind(b, refresh);   // 49-FIRMA: zwei Höhen am Handy · Knopf im Hinweis-Kasten
    const whFrom = () => ({ k: 'b', id: b.id, sc: (($('sheet') || {}).querySelector ? ($('sheet').querySelector('.body') || {}).scrollTop : 0) || 0 });   // 28-WERHIER
    for (const ub of document.querySelectorAll('#sheet .kunits b[data-p]')) ub.onclick = () => whGo(whFrom(), +ub.dataset.p);
    for (const pb of document.querySelectorAll('#sheet .plist button, #sheet .wh-l button[data-p]')) pb.onclick = ev => { if (ev && ev.isTrusted && performance.now() - (ui._bt0 || 0) < 450) return; whGo(whFrom(), +pb.dataset.p); };
    for (const mb of document.querySelectorAll('#sheet [data-whm]')) mb.onclick = () => { whOpen[b.id] = 1; ui._bh = ''; ui.binfo(b, true); };
    for (const ab of document.querySelectorAll('#sheet .row [data-sa]')) ab.onclick = ev => { if (ev && ev.isTrusted && performance.now() - (ui._bt0 || 0) < 450) return; const a = (safe(() => G.buildingInfo(b).actions, []) || []).find(x => x.id === ab.dataset.sa); if (a) safe(() => a.fn()); if (ab.dataset.sa === 'move' || ab.dataset.sa === 'firma' || ab.dataset.sa === 'chefw' /* 53 */) return; if (ab.dataset.sa === 'up') ui._bt0 = performance.now(); /* 37-KLEIN: Doppeltipp baut nicht gleich die nächste Stufe */ ui._bh = ''; ui.binfo(b, true); };
    for (const pb2 of document.querySelectorAll('#sheet .krent [data-pl]')) pb2.onclick = ev => { if (ev && ev.isTrusted && performance.now() - (ui._bt0 || 0) < 450) return; safe(() => G.buildingInfo(b).pachtSel.set(+pb2.dataset.pl)); safe(() => window.SND && SND.play('klick')); ui._bh = ''; ui.binfo(b, true); };   // 31-PACHT
    for (const rb2 of document.querySelectorAll('#sheet .krent [data-rl]')) rb2.onclick = ev => { if (ev && ev.isTrusted && performance.now() - (ui._bt0 || 0) < 450) return; safe(() => G.buildingInfo(b).rent.set(+rb2.dataset.rl)); safe(() => window.SND && SND.play('klick')); ui._bh = ''; ui.binfo(b, true); };
    for (const sb of document.querySelectorAll('#sheet .krent [data-so]')) sb.onclick = ev => { if (ev && ev.isTrusted && performance.now() - (ui._bt0 || 0) < 450) return; safe(() => G.buildingInfo(b).sort.set(sb.dataset.so)); ui._bh = ''; ui.binfo(b, true); };
    const rb = $('renb'); if (rb) { rb.disabled = S.gold < I.reno; rb.onclick = () => { safe(() => G.renovate(b)); ui._bh = ''; /* 37-KLEIN */ ui.binfo(b, true); }; }
    const db = $('delb'); if (db) db.onclick = () => { const ai = safe(() => window.SIM && SIM.abrissInfo && SIM.abrissInfo(b)); if (ai && ai.n) { const t0 = performance.now(); sheet('abriss', '<h2>' + esc(T('k_tear')) + ': ' + esc(safe(() => SIM.bn(b)) || bName(b.t)) + '</h2><div class="body"><p>' + esc(t(ai.n === 1 ? 's_ab_ask1' : 's_ab_ask', { n: ai.n })) + '</p><p class="sm mut">' + esc(t(ai.geht ? 's_ab_hint' : 's_ab_kein')) + '</p><div class="row"><button id="abn" class="ghost">' + esc(t('s_ab_nein')) + '</button><button id="abj" class="pri"' + (ai.geht ? '' : ' disabled') + '>' + esc(t('s_ab_ja')) + '</button></div></div>', b, 'kexp'); $('abn').onclick = () => ui.binfo(b); $('abj').onclick = ev => { if (ev && ev.isTrusted && performance.now() - t0 < 400) return; safe(() => G.demolish(b)); if (!S.b.includes(b)) ui.close(); else ui.binfo(b); }; return; } /* 32-ABRISS: bewohnt → Rückfrage Ja/Nein */ if (db.dataset.sure !== '1') { db.dataset.sure = '1'; db.textContent = tt('s_delAsk') || '?'; db.className = 'pri'; ui._bh = ''; clearInterval(sheetT); setTimeout(() => { if (sheetKind === 'binfo' && sheetObj === b) ui.binfo(b); }, 4000); return; } safe(() => G.demolish(b)); if (!S.b.includes(b)) ui.close(); };
  },
  // ---------- Rathaus-Postfach + Wunschbrett (Reiter, seitenweise, ohne Scrollen) ----------
  post(tab, page) {
    const G = GG(), S = G.S; if (!S) return; tab = tab || 'post'; page = page || 0; const land = innerWidth > innerHeight;
    const tabs = '<div class="kp-tabs"><button data-pt="post" class="' + (tab === 'post' ? 'on' : '') + '">' + esc(t('s_rh_post')) + (G.post.unread ? ' (' + G.post.unread + ')' : '') + '</button><button data-pt="wish" class="' + (tab === 'wish' ? 'on' : '') + '">' + esc(t('s_rh_wunsch')) + '</button></div>';
    let body = '', pages = 1;
    if (tab === 'post') {
      const L = G.post.list, PER = land ? (innerHeight >= 700 ? 6 : 3) /* POSTZURUECK: PC zeigt mehr Briefe je Seite */ : innerHeight < 700 ? 4 : 6; pages = Math.max(1, Math.ceil(L.length / PER)); page = Math.min(page, pages - 1);
      body = L.length ? '<div class="kp-list">' + L.slice(page * PER, page * PER + PER).map(it => (() => { const g = safe(() => G.post.grp(it), 2), e = safe(() => G.post.erl(it), 0) && !it.help; return '<button class="kp-it' + (it.read ? ' rd' : '') + (e ? ' k2-erl' : '') + '" data-po="' + it.id + '"' + (e ? ' data-k2="1"' : '') + '><i class="k-' + esc(it.kind) + '">' + esc(t('s_po_k_' + it.kind)) + '</i><span><b>' + (g === 0 ? '<img class="kp-wi" src="' + postSiegel() + '" alt="">' : '') + (e ? '<i class="k2-hk"></i>' : '') + esc(it.who || '') + '</b>'; })() /* POSTZURUECK: Siegel = wichtig, Haken = erledigt */ + '<small>' + esc(it.title || '') + '</small></span><em>' + esc(safe(() => t('s_po_day', { d: it.day + 1 }), '')) + '</em></button>').join('') + '</div>' : '<p class="mut">' + esc(t('s_po_empty')) + '</p>';
    } else {
      const B = G.wishBoard, PER = land ? 2 : innerHeight < 700 ? 2 : 3; pages = Math.max(1, Math.ceil(B.length / PER)); page = Math.min(page, pages - 1);
      body = B.length ? '<div class="kw-list">' + B.slice(page * PER, page * PER + PER).map(r => '<div class="kw-it" data-wt="' + esc(r.t) + '"><img src="' + thumb(r.t) + '" alt=""><div><b>' + esc(r.name) + '</b> <span class="kw-n">' + esc(r.n === 1 ? t('s_wb_n1') : t('s_wb_n', { n: r.n })) + '</span><span class="kw-f"></span><small>' + esc(r.why) + '</small>' + (r.warn ? '<small class="warn">' + esc(r.warn) + '</small>' : '') + '</div><button class="' + (r.locked || r.poor ? 'ghost' : 'pri') + '" data-wb="' + esc(r.t) + '">' + esc(r.locked ? (r.tier > stageOf() ? t('s_wb_locked', { s: stageNm(r.tier) }) : lockOf(GG().BDEF[r.t])) /* 69-LEITER */ : t('s_wb_build', { g: fmt(r.cost) })) + '</button></div>').join('') + '</div><p class="mut sm kw-hint">' + esc(t('s_wb_hint')) + '</p>' : '<p class="mut">' + esc(t('s_wb_empty')) + '</p>';
    }
    const infN = tab === 'post' ? safe(() => G.post.infosOffen, 0) : 0, infB = infN ? '<button class="ghost kp-inf" data-pinf="1">' + esc(LANG === 'en' ? 'All info read' : 'Alle Infos gelesen') + '</button>' : '';   // POSTZURUECK
    const pg = pages > 1 || infB ? '<div class="kf-pg">' + (pages > 1 ? '<button class="ghost" data-pp="-1">‹</button><span>' + (page + 1) + ' / ' + pages + '</span><button class="ghost" data-pp="1">›</button>' : '') + infB + '</div>' : '';
    const t0 = performance.now(), early = ev => ev && ev.isTrusted && performance.now() - t0 < 400;
    const zuB = window.ENTSCH && tab === 'post' ? '<button class="ghost kp-zu" data-entzu="1" aria-pressed="' + ENTSCH.zu + '">' + esc(ENTSCH.zuKnopf()) + '</button>' : '';   /* ENTSCH: Schalter „Rathaus geschlossen“ */
    const baB = tab === 'post' && window.BAUANTRAG && BAUANTRAG.autoKnopf ? safe(() => BAUANTRAG.autoKnopf(), '') : '';   /* 32-AUTO: Knopf „Anträge“ neben „Rathaus schließen“ */
    sheet('post', '<h2>' + esc(t(tab === 'post' ? 's_po_title' : 's_wb_title')) + '</h2>' + tabs + (baB ? '<div class="kp-zr">' + zuB + baB + '</div>' : zuB) + '<div class="body">' + body + pg + '</div>', null, 'kfit kpost');
    for (const b of document.querySelectorAll('#sheet [data-entzu]')) b.onclick = () => { ENTSCH.zu = !ENTSCH.zu; ui.post('post', 0); };   /* ENTSCH */
    for (const b of document.querySelectorAll('#sheet [data-baauto]')) b.onclick = ev => { if (!early(ev)) safe(() => BAUANTRAG.autoWahl()); };   /* 32-AUTO */
    for (const b of document.querySelectorAll('#sheet [data-pt]')) b.onclick = ev => { if (!early(ev)) ui.post(b.dataset.pt, 0); };
    for (const b of document.querySelectorAll('#sheet [data-pp]')) b.onclick = () => ui.post(tab, (page + +b.dataset.pp + pages) % pages);
    for (const b of document.querySelectorAll('#sheet [data-po]')) b.onclick = ev => { if (early(ev)) return; const id = +b.dataset.po; ui.close(); postZStart(tab, page, id); safe(() => STORY.readPost(id)); ui.update(); };   // POSTZURUECK
    for (const b of document.querySelectorAll('#sheet [data-pinf]')) b.onclick = ev => { if (early(ev)) return; safe(() => G.post.infosRead()); safe(() => G.save && G.save()); ui.post(tab, page); safe(() => ui.update()); };   // POSTZURUECK
    for (const b of document.querySelectorAll('#sheet [data-wb]')) b.onclick = ev => { if (early(ev)) return; const id = b.dataset.wb; ui.close(); setTimeout(() => pickTool(id), 30); };   // Fenster zu, dann direkt platzieren
    if (tab === 'wish') { const B = G.wishBoard; for (const el of document.querySelectorAll('#sheet .kw-it')) { const r = B.find(x => x.t === el.dataset.wt), box = el.querySelector('.kw-f'); if (r && box) for (const f of r.faces) { const c = portrait(f.look, 'froh'); c.title = f.first; c.onclick = () => ui.file({ id: f.id }); box.appendChild(c); } } }
  },
  // ---------- Zuzugs-Politik (Rathaus) ----------
  policy() {
    const G = GG(), z = safe(() => G.policy, null); if (!z) return; const t0 = performance.now(), early = ev => ev && ev.isTrusted && performance.now() - t0 < 400;
    const opt = k => '<button class="kz-o' + (z.mode === k ? ' on' : '') + '" data-zm="' + k + '"><b>' + esc(t('s_zp_' + k)) + '</b><small>' + esc(t('s_zp_' + k + '_d')) + '</small></button>';
    const rules = z.mode === 'regeln' ? '<div class="kz-r"><span>' + esc(t('s_zp_rules')) + '</span>' + ['familie', 'paar', 'single', 'rentner', 'jugend'].map(k => '<button class="' + (z.life[k] ? 'on' : '') + '" data-zl="' + k + '">' + esc(t('s_life_' + k)) + '</button>').join('') + '<button class="warn ' + (z.noRisk ? 'on' : '') + '" data-zr="1">' + esc(t('s_zp_norisk')) + '</button></div>' : '';
    sheet('policy', '<h2>' + esc(t('s_zp_title')) + '</h2><div class="body kzp">' + opt('selbst') + opt('regeln') + opt('offen') + rules + (safe(() => G.policyHint, '') ? '<p class="warn sm kz-h">' + esc(G.policyHint) + '</p>' : '<p class="mut sm">' + esc(t('s_zp_note')) + '</p>') + '</div>', null, 'kfit kpost');
    for (const b of document.querySelectorAll('#sheet [data-zm]')) b.onclick = ev => { if (early(ev)) return; safe(() => G.setPolicy({ mode: b.dataset.zm })); ui.policy(); ui.update(); };
    for (const b of document.querySelectorAll('#sheet [data-zl]')) b.onclick = () => { const o = {}; o[b.dataset.zl] = z.life[b.dataset.zl] ? 0 : 1; safe(() => G.setPolicy({ life: o })); ui.policy(); };
    for (const b of document.querySelectorAll('#sheet [data-zr]')) b.onclick = () => { safe(() => G.setPolicy({ noRisk: !z.noRisk })); ui.policy(); };
  },
  goals() { kflCss(); kkCss(); const KD = safe(() => kkData(), null), KF = !!(KD && KD.frei);   /* 32-KAP */
    const L = safe(() => window.STORY && STORY.list, null), cur = safe(() => STORY.current, null);
    let body = KF ? safe(() => kkFrei(), '') : '<p class="mut">–</p>', sDone = '';   /* 31-WUNSCH2 */
    if (L && !KF) {
      const dn = L.filter(q => q.done).length, ai = L.findIndex(q => q.active), act = L[ai], next = ai >= 0 ? L.slice(ai + 1, ai + (safe(() => STORY.side, null) ? 3 : 4)) : [], hint = safe(() => STORY.hint && STORY.hint(), '');
      body = '<p class="kg-prog"><span class="kbar"><i style="width:' + Math.round(dn / L.length * 100) + '%;background:#6fd08a"></i></span><span>' + esc(T('k_qDone', { n: dn, m: L.length })) + '</span></p>' +
        (act ? '<div class="kg-act"><small>' + esc(T('k_qNow')) + '</small><b>' + ico('quest') + ' ' + esc(act.title) + (cur && cur.z ? QZAHL(cur) /* 35-KAP */ : cur && cur.max > 1 ? ' (' + cur.cur + '/' + cur.max + ')' : '') + '</b><span>' + esc(act.goal || '') + '</span>' + (hint ? '<span class="mut sm">' + esc(hint) + '</span>' : '') + (act.gold ? '<em>+' + fmt(act.gold) + '\u00a0G</em>' : '') + '</div>' : '<p>' + esc(G.S.flags && G.S.flags.free ? t('s_free_hello') : T('allGoals')) + '</p>') +
        (safe(() => STORY.side, null) ? (sd => '<div class="kg-act side"><small>' + esc(T('k_qSide')) + ' ' + sd.step + '/' + sd.max + '</small><b>' + ico('quest') + ' ' + esc(sd.title) + '</b><span>' + esc(sd.goal) + '</span></div>')(STORY.side) : '') +
        (next.length ? '<small class="mut">' + esc(T('k_qNext')) + '</small><ol class="goals">' + next.map(q => '<li><span>·</span><span>' + esc(q.title) + '</span>' + (q.gold ? '<em>+' + fmt(q.gold) + '\u00a0G</em>' : '') + '</li>').join('') + '</ol>' : '');
      sDone = gDoneHtml('story', L.filter(q => q.done).map(q => ({ k: 's:' + q.title, title: q.title, gold: q.gold || 0 })).reverse()); body += sDone;   /* 31-WUNSCH2: erledigte Story-Aufgaben (neueste oben) */
    }
    { const BL = safe(() => window.BRETT && BRETT.on ? BRETT.list : null, null); if (BL) { if ((!L || !cur) && !KF) body = sDone; body += '<div class="kbrett"><h3>' + ico('quest') + ' ' + esc(t('s_brett_t')) + '</h3>' + (BL.length ? BL.map(v => '<div class="kg-act brett ' + v.kind + '"><small>' + esc(t('s_brett_' + v.kind)) + '</small><b>' + esc(v.title) + (v.max > 1 ? ' (' + v.cur + '/' + v.max + ')' : '') + '</b><span>' + esc(v.goal) + '</span><span class="kbar"><i style="width:' + Math.round(v.cur / v.max * 100) + '%;background:#6fd08a"></i></span><em>' + (v.gold ? '+' + fmt(v.gold) + '\u00a0G · ' : '') + '+' + v.an + ' ★</em></div>').join('') : '<p class="mut">' + esc(t('s_brett_leer')) + '</p>') + gDoneHtml('brett', safe(() => BRETT.hist || [], []).map(h => ({ k: 'b:' + h.type + ':' + h.day + ':' + h.title, title: h.title, gold: h.gold || 0 }))) + '</div>'; } }   /* 31-WUNSCH2: erledigte Brett-Aufträge */
    const nn = safe(() => STORY.tbNeu ? STORY.tbNeu() : -1, -1), tbB = nn >= 0 ? '<button id="ktbb" class="ghost ktb-go" type="button">' + esc(T('k_tb')) + (nn ? '<b class="ktb-n">' + nn + '</b>' : '') + '</button>' : '';   // 31-KARTE: Einstieg ins Tagebuch am Aufgaben-Kärtchen
    body = safe(() => window.LEITER ? LEITER.html() : '', '') /* 69-LEITER: nächste Freischaltung */ + safe(() => kkHtml(KD), '') + body;   /* 32-KAP */
    sheet('goals', '<h2>' + esc(T('k_quests')) + tbB + '</h2><div class="body">' + body + '</div>', null, 'kfit kgoals');
    for (const b of document.querySelectorAll('#sheet [data-kk]')) b.onclick = b.onkeydown = ev => { if (ev.type === 'keydown' && ev.key !== 'Enter') return; const n = +b.dataset.kk, bd = $('sheet').querySelector('.body'), sc = bd ? bd.scrollTop : 0; kkOpen = kkOpen === n ? 0 : n; ui.goals(); const b2 = $('sheet').querySelector('.body'); if (b2) b2.scrollTop = sc; };   /* 32-KAP */
    { const tb = $('ktbb'); if (tb) tb.onclick = () => ui.tagebuch(); }
    gDoneWire();   /* 31-WUNSCH2 */
  },
  menu() {
    const G = GG(); newConfirm = false;
    sheet('menu', '<h2>' + esc(T('k_menu')) + '</h2><div class="body kmenu"><div class="row"><span>' + esc(T('k_lang')) + '</span><button id="lde" class="' + (LANG === 'de' ? 'pri' : 'ghost') + '">Deutsch</button><button id="len" class="' + (LANG === 'en' ? 'pri' : 'ghost') + '">English</button></div>' +
      '<div class="kvol"><span>' + esc(T('k_volM')) + '</span><input type="range" id="vm" min="0" max="100" step="5" value="' + Math.round(safe(() => SND.vol.music, 0.5) * 100) + '"><b id="vmv"></b><span>' + esc(T('k_volS')) + '</span><input type="range" id="vs" min="0" max="100" step="5" value="' + Math.round(safe(() => SND.vol.sfx, 0.7) * 100) + '"><b id="vsv"></b><span>' + esc(t('s_volA')) + '</span><input type="range" id="va" min="0" max="100" step="5" value="' + Math.round(safe(() => SND.vol.amb, 0.6) * 100) + '"><b id="vav"></b>' +
      /* POPTON */ (() => { const de = LANG === 'de', h = safe(() => SND.hint, 'leise'); return '<span>' + (de ? 'Hinweis-Töne' : 'Alert sounds') + '</span><div class="khint">' + [['an', de ? 'an' : 'on'], ['leise', de ? 'leise' : 'soft'], ['aus', de ? 'aus' : 'off']].map(([k, l]) => '<button data-hint="' + k + '" class="' + (h === k ? 'pri' : 'ghost') + '">' + l + '</button>').join('') + '</div>'; })() + '</div>' +
      '<div class="row"><button id="kreg" class="ghost">' + esc(T('k_regie')) + ': ' + esc(T(safe(() => REGIE.enabled, true) ? 'k_on' : 'k_off')) + '</button><button id="klh" class="ghost">' + esc(t('s_lh_off')) + ': ' + esc(T(safe(() => !LERN.off, true) ? 'k_on' : 'k_off')) + '</button><button id="knbk" class="ghost">' + esc(t('s_nb_title')) + '</button><button id="kpn" class="ghost">' + esc(t('s_pn_btn')) + '</button><button id="kbigs" class="ghost">' + esc(LANG === 'en' ? 'Larger text' : 'Größere Schrift') + ': ' + esc(T(SCHRIFT.on ? 'k_on' : 'k_off')) + '</button></div>' +   /* 32-SCHRIFT */
      '<div class="row"><button id="snd" class="ghost">' + esc(T('k_sound')) + ': ' + esc(T(ui.muted ? 'k_off' : 'k_on')) + '</button><button id="kqm" class="ghost">' + ico('bag') + ' ' + esc(T('k_queue')) + '</button><button id="newg" class="ghost">' + esc(T('newGame')) + '</button><button id="kmain" class="ghost">' + esc(T('k_main')) + '</button></div><p class="mut sm kver">' + esc(T('k_version')) + ' · ' + esc(T('k_fonts')) + '</p></div>', null, 'kfit');
    $('lde').onclick = () => ui.lang('de'); $('len').onclick = () => ui.lang('en'); $('kqm').onclick = () => ui.queue();
    const vshow = () => { $('vmv').textContent = $('vm').value + ' %'; $('vsv').textContent = $('vs').value + ' %'; $('vav').textContent = $('va').value + ' %'; }; vshow(); $('va').oninput = () => { safe(() => SND.setAmb($('va').value / 100)); vshow(); };
    $('vm').oninput = () => { safe(() => SND.setMusic($('vm').value / 100)); vshow(); }; $('vs').oninput = () => { safe(() => SND.setSfx($('vs').value / 100)); vshow(); }; $('vs').onchange = () => safe(() => SND.play('geld'));
    for (const hb of document.querySelectorAll('#sheet [data-hint]')) hb.onclick = () => { safe(() => SND.setHint(hb.dataset.hint)); ui.menu(); };   // POPTON
    $('kreg').onclick = () => { safe(() => { REGIE.enabled = !REGIE.enabled; }); ui.menu(); };
    $('snd').onclick = () => { ui.muted = !ui.muted; safe(() => G.mute(ui.muted)); ui.menu(); };
    $('kmain').onclick = () => { if (window.KREATIV && KREATIV.an && KREATIV.welt) return KREATIV.raus(); /* 66-GELD: gemeinsame Welt → Reiter „Online“ */ safe(() => G.save(true)); /* 34-KREATIV: sofort – das Fenster verschwindet gleich danach */ try { if (window.parent !== window) { window.parent.postMessage({ fogwick: 'mainmenu' }, '*'); return; } } catch (e) { } location.href = '../index.html'; };
    $('klh').onclick = () => { safe(() => { LERN.off = !LERN.off; }); ui.menu(); }; $('kbigs').onclick = () => { SCHRIFT.set(!SCHRIFT.on); ui.menu(); };   /* 32-SCHRIFT */ $('knbk').onclick = () => safe(() => LERN.notebook(0)); $('kpn').onclick = () => ui.nameCard();
    $('newg').onclick = () => { if (!newConfirm) { newConfirm = true; $('newg').textContent = T('confirmNew'); return; } const row = $('newg').parentElement; row.innerHTML = '<button id="ngr" class="pri">' + esc(t('s_ng_rosie')) + '</button><button id="ngf" class="ghost">' + esc(t('s_ng_frei')) + '</button>'; $('ngr').onclick = () => { safe(() => G.reset(false)); ui.close(); }; $('ngf').onclick = () => { safe(() => G.reset(true)); ui.close(); }; };
    safe(() => window.GRAFIK && GRAFIK.menuHook());   // GRAFIK: Knopf „Grafik“ neben „Ton“ (js/grafik.js)
  },
  expand() {
    const G = GG(), S = G.S; if (!S || S.ring >= 2 || !G.RING_COST) return; const g = G.RING_COST[S.ring], t0 = performance.now();
    sheet('expand', '<h2>' + esc(T('expand')) + '</h2><div class="body"><p>' + esc(tt('s_exAsk') ? t('s_exAsk', { g: fmt(g) }) : T('expandCost', { g })) + '</p><div class="row"><button id="exn" class="ghost">' + esc(tt('s_exNo') || T('cancel')) + '</button><button id="exb" class="pri">' + esc(tt('s_exYes') ? t('s_exYes', { g: fmt(g) }) : T('expand')) + '</button></div></div>', null, 'kexp');
    $('exb').disabled = S.gold < g; $('exb').onclick = ev => { if (ev && ev.isTrusted && performance.now() - t0 < 600) return; G.expand(); ui.close(); }; $('exn').onclick = () => ui.close();
  },
  win() { sheet('win', '<h2>' + esc(T('winTitle')) + '</h2><div class="body"><p>' + esc(T('winText')) + '</p><div class="row"><button class="pri" id="wok">OK</button></div></div>'); $('wok').onclick = () => ui.close(); },
  lang(l) { LANG = l; try { localStorage.setItem('monsterspa_lang', l); localStorage.setItem('nebeltal_lang', l); } catch (e) { /* egal */ } document.documentElement.lang = l; document.title = T('k_title') + ' 1985 – ' + T('k_sub'); pinSig = ''; ui.labels(); ui.menu(); ui.update(); },
  labels() { for (const el of document.querySelectorAll('[data-i]')) el.textContent = T(el.dataset.i); if ($('rot')) $('rot').textContent = ''; if (!$('tbar').hidden) showTbar(); },
  pin(id) { pinSync(); id = id && id.id !== undefined ? id.id : +id; if (id && !pins.includes(id) && pins.length < 5) { pins.push(id); savePins(); pinSig = ''; drawPins(); } },
  portrait, pix,
};

// ---------- Start ----------
injectStyle();
ensureDom();
$('bBuild').onclick = () => { if (mode) toolOff(); sheetKind === 'build' ? ui.close() : ui.build(); };
$('bGoals').onclick = () => sheetKind === 'goals' ? ui.close() : ui.goals();
$('goal').onclick = () => ui.goals();
$('bMoney').onclick = () => sheetKind === 'fin' ? ui.close() : ui.finance('bal');
$('bMenu').onclick = () => sheetKind === 'menu' ? ui.close() : ui.menu();
$('kq').onclick = () => sheetKind === 'queue' ? ui.close() : ui.queue();
// 28-TAP: Klicks an HUD-Knöpfen sicher – Kinder fangen keinen Zeiger (Ziel bleibt immer der Knopf), etwas größere Trefferfläche
{ const st = document.createElement('style'); st.textContent = '#kq *,#kpost *,#kfirma *,#nw-bell *,#k2fb *,#fi-btn *,#mo-gzb *{pointer-events:none}#kq b.kqn,#kpost b.kqn,#kfirma b.kqn{font-weight:inherit;color:inherit}#khud #kq,#khud #kpost,#khud #kfirma{position:relative}#khud #kq::after,#khud #kpost::after,#khud #kfirma::after{content:"";position:absolute;inset:-7px -2px}'
  + '#khud #kfirma{display:inline-flex;align-items:center;gap:4px;border-color:#c9a46a;color:#ffe9b0}#khud #kfirma img{width:16px;height:16px;image-rendering:pixelated}#khud #kfirma b.kqn:empty{display:none}'   /* 32-FIRMA */
  + '#khud #kq.k0{animation:none;box-shadow:none;border-color:var(--brass-dk)}#khud .k0 b.kqn{color:#9a8a72}#khud #kpost.k0,#khud #kq.k0,#khud #kfirma.k0{opacity:.72}#khud #kpost.k0 svg,#khud #kq.k0 img{filter:saturate(.45)}#khud #kfirma.klock{opacity:.6;border-color:#6a5a48}'
  + '#khud #kfirma.kneu{opacity:1;animation:kfiNeu 1.1s 4 alternate}@keyframes kfiNeu{from{box-shadow:0 0 0 #ffd86000}to{box-shadow:0 0 12px #ffd860cc;border-color:#ffd860}}'; document.head.appendChild(st); }
if ($('kpost')) $('kpost').onclick = () => sheetKind === 'post' ? ui.close() : ui.post('post');
if ($('kfirma')) $('kfirma').onclick = () => { if (sheetKind === 'firmen') return ui.close(); const H = safe(() => FIRMEN.hud(), null); if (!H) return; if (H.lock) return ui.toast(H.t); FIRMEN.menu(); };   /* 32-FIRMA */
if ($('kfol')) $('kfol').onclick = e => { const pe = e && e.target && e.target.closest && e.target.closest('[data-pin]'); if (pe) { e.stopPropagation(); const fid = safe(() => GG().following, 0); if (fid) { if (pins.includes(fid)) pins = pins.filter(x => x !== fid); else { if (pins.length >= 5) return ui.toast(T('k_pinFull')); pins.push(fid); } savePins(); pinSig = ''; drawPins(); } ui.update(); return; } safe(() => GG().follow(0)); ui.update(); };   // 31-FOLPIN: Stecknadel in der Folgen-Leiste
$('zin').onclick = () => safe(() => GG().zoom(1)); $('zout').onclick = () => safe(() => GG().zoom(-1));
for (const b of document.querySelectorAll('#speed button')) b.onclick = () => { safe(() => GG().setSpeed(+b.dataset.s)); ui.update(); };
// Drehen: Q/E am Rechner, runder Knopf am Handy
const rotNow = dir => { const G = GG(); if (mode !== 'ghost' || !G.ghost || !G.rotGhost) return false; G.rotGhost(dir); ui.placing(); return true; };   // DREH: 4 Richtungen (Q links herum, E/Knopf rechts herum)
let rotTapT = 0;   // DREH: Touch löst click ggf. doppelt aus → binnen 250 ms nur einmal drehen
if ($('rotb')) $('rotb').onclick = e => { const n = performance.now(); if (n - rotTapT < 250) return; rotTapT = n; rotNow(1); };   // DREH
addEventListener('keydown', ev => { if (ev.ctrlKey || ev.metaKey || ev.altKey) return; const k = (ev.key || '').toLowerCase(); if ((k === 'q' || k === 'e') && !/^(input|textarea|select)$/i.test((ev.target && ev.target.tagName) || '') && rotNow(k === 'q' ? -1 : 1)) ev.preventDefault(); });   // DREH
$('okb').onclick = () => { { const kb = safe(() => window.K3BUS ? K3BUS.ok() : false, false); if (kb) { if (kb === 'ende') toolOff(); else ui.placing(); ui.update(); return; } }   // K3BUS: Stadtbus-Paar (zwei Tipps, ein Preis)
  const G = GG(), n0 = G.S.b.length; if (G.confirmGhost && (SIM.mitSelbst ? SIM.mitSelbst(() => G.confirmGhost()) : G.confirmGhost())) {   /* 31-WUNSCH2 */ const nb = G.S.b.length > n0 ? G.S.b[G.S.b.length - 1] : null; if (!G.ghost) { toolOff(); if (G.mfEnde === 'geld' && !(nb && nb.ohneWeg)) ui.mfHinweis(); } else { ui.placing(); setTimeout(() => { if (GG().ghost && (safe(() => STORY.showing, null) || document.getElementById('kdlg'))) toolOff(); }, 60); }   // MEHRFACH: Schatten bleibt für das nächste gleiche Gebäude; kommt ein Story-Dialog, endet der Modus
    if (nb && nb.ohneWeg && G.setTool && window.PLAN) safe(() => { toolOff(); const dr = SIM.doorOf(nb); ui._bm && ui._bm.pickTool ? ui._bm.pickTool('road_street') : G.setTool('road_street'); setTimeout(() => safe(() => PLAN.set(dr)), 0); ui.toast(t('w_wartet', { b: SIM.bn(nb) })); }); }   // WEG: Haus hinklicken → Straße hinziehen (Start = Eingang)
  ui.update(); };
$('nob').onclick = () => toolOff();
$('tbdone').onclick = () => toolOff();
try { const l = localStorage.getItem('nebeltal_lang') || localStorage.getItem('monsterspa_lang'); LANG = l || ((navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en'); } catch (e) { LANG = 'de'; }
document.documentElement.lang = LANG; document.title = T('k_title') + ' 1985 – ' + T('k_sub');
ui.labels();
setInterval(() => ui.update(), 1000);
if (window.G && typeof G.start === 'function') G.start();
// ---------- Zurück-Taste: erst Fenster schließen, sonst speichern + Spielmenü (verlässt das Spiel nicht) ----------
try {
  history.pushState({ fogwick: 1 }, '');
  window.addEventListener('popstate', () => {
    try { history.pushState({ fogwick: 1 }, ''); } catch (e) { /* egal */ }
    safe(() => GG().save && GG().save());
    const ar = document.querySelector('#sfb-panel'); if (ar) { safe(() => ui.closeArrivals ? ui.closeArrivals() : ar.remove()); return; }
    if (mode) { toolOff(); return; }
    if (sheetKind) { ui.close(); return; }
    ui.menu();
  });
} catch (e) { /* kein Verlauf */ }
// ---------- Lage-Tafel am Bau-Schatten: Einzelwerte der Einfluss-Kreise und „Lage: gut (+9)“ ----------
{
  const st = document.createElement('style');
  st.textContent = '#klage{position:fixed;z-index:20;pointer-events:none;min-width:124px;max-width:200px;padding:4px 8px 5px;font-size:15px;line-height:1.15;color:#f4ead0;background:#0b1414ea;border:2px solid var(--edge);border-radius:4px;transform:translate(-50%,-100%)}#klage b{display:block;font-weight:400;font-size:17px;margin-bottom:1px;white-space:nowrap}#klage.g b{color:#9ff0a8}#klage.r b{color:#ffab98}#klage.n b{color:#ffe7a8}#klage i{display:flex;justify-content:space-between;gap:12px;font-style:normal;white-space:nowrap}#klage i u{text-decoration:none}#klage i.p u{color:#9ff0a8}#klage i.m u{color:#ffab98}#klage small{display:block;opacity:.75;font-size:13px}#klage .kaus{display:flex;flex-wrap:wrap;gap:2px 6px;margin:1px 0 2px}#klage .kau{display:inline-flex;align-items:center;gap:2px;white-space:nowrap;font-size:15px}#klage .kau small{display:inline;margin-left:3px}#klage .kau.m{color:#c0392b}#klage .kau.p{color:#2f7a2a}.kai{width:15px;height:15px;image-rendering:pixelated;vertical-align:-2px;flex:none}#klage .kmore{display:none;margin-top:2px;padding:2px 8px;font-size:14px;border:1px solid currentColor;border-radius:3px;opacity:.85;cursor:pointer}#klage{max-width:230px!important;font-size:14px!important;padding:3px 7px 4px!important}#klage b{font-size:16px!important}#klage .kau{font-size:14px!important}' +
    '.klgl{font-size:16px;margin:2px 0 6px}.klgl i{display:flex;justify-content:space-between;gap:12px;font-style:normal}.klgl i u{text-decoration:none}.klgl i.p u{color:#9ff0a8}.klgl i.m u{color:#ffab98}.krent{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:4px;align-items:center;margin:6px 0 2px}.krent>span{color:var(--brass-hi);font-size:16px;padding-right:4px}.krent button{min-height:40px;padding:2px 4px;font-size:15px;line-height:1.05}.krent button small{display:block;font-size:13px;opacity:.8}.krent button.on{background:var(--brass);color:#1a1408;border-color:var(--brass-hi)}.krent button.on.w{background:#c8643c;border-color:#ffab98;color:#fff}.krent+p{margin-top:0}';
  document.head.appendChild(st);
  let sig = '';
  const auC = {}, auImg = window.auImg = ui.auImg = k => { if (!auC[k]) { const A = SIM.AUS[k], c = document.createElement('canvas'); c.width = 11; c.height = 11; const x = c.getContext('2d'); x.fillStyle = A.hex; x.beginPath(); x.arc(5.5, 5.5, 5.5, 0, 7); x.fill(); x.fillStyle = '#fff8e6'; x.beginPath(); x.arc(5.5, 5.5, 4.4, 0, 7); x.fill(); x.fillStyle = A.hex; A.px.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') x.fillRect(i + 2, j + 2, 1, 1); })); auC[k] = c.toDataURL(); } return '<img class="kai" src="' + auC[k] + '" alt="">'; };
  const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v);
  // Kein Straßenanschluss: Knopf „Straße anbauen (x G)“ + Vorschau des Feldwegs (gelbe Punkte auf den Feldern)
  // WEG: „Bauen + Weg“ in einem Tipp – der Schatten zeigt die Zufahrt (gelbe Punkte, Eingang als Pfeil), der grüne Knopf baut beides; ohne möglichen Weg „wartet auf Weg“
  ui.roadCheck = () => { const G = GG(), g = G.ghost && $('place') && !$('place').hidden ? G.ghost : null; let pl = null, w = null;
    if (g && (!safe(() => SIM.relocating, 0) || SIM.moveMitWeg /* 29-H1 */) && SIM.canPlaceWeg &&!safe(() => SIM.canPlace(g.t, g.x, g.y), true)) { w = safe(() => SIM.mitSelbst ? SIM.mitSelbst(() => SIM.canPlaceWeg(g.t, g.x, g.y)) : SIM.canPlaceWeg(g.t, g.x, g.y), null); pl = w && w.ok && !w.selbst ? w.plan || w.planZuTeuer || null : null; }   /* 31-WUNSCH2: mitSelbst = Vorliebe „Weg selbst“ gilt */
    ui.roadPl = pl; ui.wegW = w && w.ok ? w : null; ui._wegb(g);   /* 31-WUNSCH2 */
    { const rb = $('roadb'); if (rb) rb.remove(); }
    if (g && $('okb') && !safe(() => SIM.relocating, 0)) { const gr = safe(() => G.S.gruend, null), c = (G.BDEF[g.t].cost || 0) - (gr && gr.t === g.t ? gr.share : 0) - safe(() => window.BAUANTRAG ? BAUANTRAG.anteil(g.t) : 0, 0);   /* BAUANTRAG */
      $('okb').textContent = ui.wegW && ui.wegW.plan ? t('w_bau_weg', { g: fmt(c), w: fmt(ui.wegW.plan.cost) }) : ui.wegW && ui.wegW.selbst ? t('w2_bau_selbst', { g: fmt(c) }) : ui.wegW && ui.wegW.warten ? t('w_bau_warten', { g: fmt(c) }) : T('place') + ' (' + fmt(c) + '\u00a0G)'; }
    else if (g && $('okb') && SIM.moveMitWeg && safe(() => SIM.relocating, 0)) { const c = SIM.moveCost(), gs = c ? fmt(c) + '\u00a0G' : t('s_mv_free');   // 29-H1: „Verschieben · 150 G + Weg 14 G“
      $('okb').textContent = ui.wegW && ui.wegW.plan ? t('h1_mv_weg', { g: gs, w: fmt(ui.wegW.plan.cost) }) : ui.wegW && ui.wegW.selbst ? t('w2_mv_selbst', { g: gs }) : ui.wegW && ui.wegW.warten ? t('h1_mv_warten', { g: gs }) : t('s_mv_ok', { g: gs }); }
    let pv = $('kroadpv'); if (!pv) { pv = document.createElement('div'); pv.id = 'kroadpv'; document.body.appendChild(pv); } pv.hidden = !pl; pv.classList.toggle('warten', !!(ui.wegW && !ui.wegW.plan));
    if (pl && pv._n !== pl.tiles.length) { pv.innerHTML = pl.tiles.map((_, i) => '<i' + (i === pl.tiles.length - 1 ? ' class="tuer"' : '') + '></i>').join(''); pv._n = pl.tiles.length; } ui.roadPos(); };
  // 31-WUNSCH2: Umschalter „Weg: Auto / selbst“ in der Bau-Leiste (Vorliebe am Gerät). Nur bei Gebäuden mit Eingang (nicht Deko, Flächen, Wege).
  ui._wegb = g => { const p = $('place'); if (!p) return; let b = $('wegb'); const d = g ? safe(() => SIM.PD(g.t), null) : null, zeig = !!(d && SIM.mitSelbst && !d.decor && !d.flat && !d.land && !d.paintObj && !d.paint && !d.fl && !d.flAb && !safe(() => window.K3BUS && K3BUS.pair, null));
    if (!b) { if (!zeig) return; b = document.createElement('button'); b.id = 'wegb'; b.type = 'button'; b.className = 'ghost'; const vor = $('nob'); if (vor) vor.before(b); else p.appendChild(b);
      b.onclick = e => { e.stopPropagation(); const an = SIM.setWegSelbst(!SIM.wegSelbst); ui.toast(t(an ? 'w2_tSelbst' : 'w2_tAuto')); ui.roadCheck(); ui.update && ui.update(); }; }
    b.hidden = !zeig; if (!zeig) return; const an = !!SIM.wegSelbst, tx = t(an ? 'w2_weg_selbst' : 'w2_weg_auto'); if (b.textContent !== tx) b.textContent = tx; b.classList.toggle('on', an); b.title = t('w2_weg_tip'); b.setAttribute('aria-pressed', an ? 'true' : 'false'); };
  ui.roadPos = () => { const pv = $('kroadpv'), G = GG(); if (!pv || pv.hidden || !ui.roadPl || !G.clientOf) return; ui.roadPl.tiles.forEach((tl, i) => { const p = G.clientOf(tl[0] * 16 + 8, tl[1] * 16 + 8, 0), d = pv.children[i]; if (d) { d.style.left = Math.round(p[0]) + 'px'; d.style.top = Math.round(p[1]) + 'px'; } }); };
  // BAU2: Bau-Leiste zeigt das Ergebnis (die schwebende Tafel #klage und #kwhy sind abgeschafft): große Kachel „n froh / m grantig“, Kombo-Zeile, wichtigste Einzelzeile; ungültig = kurzer Grund am Feld + Satz mit Lösung in der Leiste
  const B2S = {
    de: { froh: '{n} froh', grantig: '{n} grantig', none: 'keine', noneS: 'Nachbarn in Reichweite', lage: 'Lage', fine: 'Guter Platz – tippe auf Bauen.', kombo: 'Kombo +{p} %',
      x_strasse: 'Straße im Weg', x_belegt: 'Schon belegt', x_wasser: 'Wasser', x_land: 'Land fehlt', x_rand: 'Kartenrand', x_weg: 'Keine Straße am Eingang', x_stage: 'Stufe fehlt', x_rights: 'Baurecht fehlt', x_any: 'Geht hier nicht',
      w_strasse: 'Hier liegt eine Straße – tippe auf freie Wiese.', w_belegt: 'Hier steht schon etwas – tippe auf einen freien Platz.', w_wasser: 'Hier ist Wasser – tippe auf festen Boden.', w_land: 'Dieses Land gehört noch nicht dazu – bau näher an der Stadt.', w_rand: 'Zu nah am Kartenrand – zieh es weiter hinein.', w_any: 'Hier geht es nicht – tippe auf einen freien Platz.',
      nahOk: 'Nah genug an der Haltestelle.', nahFar: 'Zu weit weg – bau im gelben Bereich (höchstens {n} Felder zur Haltestelle).', nahStar: 'Der Stern zeigt einen guten Platz.' },
    en: { froh: '{n} happy', grantig: '{n} grumpy', none: 'none', noneS: 'neighbours in reach', lage: 'Location', fine: 'Good spot – tap Build.', kombo: 'Combo +{p} %',
      x_strasse: 'Road in the way', x_belegt: 'Already taken', x_wasser: 'Water', x_land: 'Not your land', x_rand: 'Map edge', x_weg: 'No road at the door', x_stage: 'Rank too low', x_rights: 'Needs building right', x_any: 'Not here',
      w_strasse: 'There\u2019s a road here – tap on open grass.', w_belegt: 'Something already stands here – tap a free spot.', w_wasser: 'That\u2019s water – tap on solid ground.', w_land: 'This land isn\u2019t yours yet – build closer to town.', w_rand: 'Too close to the map edge – drag it further in.', w_any: 'Not possible here – tap a free spot.',
      nahOk: 'Close enough to the bus stop.', nahFar: 'Too far – build inside the yellow area (at most {n} tiles from the bus stop).', nahStar: 'The star marks a good spot.' } };
  const b2 = (k, o) => { const L0 = B2S[document.documentElement.lang === 'en' ? 'en' : 'de'], s = L0[k] || B2S.de[k] || k; return o ? s.replace(/\{(\w+)\}/g, (m, q) => o[q] != null ? o[q] : m) : s; };
  const WHY = { s_no_strasse: 'strasse', s_no_belegt: 'belegt', s_no_wasser: 'wasser', s_no_land: 'land', s_no_rand: 'rand', s_no_weg: 'weg', s_needStage: 'stage', s_needRights: 'rights' };
  const coarse = () => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } };
  const b2dom = () => { const p = $('place'); if (!p || p.classList.contains('b2')) return; p.classList.add('b2');
    const hd = document.createElement('div'); hd.className = 'b2head'; hd.innerHTML = '<b id="b2name"></b><span id="b2kinds"></span>';
    const tl = document.createElement('div'); tl.id = 'b2tile'; tl.hidden = true; tl.innerHTML = '<b></b><small></small>';
    const ph = $('placehint'), im = $('placeimg'); if (im) im.after(hd); else p.prepend(hd); hd.after(tl); if (ph) ph.textContent = '';
    for (const id of ['kbwhy', 'kbkombo']) if (!$(id)) { const e = document.createElement('div'); e.id = id; e.hidden = true; document.body.appendChild(e); } };
  const nahRule = tp => { const G = GG(), S = G.S; if (!S) return null;
    if (tp === 'lamp' && S.flags && S.flags.wm === 2) return { n: 4, task: true };
    if (tp === 'bahnsteig') { const k2 = S.story && S.story.k2; if (k2 && k2.bahnNah) return null; const q = safe(() => STORY.current, null); return { n: 6, task: !!(q && q.id === 'k2_bahnsteig') }; }
    return null; };
  const nahCalc = g => { const R = nahRule(g.t), bs = R && GG().S.b.find(b => b.t === 'bushalt'); if (!bs) return null; const d = SIM.PD(g.t), set = new Set(); let star = null, sd = 1e9;
    for (let dy = -R.n; dy <= R.n; dy++) for (let dx = -R.n; dx <= R.n; dx++) { const m = Math.abs(dx) + Math.abs(dy); if (m > R.n) continue; const x = bs.x + dx, y = bs.y + dy;
      for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (safe(() => SIM.unlocked(x + i, y + j), false)) set.add((x + i) + ',' + (y + j));
      if (R.task && m < sd && safe(() => SIM.canPlace(g.t, x, y), false)) { sd = m; star = [x, y, d.w, d.h]; } }
    return { set, star, n: R.n, task: R.task, inR: Math.abs(g.x - bs.x) + Math.abs(g.y - bs.y) <= R.n }; };
  const komboPartners = (g, K) => { if (!K || !K.ids || !K.ids.length) return []; const d = SIM.PD(g.t), o = [];
    for (const tp of K.ids) { let best = null, bd = 1e9; for (const b of GG().S.b) { if (b.t !== tp || b.closed) continue; const e = SIM.DB(b), gx = Math.max(0, b.x - (g.x + d.w), g.x - (b.x + e.w)), gy = Math.max(0, b.y - (g.y + d.h), g.y - (b.y + e.h)), gp = Math.hypot(gx, gy); if (gp <= 5 && gp < bd) { bd = gp; best = { x: b.x, y: b.y, w: e.w, h: e.h, t: b.t }; } } if (best) o.push(best); }
    return o; };
  // MEHRFACH: Zähler „3 gebaut · noch 1 möglich (Geld)“ im Kopf der Bau-Leiste; Ende ohne Geld = kurzer Hinweis in der Leiste (kein Toast)
  const MFT = { de: { n: '{n} gebaut', k: 'noch {k} möglich (Geld)', geld: 'Kein Geld für ein weiteres' }, en: { n: '{n} built', k: '{k} more affordable', geld: 'No money for another one' } };
  const mft = (k, o) => { const s0 = (MFT[document.documentElement.lang === 'en' ? 'en' : 'de'] || MFT.de)[k]; return s0.replace(/\{(\w+)\}/g, (m, q) => o && o[q] != null ? o[q] : m); };
  ui._mfZ = () => { const G = GG(), hd = document.querySelector('#place .b2head'); if (!hd) return; let z = $('b2mf'); if (!z) { z = document.createElement('span'); z.id = 'b2mf'; hd.appendChild(z); }
    const mf = safe(() => G.mehrfach, null), g = G.ghost, c = g && mf && mf.t === g.t ? (G.BDEF[g.t].cost || 0) : 0, k = c ? Math.floor(G.S.gold / c) : 99, tx = mf && mf.n && g && mf.t === g.t ? mft('n', { n: mf.n }) + (k <= 3 ? ' · ' + mft('k', { k }) : '') : '';
    if (z.textContent !== tx) z.textContent = tx; z.hidden = !tx; };
  ui.mfHinweis = () => { const p = $('place'); if (!p) return; b2dom(); p.classList.add('mfend'); $('placehint').innerHTML = '<span class="b2l warn">' + esc(mft('geld')) + '</span>'; $('nob').textContent = T('k_done'); p.hidden = false; sig = '';
    clearTimeout(ui._mfT); ui._mfT = setTimeout(() => { if (p.classList.contains('mfend')) { p.classList.remove('mfend'); if (!GG().ghost) p.hidden = true; } }, 2400); };
  { const st = document.createElement('style'); st.textContent = '#b2mf{font-size:13px;color:#2f6a22;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#b2mf[hidden]{display:none!important}' +
    'body #place.mfend #okb,body #place.mfend #rotb,body #place.mfend #lmorb,body #place.mfend #roadb,body #place.mfend #b2tile,body #place.mfend #b2kinds,body #place.mfend #b2mf{display:none!important}' +
    'body #place.b2.mfend{display:flex!important}body #place.b2.mfend[hidden]{display:none!important}body #place.b2.mfend #placehint{order:1;flex:1 1 0!important}body #place.b2.mfend .b2head{flex:0 1 auto!important}body #place.b2.mfend #nob{flex:0 0 auto!important;min-width:96px;order:2}'; document.head.appendChild(st); }   // MEHRFACH
  let nahK = '', nahC = null;   // BAU2
  ui.b2 = {};
  ui.lage = () => {
    const G = GG(); b2dom(); ui._mfZ && ui._mfZ();   // MEHRFACH
    const g = G.ghost && $('place') && !$('place').hidden ? G.ghost : null, L = g ? safe(() => G.ghostLage(), null) : null;
    ui.roadCheck && ui.roadCheck();
    ui.ghostEff = L && L.eff && !(G.S.gruend && G.S.gruend.t === g.t) ? L.eff : null;
    { const ol = $('klage'); if (ol) ol.hidden = true; }
    if (!g) { ui.b2 = {}; sig = ''; for (const id of ['kbwhy', 'kbkombo', 'kblage' /* 29-EDU */]) { const e = $(id); if (e) e.hidden = true; } return; }
    const more = !!ui.lageMore, E = ui.ghostEff, kn = k => esc(t('s_ak_' + k)), valid = !!safe(() => G.canGhost(), false), why = safe(() => G.ghostWhy(), ''), d = G.BDEF[g.t] || {};
    { const nk = g.t + g.x + ',' + g.y + SIM.rot + '|' + G.S.b.length; if (nk !== nahK) { nahK = nk; nahC = safe(() => nahCalc(g), null); } }
    if (nahC && nahC.task && nahC.star && g !== ui._b2g && !safe(() => SIM.relocating, 0)) { ui._b2g = g; const s0 = nahC.star; if (s0[0] !== g.x || s0[1] !== g.y) { G.ghostTo(s0[0], s0[1]); nahK = ''; return ui.placing(); } }   // Story-Aufgabe: Schatten startet am Stern (bester Platz), Kamera dorthin
    ui._b2g = g;
    ui.b2 = { nah: nahC, kombo: valid && L ? komboPartners(g, L.kombo) : [], why: valid ? '' : why, pct: L && L.kombo && L.kombo.ids.length ? Math.round(L.kombo.pct / L.kombo.ids.length) : 0 };
    // Kopf: Name + Wirkungs-Arten
    let kinds = '';
    if (L && L.home) { const ks = Object.keys(L.kinds || {}).map(k => [k, L.kinds[k]]).filter(x => Math.abs(x[1]) >= 0.5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); kinds = ks.filter(x => x[1] > 0).slice(0, 3).concat(ks.filter(x => x[1] < 0).slice(0, 2)).map(x => '<span class="b2k ' + (x[1] > 0 ? 'p' : 'm') + '">' + auImg(x[0]) + kn(x[0]) + '</span>').join(''); }
    else if (E) kinds = E.au.filter(a => a[1] > 0).concat(E.au.filter(a => a[1] < 0)).map(a => '<span class="b2k ' + (a[1] > 0 ? 'p' : 'm') + '">' + auImg(a[0]) + kn(a[0]) + '</span>').join('');
    // Ergebnis-Kachel
    let tile = null;
    if (valid && L && L.home) tile = { c: L.total >= 4 ? 'g' : L.total < -1 ? 'r' : 'n', b: L.label, s: b2('lage') + (more ? ' ' + (L.total > 0 ? '+' : L.total < 0 ? '−' : '±') + Math.abs(L.total) : '') };
    else if (valid && E) tile = E.n ? { c: E.bad > E.good ? 'r' : E.good && !E.bad ? 'g' : 'n', b: b2('froh', { n: E.good }), s: b2('grantig', { n: E.bad }) } : { c: 'n', b: b2('none'), s: b2('noneS') };
    // Info-Zeilen: ungültig = Satz mit Lösung; sonst Nähe-Regel/Wunsch/Geld, Kombo, wichtigste Einzelzeile
    const lines = [];
    if (!valid) { const w = WHY[why]; let s; if (w === 'weg') s = tt(coarse() ? 's_no_wegT' : 's_no_weg') || b2('w_any'); else if (w === 'stage') s = T('s_needStage', { s: stageNm(d.tier) }); else if (w === 'rights') s = T('s_needRights', { n: d.rights }); else s = b2('w_' + (w || 'any')); lines.push(['bad', s]); }
    else {
      if (nahC) lines.push([nahC.inR ? 'good' : 'warn', nahC.inR ? b2('nahOk') : b2('nahFar', { n: nahC.n }) + (nahC.star ? ' ' + b2('nahStar') : '')]);
      if (window.BILDUNG) safe(() => BILDUNG.lines(g, lines));   // 29-EDU: Lage-Summe „Einzug +70 % · Schule, Bus“
      if (window.VERK) safe(() => VERK.lines(g, lines));   // 29-VERK: „Mühle: deckt 1 von 3 · 2 warten“
      const gw = safe(() => G.ghostWish(), []); if (gw.length) { const okN = gw.filter(x => x.ok); lines.push(okN.length ? ['good', t('s_gw_ok', { n: okN.map(x => x.name).join(', ') })] : ['warn', t('s_gw_far', { n: gw[0].name, d: gw[0].dist - gw[0].r })]); }
      if (why === 's_no_geld') lines.push(['warn', T('s_no_geldX', { g: fmt((safe(() => SIM.relocating, 0) ? SIM.moveCost() : d.cost || 0) - G.S.gold) })]);
      if (L && L.kombo && L.kombo.have.length) lines.push(['kb', t('s_kb_ring', { b: L.kombo.have.join(', '), p: L.kombo.pct })]);
      if (L && L.home) { if (d.zg) lines.push(['', t('s_lt_for', { g: t('s_grp_' + d.zg) })]); else if (L.best && L.worst && L.best.v - L.worst.v >= 1) lines.push(['', t('s_lt_best', { a: t('s_grp_' + L.best.g), b: t('s_grp_' + L.worst.g) })]); }
      else if (E && E.lines.length) { const o = ui._b2main = E.lines.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0]; lines.push([o.v > 0.05 ? 'good' : o.v < -0.05 ? 'warn' : '', o.txt]); }
      if (safe(() => SIM.relocating, 0) && lines.length < 2) lines.push(['', t((x => x && (x.decor || x.land || x.paintObj || x.flat))(d) ? 's_mv_hintN' : 's_mv_hint')]);
      if (window.HOFFELD) safe(() => { const hl = []; HOFFELD.lines(g, hl); if (hl.length && safe(() => SIM.relocating, 0)) { const i = lines.findIndex(q => q[1] === t('s_mv_hint') || q[1] === t('s_mv_hintN')); if (i >= 0) lines.splice(i, 1); } lines.unshift(...hl); });   // 29-H1/H2: Weg-Zeile beim Verschieben, Felder des Hofs
      if (window.K3BUS) safe(() => K3BUS.lines(g, lines));   // K3BUS: Wirkung „18 → 7 Min. · hilft 34 Leuten“, Paar-Schritte
      if (!lines.length) lines.push(['good', b2('fine')]);
      if (more) { if (L && L.home) for (const r of L.items.slice(0, 3)) lines.push(['m', (r.n > 1 ? r.n + '× ' : '') + r.name + ' ' + (r.v > 0 ? '+' : '−') + Math.abs(r.v)]); else if (E) for (const o of E.lines.filter(o => o !== ui._b2main).slice(0, 3)) lines.push(['m', o.txt]); }
    }
    const show = more ? lines : lines.slice(0, 2);
    { let mb = $('lmorb'); if (!mb && $('rotb')) { mb = document.createElement('button'); mb.id = 'lmorb'; mb.type = 'button'; mb.className = 'ghost'; $('rotb').after(mb); mb.onclick = e => { e.stopPropagation(); ui.lageMore = !ui.lageMore; sig = ''; ui.lage(); }; } if (mb) mb.textContent = t(more ? 's_lt_less' : 's_lt_more'); }   // „Mehr“: Einzelwerte + Wärmekarte
    const ns = bName(g.t) + '|' + kinds + '|' + JSON.stringify(tile) + '|' + JSON.stringify(show) + valid;
    if (ns !== sig) { sig = ns; $('b2name').textContent = SIM.movingB && SIM.movingB.t === g.t ? SIM.bn(SIM.movingB) : bName(g.t); /* 48-FEHLER */ $('b2kinds').innerHTML = kinds; const te = $('b2tile'); te.hidden = !tile; if (tile) { te.className = tile.c; te.firstChild.textContent = tile.b; te.lastChild.textContent = tile.s; }
      $('placehint').innerHTML = show.map(l => '<span class="b2l ' + l[0] + '">' + esc(l[1]) + '</span>').join(''); }
    { const kw = $('kbwhy'), w = WHY[why]; if (kw) { kw.hidden = valid; if (!valid) kw.textContent = b2('x_' + (w || 'any')); } }
    { const kk = $('kbkombo'); if (kk) { const n = ui.b2.kombo.length; kk.hidden = !n; if (n && kk.children.length !== n) kk.innerHTML = ui.b2.kombo.map(() => '<i></i>').join(''); for (const c of kk.children) c.textContent = b2('kombo', { p: ui.b2.pct }); } }
    ui.lagePos();
  };
  // Lage der Schildchen am Feld (Grund, Kombo) + Rechteck des Bau-Schattens (für lern.js), jedes Bild neu
  ui.lagePos = () => {
    ui.roadPos && ui.roadPos();
    if (window.BILDUNG) safe(() => BILDUNG.pos());   // 29-EDU: Schildchen an den Lage-Partnern
    if (window.VERK) safe(() => VERK.pos());   // 29-VERK: Schildchen an den Ketten-Partnern
    const G = GG(), g = G.ghost; if (!g || !G.clientOf || !$('place') || $('place').hidden) return;
    const d = SIM.PD(g.t), pts = safe(() => [[0, 0, 0], [d.w, 0, 0], [0, d.h, 0], [d.w, d.h, 0], [d.w / 2, d.h / 2, 16 + Math.max(d.w, d.h) * 10]].map(([i, j, z]) => G.clientOf((g.x + i) * 16, (g.y + j) * 16, z)), null); if (!pts) return;
    const B = { left: Math.min(...pts.map(p => p[0])) - 6, right: Math.max(...pts.map(p => p[0])) + 6, top: Math.min(...pts.map(p => p[1])) - 6, bottom: Math.max(...pts.map(p => p[1])) + 6 }; ui.ghostRect = B;
    const R = id => { const n = $(id); if (!n || n.hidden) return null; const r = n.getBoundingClientRect(); return r.height ? r : null; }, pl = R('place'), topB = Math.max(4, ...['top', 'khud', 'goal'].map(R).filter(Boolean).map(r => r.bottom + 4)), botB = pl ? pl.top - 4 : innerHeight - 4;
    const put = (el, x, y, y2) => { const w = el.offsetWidth, h = el.offsetHeight; let Y = y - h; if (Y < topB) Y = y2 + 2 + h <= botB ? y2 + 2 : topB;   // oben kein Platz (Kopfzeile) → unter das Feld, sonst an den Rand
      const X = Math.max(4, Math.min(innerWidth - w - 4, x - w / 2)); el.style.visibility = y2 < topB || y > botB || x < 0 || x > innerWidth ? 'hidden' : ''; el.style.left = Math.round(X) + 'px'; el.style.top = Math.round(Math.max(topB, Math.min(botB - h, Y))) + 'px'; };   // nur verstecken, wenn das Feld selbst nicht zu sehen ist
    const kw = $('kbwhy'); if (kw && !kw.hidden) put(kw, (B.left + B.right) / 2, B.top - 2, B.bottom);
    const kk = $('kbkombo'); if (kk && !kk.hidden) [...kk.children].forEach((c, i) => { const p = ui.b2.kombo[i]; if (!p) return; const q = G.clientOf((p.x + p.w / 2) * 16, (p.y + p.h / 2) * 16, 20 + p.h * 10), q2 = G.clientOf((p.x + p.w) * 16, (p.y + p.h) * 16, 0); put(c, q[0], q[1], q2[1]); });
  };
  { const loop = () => { try { const G = window.G; if (G && G.ghost && $('place') && !$('place').hidden) ui.lagePos(); } catch (e) { /* egal */ } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  // Kamera hält den Bau-Schatten sichtbar (nicht hinter der Leiste oder der Kopfzeile) – nur nach dem Loslassen, sanft
  let down = 0, camA = null;
  let gAt = '';
  addEventListener('pointerdown', () => { down++; camA = null; const g = GG().ghost; gAt = g ? g.x + ',' + g.y : ''; }, true);
  const upF = () => { down = Math.max(0, down - 1); const g = GG().ghost; if (!down && g && g.x + ',' + g.y !== gAt) setTimeout(() => ui.keepGhost && ui.keepGhost(), 40); };   // nur wenn der Schatten bei dieser Berührung bewegt wurde (Karte frei verschieben bleibt möglich)
  addEventListener('pointerup', upF, true); addEventListener('pointercancel', upF, true);
  ui.keepGhost = () => { const G = GG(), g = G.ghost; if (down || !g || !G.view || !$('place') || $('place').hidden) return; ui.lagePos(); const B = ui.ghostRect; if (!B) return;
    const R = id => { const n = $(id); if (!n || n.hidden) return null; const r = n.getBoundingClientRect(); return r.height ? r : null; }, pl = R('place'), top = Math.max(4, ...['top', 'khud', 'goal'].map(R).filter(Boolean).map(r => r.bottom + 6)), bot = (pl ? pl.top : innerHeight) - 14;
    let dy = 0, dx = 0; const hb = B.bottom - B.top; if (B.bottom > bot) dy = B.bottom - bot; if (B.top - dy < top) dy = hb > bot - top ? B.bottom - bot : B.top - top; const RE = window.PCF ? PCF.rightEdge() : innerWidth; /* PCFENSTER: offenes Baumenü rechts */ if (B.left < 8) dx = B.left - 8; else if (B.right > RE - 8) dx = B.right - RE + 8;
    if (Math.abs(dy) < 2 && Math.abs(dx) < 2) return; const v = G.view, r = $('game').getBoundingClientRect(), k = v.VW / r.width, sx = v.cam.x, sy = v.cam.y, tx = dx * k, ty = dy * k, t0 = performance.now(), me = camA = {};
    const st = () => { if (camA !== me || down || !GG().ghost) return; const q = Math.min(1, (performance.now() - t0) / 260), e = 1 - Math.pow(1 - q, 3); v.cam.x = sx + tx * e; v.cam.y = sy + ty * e; if (q < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); };
  { const st = document.createElement('style'); st.textContent = /* BAU2 */
    '#klage,#kwhy{display:none!important}' +
    'body #place.b2{display:flex!important;flex-wrap:wrap!important;align-items:center!important;justify-content:flex-start!important;gap:6px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:min(560px,calc(100vw - 16px))!important;max-width:min(560px,calc(100vw - 16px))!important;box-sizing:border-box!important;padding:7px 8px 8px!important;bottom:calc(env(safe-area-inset-bottom) + 10px)!important}body #place.b2[hidden]{display:none!important}' +
    'body #place.b2 #placeimg{flex:none;width:44px;height:44px;order:0}body #place.b2 .b2head{order:1;flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.1}#b2name{font-weight:400;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    'body #place.b2 img.kai{width:16px!important;height:16px!important;border:0!important;background:none!important;border-radius:0!important;flex:none}#b2kinds{display:flex;flex-wrap:wrap;gap:0 8px;font-size:14px}#b2kinds:empty{display:none}.b2k{display:inline-flex;align-items:center;gap:2px;white-space:nowrap}.b2k.p{color:#2f7a2a}.b2k.m{color:#b0301e}' +
    '#b2tile{order:2;flex:none;min-width:104px;max-width:46%;box-sizing:border-box;text-align:center;padding:2px 8px 3px;border:2px solid #9a7a4a;border-radius:7px;background:#f6ead0;color:#5a3a14;line-height:1.05}#b2tile[hidden]{display:none!important}#b2tile b{display:block;font-size:21px;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#b2tile small{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#b2tile.g{background:#d9f2c6;border-color:#3f8a3a;color:#1f5a1c}#b2tile.r{background:#f9d6cf;border-color:#b0301e;color:#8a1a10}' +
    'body #place.b2 #placehint{order:5;flex:1 1 100%!important;max-width:none!important;font-size:14px!important;line-height:1.22;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;margin:0;display:flex;flex-direction:column;gap:2px}' +
    '#placehint .b2l{display:block}#placehint .b2l.bad{background:#f9d6cf;border:2px solid #b0301e;color:#8a1a10;border-radius:6px;padding:2px 6px;text-align:center;font-size:15px}#placehint .b2l.good{color:#2f6a22}#placehint .b2l.warn{color:#9a4a0a}#placehint .b2l.kb{color:#7a5200}#placehint .b2l.m{font-size:13px;opacity:.85}' +
    'body #place.b2 button{order:6;min-height:48px!important;height:48px!important;box-sizing:border-box}body #place.b2 #rotb{flex:0 0 48px!important;width:48px!important;max-width:48px!important;min-width:48px!important;height:48px!important}body #place.b2 #lmorb{flex:0 0 auto!important;min-width:64px!important;padding:2px 10px!important}body #place.b2 #nob{flex:1 1 0!important;min-width:0}body #place.b2 #wegb{flex:0 0 auto!important;min-width:64px!important;padding:2px 10px!important;white-space:nowrap}body #place.b2 #wegb[hidden]{display:none!important}body #place.b2 #wegb.on{background:#e8c878!important;border-color:#8a5a1c!important;color:#3a2408!important}body #place.b2 #roadb{flex:1 1 100%!important}body #place.b2 #roadb[hidden]{display:none!important}body #place.b2 #okb{order:7;flex:1 1 100%!important}' +
    '@media (orientation:landscape) and (max-height:520px){body #place.b2{display:grid!important;grid-template-columns:40px minmax(0,1fr) auto 48px auto auto minmax(88px,.9fr);grid-auto-rows:auto;align-items:center!important;width:min(760px,calc(100vw - 16px))!important;max-width:min(760px,calc(100vw - 16px))!important;gap:4px 6px!important;padding:5px 8px 6px!important;bottom:calc(env(safe-area-inset-bottom) + 6px)!important}' +
    'body #place.b2 #placeimg{width:38px;height:38px;grid-column:1;grid-row:1}body #place.b2 .b2head{grid-column:2;grid-row:1}#b2tile{grid-column:3;grid-row:1;max-width:none}#b2name{font-size:16px}#b2tile b{font-size:18px}body #place.b2 #placehint{grid-column:1/4;grid-row:2;font-size:13px!important;align-self:start}' +
    'body #place.b2 #rotb{grid-column:4;grid-row:1}body #place.b2 #lmorb{grid-column:5;grid-row:1}body #place.b2 #wegb{grid-column:6;grid-row:1}body #place.b2 #nob{grid-column:7;grid-row:1}body #place.b2 #okb{grid-column:4/8;grid-row:2;align-self:start}body #place.b2 #roadb{grid-column:1/-1;grid-row:3}}' +
    '#kbwhy,#kbkombo>i{position:fixed;z-index:19;pointer-events:none;white-space:nowrap;font-style:normal;font-size:14px;line-height:1.1;padding:2px 7px;border-radius:5px;box-shadow:0 2px 0 rgba(40,20,0,.35)}#kbwhy{color:#8a1a10;background:#fde3dc;border:2px solid #b0301e}#kbwhy[hidden],#kbkombo[hidden]{display:none!important}#kbkombo>i{color:#5a3a00;background:#fff1c2;border:2px solid #c99a2a}';
    document.head.appendChild(st); }
}
}
// ---------- Planen statt Malen (r29): Steuerung je Objekt-Art ----------
// Linie (Straßen, Wege): Startpunkt antippen, vom Punkt aus ziehen = Strecke mit einer Ecke (Sims-Art). Tippen woanders = Endpunkt.
// Fläche (Felder, Teich, Blumen, Bäume): Startpunkt antippen, ziehen = Rechteck; Bäume füllen die Fläche locker.
// Wischen, das NICHT am Start-/Endpunkt beginnt, verschiebt die Karte. Gebaut wird erst mit „Bauen“. render.js bleibt unverändert (SIM.paint wird abgefangen).
(() => {
  const $ = id => document.getElementById(id), P = { start: null, cur: null, tiles: [] }, KEY = 'fogwick_planhint';
  const LINE = ['road_street', 'road_dirt', 'road_cross', 'road_remove', 'pond', 'water_fill', 'road_art' /* 32-WEG */], AREA = ['feld', 'flowers', 'baum', 'pine', 'bush']   /* 29-WASSER: Wasser zieht man wie eine Straße */, SPARSE = ['baum', 'pine', 'bush'];
  const flD = tp => { const d = window.SIM && SIM.BDEF && SIM.BDEF[tp]; return d && d.paintObj && (d.fl || d.flAb) ? d : null; };   // FLAECHE: Flächen-Werkzeuge (Park-Start 2×2 bleibt Bau-Schatten)
  const kind = tp => window.FWEG && FWEG.hat(tp) ? null /* 42-FLAECHE: Rechteck-Werkzeuge macht flaeche-weg.js */ : flD(tp) ? (flD(tp).flAb ? 'flab' : 'fl') : (LINE.includes(tp) || /^road_w_/.test(tp)) /* 32-WEG */ ? 'line' : AREA.includes(tp) ? 'area' : null;
  const en = () => document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
  const boot = () => { if (!window.SIM || !SIM.BDEF) return setTimeout(boot, 200); for (const k of ['flowers', 'baum', 'pine', 'bush']) if (SIM.BDEF[k]) SIM.BDEF[k].paintObj = 1; }; boot();   // Bäume/Blumen als Fläche ziehen
  const orig = SIM.paint;
  SIM.paint = function (tp, x, y, quiet) { if (tp === 'deko_ab' || (window.FWEG && FWEG.live && (FWEG.hat(tp) || FWEG.eing(tp)))) return false; /* 42-FLAECHE */ if (kind(tp) && P.live) return false; return orig.apply(this, arguments); };   // Ziehen auf der Karte malt nicht mehr direkt
  const ok = (tp, x, y) => { try { return SIM.canPaint(tp, x, y); } catch (e) { return false; } };
  const same = (tp, x, y) => { try { const d = SIM.BDEF[tp], k = SIM.ter(x, y); if (window.WEGE32 && WEGE32.anders(tp, x, y)) return false; /* 32-WEG: andere Weg-Art = umwandeln */ if (tp === 'water_fill') return k !== 2 && k !== 6 && k !== 7; if (tp === 'pond') return k === 2 || k === 6 || k === 7;   /* 29-WASSER */ return tp === 'road_remove' ? !SIM.isRoad(x, y) : !!d && (k === d.terr || (d.terr === 4 && (k === 5 || k === 6)) || (d.terr === 3 && (k === 7 || k === 4 || k === 5 || k === 6))); } catch (e) { return true; } };   // WEG: liegt schon (nicht rot)
  const kost = (tp, x, y) => { try { return SIM.paintCost ? SIM.paintCost(tp, x, y) : (SIM.BDEF[tp].cost || 0); } catch (e) { return 0; } };   // WEG: Brücke/Steg/Überbauen
  const roadEnd = t => { if (!t || SIM.isRoad(t[0], t[1])) return t; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = t[0] + a, y = t[1] + b; if (!SIM.isRoad(x, y)) continue; let n = 0; for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (SIM.isRoad(x + c, y + d)) n++; if (n <= 1) return [x, y]; } return t; };   // WEG: Start rastet am Straßen-Ende ein (1 Feld Fang)
  const hash = (x, y) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const safe0 = f => { try { return f(); } catch (e) { console.warn(e); return null; } };
  const selBox = () => { const w = SIM.MW; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const i of P.sel) { const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; };   /* 42-FLAECHE */
  function plan() { const a = P.start, b = P.cur || a, tp = window.G && G.tool; P.res = null; if (!a || !tp) return [];
    if (kind(tp) === 'fl' || kind(tp) === 'flab') { const c = [Math.max(a[0] - 39, Math.min(a[0] + 39, b[0])), Math.max(a[1] - 39, Math.min(a[1] + 39, b[1]))];   // FLAECHE: Vorschau aus FLAECHE.pruefen (n/max, rot abgeschnitten)
      if (kind(tp) === 'fl') { if (P.sel) { const q = selBox(); P.aus = null; const r = P.res = safe0(() => SIM.flMalen(flD(tp).fl, q[0], q[1], q[2], q[3], true, P.sel)); if (r) r.blockiert = r.blockiert.filter(z => P.sel.has(z[1] * SIM.MW + z[0])); return r ? r.felder : []; } /* 42-FLAECHE: Pinsel */ const r = P.res = safe0(() => SIM.flMalen(flD(tp).fl, a[0], a[1], c[0], c[1], true)); safe0(() => zugAus(tp, a, c, r)); /* MARKTZUG */ return r ? r.felder : []; }
      const id = P.flId || 0, o = []; for (let y = Math.min(a[1], c[1]); y <= Math.max(a[1], c[1]); y++) for (let x = Math.min(a[0], c[0]); x <= Math.max(a[0], c[0]); x++) { const v = SIM.flAt(x, y); if (v && (!id || v === id)) o.push([x, y]); }
      P.res = o.length ? safe0(() => SIM.flAbriss(a[0], a[1], c[0], c[1], { id, nurPruefen: 1 })) : null; return o; }
    const o = [], push = (x, y) => { if (!o.some(t => t[0] === x && t[1] === y) && ok(tp, x, y)) o.push([x, y]); };
    if (kind(tp) === 'line') { const dx = b[0] - a[0], dy = b[1] - a[1], hor = (Math.abs(dx) >= Math.abs(dy)) !== !!P.knick; let x = a[0], y = a[1], n = 0; P.redL = [];   // WEG: P.knick = erst quer / erst längs
      const pushL = (x, y) => { if (o.some(t => t[0] === x && t[1] === y)) return; if (ok(tp, x, y)) o.push([x, y]); else if (!same(tp, x, y)) P.redL.push([x, y]); };   // WEG: nicht baubare Stücke rot
      pushL(x, y); while ((x !== b[0] || y !== b[1]) && n++ < 80) { if (hor ? x !== b[0] : y === b[1]) x += Math.sign(b[0] - x); else y += Math.sign(b[1] - y); pushL(x, y); }
      P.knickT = dx && dy ? (hor ? [b[0], a[1]] : [a[0], b[1]]) : null; }
    else { const x0 = Math.min(a[0], b[0]), x1 = Math.min(Math.max(a[0], b[0]), x0 + 11), y0 = Math.min(a[1], b[1]), y1 = Math.min(Math.max(a[1], b[1]), y0 + 11);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!SPARSE.includes(tp) || (x === a[0] && y === a[1]) || hash(x, y) < 0.55) push(x, y); }
    return o; }
  // Bildschirm → Kachel (gleiche Rechnung wie render.js)
  const tileAt = (cx, cy) => { const v = G.view, bx = cx / v.SCALE + v.cam.x, by = cy / v.SCALE + v.cam.y, sx = bx - v.OX, sy = by - v.OY; return [Math.floor((sy + sx / 2) / 16), Math.floor((sy - sx / 2) / 16)]; };
  const near = (t, u) => u && Math.abs(t[0] - u[0]) <= 1 && Math.abs(t[1] - u[1]) <= 1;
  let g = null;
  addEventListener('pointerdown', e => { const tp = window.G && G.tool; if (!kind(tp) || (window.FWEG && FWEG.eing(tp)) /* 42-FLAECHE: Eingabe macht flaeche-weg.js */ || e.target.id !== 'game' || (e.button && e.button !== 0)) return;
    if (g && g.id !== e.pointerId) { g = null; return; }   // zweiter Finger: render.js zoomt/verschiebt
    P.live = true; const t = tileAt(e.clientX, e.clientY);
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, mode: P.start && near(t, P.cur) ? 'end' : P.start && near(t, P.start) ? 'start' : 'wait' };
    if (!localStorage.getItem(KEY)) { try { localStorage.setItem(KEY, '1'); } catch (er) { /* egal */ } window.ui && ui.toast(L('Tippe den Startpunkt – dann vom Punkt aus ziehen. Woanders wischen = Karte verschieben.', 'Tap the starting point – then drag from it. Swipe elsewhere = move the map.')); } }, true);
  addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g.x = e.clientX; g.y = e.clientY;
    if (g.mode === 'wait' && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 8) g.mode = 'pan';
    if (g.mode === 'pan') { const v = G.view, r = $('game').getBoundingClientRect(); v.cam.x -= dx * v.VW / r.width; v.cam.y -= dy * v.VH / r.height; return; }
    if (g.mode === 'end' || g.mode === 'start') { const t = tileAt(e.clientX, e.clientY); if (g.mode === 'end') P.cur = t; else { if (!P.cur) P.cur = P.start; P.start = t; } P.tiles = plan(); show(); } }, true);
  const up = e => { if (!g) { setTimeout(() => { if (!g) P.live = false; }, 0); return; } if (e.pointerId !== g.id) return; const m = g.mode; g = null; setTimeout(() => { P.live = false; }, 0);
    if (m === 'wait') { const t = tileAt(e.clientX, e.clientY), tp = G.tool; if (P.start && kind(tp) === 'line' && P.knickT && t[0] === P.knickT[0] && t[1] === P.knickT[1]) { P.knick = !P.knick; P.tiles = plan(); show(); return; }   // WEG: Tipp auf den Knick dreht die Ecke
      if (!P.start && kind(tp) === 'fl' && zugStart(tp, t)) { /* MARKTZUG: erster Tipp = ganze erlaubte Größe bzw. vorhandene Fläche mit Griffen */ }
      else if (!P.start) { const s0 = kind(tp) === 'line' && /^road_/.test(tp) && tp !== 'road_remove' ? roadEnd(t) : t; P.start = s0; P.cur = s0; P.knick = false; } else P.cur = t; P.tiles = plan(); show(); if (tp === 'water_fill') schutzToast(); } };   /* 29-WASSER: kein Einrasten am Straßen-Ende, Hinweis bei geschütztem Wasser */
  let schutzK = '';
  function schutzToast() { let k = ''; for (const [x, y] of P.redL || []) { k = safe0(() => SIM.wasserSchutz(x, y)) || ''; if (k) break; } if (k && k + P.start !== schutzK) { schutzK = k + P.start; window.ui && ui.toast(t(k)); } }   // 29-WASSER
  addEventListener('pointerup', up, true); addEventListener('pointercancel', e => { if (g && e.pointerId === g.id) { g = null; P.live = false; } }, true);
  const pv = document.createElement('div'); pv.id = 'kfldpv'; pv.hidden = true; document.body.appendChild(pv);
  // 29-RASTER: geplante Felder als Rauten-Raster mit kräftigem Umriss (statt Punkt je Feld). Eine Leinwand; neu gezeichnet nur bei anderer Kamera/Größe/Felderliste.
  const RAS = { cv: document.createElement('canvas'), gs: '', m: '' }; RAS.cx = RAS.cv.getContext('2d');
  const rasPat = () => { if (RAS.pat) return RAS.pat; const k = document.createElement('canvas'); k.width = k.height = 8; const q = k.getContext('2d'); q.fillStyle = 'rgba(249,214,207,.42)'; q.fillRect(0, 0, 8, 8); q.strokeStyle = 'rgba(232,85,63,.62)'; q.lineWidth = 3; q.beginPath(); for (let i = -8; i <= 16; i += 8) { q.moveTo(i, 8); q.lineTo(i + 8, 0); } q.stroke(); return (RAS.pat = RAS.cx.createPattern(k, 'repeat')); };
  const RPAL = { blo: ['rgba(250,240,220,.30)', '90,70,50', '#6a5a48', '#efe4d0'], fl: ['rgba(155,224,106,.30)', '31,90,28', '#1f5a1c', '#c9f59a'], line: ['rgba(255,226,138,.40)', '120,78,14', '#6b4a12', '#ffe9a6'], rm: ['rgba(240,138,122,.38)', '138,42,26', '#7a1a10', '#ffc9bd'], red: [null, '138,26,16', '#8a1a10', '#ff9c8a'] };
  function rasDraw() { const cv = RAS.cv, c = RAS.cx; if (!c || !G.clientOf) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), PX = Math.round(innerWidth / 4), PY = Math.round(innerHeight / 4), W = Math.round((innerWidth + 2 * PX) * dpr), H = Math.round((innerHeight + 2 * PY) * dpr);   /* 31-PERF4: Rand PX/PY je Seite */
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; RAS.m = ''; cv.style.cssText = 'left:' + (-PX) + 'px;top:' + (-PY) + 'px;width:' + (innerWidth + 2 * PX) + 'px;height:' + (innerHeight + 2 * PY) + 'px'; }
    const o = G.clientOf(0, 0, 0), ax = G.clientOf(16, 0, 0), ay = G.clientOf(0, 16, 0), A = [ax[0] - o[0], ax[1] - o[1]], B = [ay[0] - o[0], ay[1] - o[1]];
    const m = W + ',' + H + ',' + A[0].toFixed(3) + ',' + A[1].toFixed(3) + ',' + RAS.gs.length;   /* 31-PERF4: ohne Lage – reines Schwenken verschiebt nur */
    if (m === RAS.m && RAS.o0) { const dx = o[0] - RAS.o0[0], dy = o[1] - RAS.o0[1]; if (Math.abs(dx) < PX * 0.9 && Math.abs(dy) < PY * 0.9) { const tf = dx || dy ? 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px)' : ''; if (cv.style.transform !== tf) cv.style.transform = tf; return; } }
    RAS.m = m; RAS.o0 = o; cv.style.transform = '';
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
    const S = (x, y) => [(o[0] + PX + x * A[0] + y * B[0]) * dpr, (o[1] + PY + x * A[1] + y * B[1]) * dpr], cls = pv.className, tw = Math.hypot(A[0], A[1]) * 1.41;   // tw ≈ Rautenbreite in px
    const gA = Math.max(0.15, Math.min(1, (tw - 8) / 18)), mg = 40 * dpr;   // weit herausgezoomt: Raster leiser
    const sets = [[P.blo || [], RPAL.blo], [P.red || [], RPAL.red], [P.tiles || [], cls.includes('rm') ? RPAL.rm : cls.includes('line') ? RPAL.line : RPAL.fl]], edges = [];
    for (const [list, pal] of sets) { if (!list.length) { edges.push(null); continue; } const has = new Set(list.map(q => q[0] + ',' + q[1])), body = new Path2D(), rim = new Path2D();
      for (const [x, y] of list) { const p0 = S(x, y), p1 = S(x + 1, y), p2 = S(x + 1, y + 1), p3 = S(x, y + 1);
        if (Math.max(p0[0], p1[0], p2[0], p3[0]) < -mg || Math.min(p0[0], p1[0], p2[0], p3[0]) > W + mg || Math.max(p0[1], p1[1], p2[1], p3[1]) < -mg || Math.min(p0[1], p1[1], p2[1], p3[1]) > H + mg) continue;
        body.moveTo(p0[0], p0[1]); body.lineTo(p1[0], p1[1]); body.lineTo(p2[0], p2[1]); body.lineTo(p3[0], p3[1]); body.closePath();
        const sg = (u, v) => { rim.moveTo(u[0], u[1]); rim.lineTo(v[0], v[1]); };
        if (!has.has(x + ',' + (y - 1))) sg(p0, p1); if (!has.has((x + 1) + ',' + y)) sg(p1, p2); if (!has.has(x + ',' + (y + 1))) sg(p2, p3); if (!has.has((x - 1) + ',' + y)) sg(p3, p0); }
      c.fillStyle = pal[0] || rasPat(); c.fill(body); c.lineWidth = dpr; c.strokeStyle = 'rgba(' + pal[1] + ',' + (0.42 * gA).toFixed(3) + ')'; c.stroke(body); edges.push([rim, pal]); }
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const e of edges) { if (!e) continue; c.strokeStyle = e[1][2]; c.lineWidth = 5 * dpr; c.stroke(e[0]); c.strokeStyle = e[1][3]; c.lineWidth = 2 * dpr; c.stroke(e[0]); } }
  const st = document.createElement('style'); st.textContent = '#kfldpv{position:fixed;inset:0;pointer-events:none;z-index:15}#kfldpv[hidden]{display:none}#kfldpv i{position:absolute;width:22px;height:12px;margin:-6px 0 0 -11px;border-radius:50%;background:#9be06a;box-shadow:0 0 0 2px #2f6a2a;opacity:.9}#kfldpv.line i{background:#ffe28a;box-shadow:0 0 0 2px #8a5a12}#kfldpv.rm i{background:#f08a7a;box-shadow:0 0 0 2px #8a2a1a}#kfldpv i.s,#kfldpv i.e{width:30px;height:16px;margin:-8px 0 0 -15px;background:#ffd84a;box-shadow:0 0 0 3px #6b4a12}#kfldpv i.rx{background:repeating-linear-gradient(45deg,#e8553f 0 3px,#f9d6cf 3px 6px);box-shadow:0 0 0 2px #8a1a10}#kfldpv b.cnt{position:absolute;z-index:2;transform:translateX(-50%);padding:1px 8px;font-weight:400;font-size:17px;color:#1f5a1c;background:#eaf7dc;border:2px solid #3f8a3a;border-radius:7px;white-space:nowrap}#kfldpv b.cnt.voll{color:#8a1a10;background:#fde3dc;border-color:#b0301e}#fldok[hidden],#flaus[hidden]{display:none}#flaus{padding-left:6px;padding-right:6px;letter-spacing:-.02em}#kfldpv canvas{position:absolute;left:0;top:0;width:100%;height:100%}'; document.head.appendChild(st);   // 29-RASTER: Raster-Leinwand
  // MARKTZUG: erster Tipp mit Flächen-Werkzeug → gleich die ganze erlaubte Größe vorschlagen (Griffe zum Anpassen); Tipp auf eigene Fläche → Griffe an ihren Ecken (Erweitern ohne Umweg)
  const flBox = id => { const f = window.FLAECHE && FLAECHE.get(id); return f ? [[f.box[0], f.box[1]], [f.box[2], f.box[3]]] : null; };
  function zugGreifen(id) { const bx = flBox(id); if (!bx) return false; P.start = bx[0]; P.cur = bx[1]; P.knick = false; P.tiles = plan(); show(); return true; }
  function zugStart(tp, t) { const F = window.FLAECHE, typ = flD(tp).fl; if (!F || !typ) return false; const v = SIM.flAt(t[0], t[1]), f = v && F.get(v);
    if (f) { if (f.typ !== typ) return false; const bx = flBox(v); P.start = bx[0]; P.cur = bx[1]; P.knick = false; return true; }
    const d = F.FLDEF[typ], mb = Math.max(1, d.minBreite || 1), kf = d.kostenFeld || 1, gold = Math.max(0, G.S.gold);
    let mx = typ === 'park' ? 4 : d.max[0]; mx = Math.max(mb * mb, Math.min(mx, Math.floor(gold / kf)));
    let dim = null; for (let w = mb; w * mb <= mx; w++) { const h = Math.floor(mx / w); if (h < mb) continue; const q = [w, h]; if (!dim || w * h > dim[0] * dim[1] || (w * h === dim[0] * dim[1] && Math.abs(w - h) < Math.abs(dim[0] - dim[1]))) dim = q; }
    if (!dim) return false; let best = null;
    for (const [w, h] of dim[0] === dim[1] ? [dim] : [[Math.min(...dim), Math.max(...dim)], [Math.max(...dim), Math.min(...dim)]]) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const c = [t[0] + sx * (w - 1), t[1] + sy * (h - 1)], r = safe0(() => F.pruefen(typ, t[0], t[1], c[0], c[1], { frei: SIM.flFrei, budget: gold })); if (!r) continue;
      const sc = r.erlaubt * 100 - r.ab.length - r.schmal.length - r.zuTeuer.length - r.blockiert.length; if (!best || sc > best.sc) best = { sc, c, n: r.erlaubt }; }
    if (!best || !best.n) return false; P.start = t; P.cur = best.c; P.knick = false; return true; }
  // MARKTZUG: Grenze der Stufe beim Ziehen – wie viele Felder ein Ausbau sofort bringen würde (P.aus), „Ausbauen + bauen“ in einem Zug
  function zugAus(tp, a, c, R) { P.aus = null; if (window.FELD32) { P.aus = FELD32.plan(flD(tp).fl, a, c, R); return; } /* 32-FELD: mehrere Stufen + Hof */ if (!R || !R.ab.length || !window.FLAECHE) return; const typ = flD(tp).fl, d = FLAECHE.FLDEF[typ], lv = R.glv || 1; if (lv >= 4) return;
    if (!(window.KREATIV && KREATIV.an) /* 48-FEHLER */ && (typ === 'sport' || typ === 'eis') && lv >= 2 && (+(G.S.flags && G.S.flags.kapitel) || 1) < lv) return;
    const ids = (R.gids || []).slice().sort((p, q) => FLAECHE.get(q).lv - FLAECHE.get(p).lv), id = ids[0] || 0;
    const ak = id ? FLAECHE.ausbauKosten(id) : Math.round(d.lvKosten[0] * Math.max(1, Math.sqrt(Math.min(R.n, d.max[0]) / d.wirk.nRef))); if (ak == null) return;
    const R2 = safe0(() => FLAECHE.pruefen(typ, a[0], a[1], c[0], c[1], { frei: SIM.flFrei, budget: Math.max(0, G.S.gold - ak), lvPlus: 1 })); if (!R2 || R2.erlaubt <= R.erlaubt) return;
    P.aus = { id, ak, R2, plus: R2.erlaubt - R.erlaubt, lv2: Math.min(4, lv + 1), kosten: ak + R2.kosten }; }
  function commitAus() { const A = P.aus, tp = G.tool; if (!A || kind(tp) !== 'fl' || !P.start) return; const typ = flD(tp).fl, a = P.start, b = P.cur || a, c = [Math.max(a[0] - 39, Math.min(a[0] + 39, b[0])), Math.max(a[1] - 39, Math.min(a[1] + 39, b[1]))];
    if (A.f32) { const r = safe0(() => FELD32.run(A, typ, a, c)); if (!r) return; P.aus = null; if (!(r.id && zugGreifen(r.id))) { P.start = null; P.cur = null; P.tiles = []; P.res = null; show(); } window.ui && ui.update(); return; }   // 32-FELD
    if (G.S.gold < A.kosten) return window.ui && ui.toast(t('s_no_geldX', { g: Math.ceil(A.kosten - G.S.gold) }));
    let id = A.id; if (!id) { const r = safe0(() => SIM.flMalen(typ, a[0], a[1], c[0], c[1])); if (!r || !r.ids || !r.ids.length) return; id = r.ids[0]; }
    if (safe0(() => SIM.flAusbau(id))) safe0(() => SIM.flMalen(typ, a[0], a[1], c[0], c[1]));
    const nid = SIM.flAt(a[0], a[1]) || id, f = FLAECHE.get(nid) || FLAECHE.get(id); if (f) window.ui && ui.toast(L('{b} auf Stufe {l}: {n}/{m} Felder', '{b} now level {l}: {n}/{m} tiles').replace('{b}', SIM.flName(f.typ)).replace('{l}', f.lv).replace('{n}', f.n).replace('{m}', FLAECHE.maxOf(f.id || nid)), true);
    P.aus = null; if (!(f && zugGreifen(f.id || nid))) { P.start = null; P.cur = null; P.tiles = []; P.res = null; show(); } window.ui && ui.update(); }
  function commit() { const tp = G.tool;
    if (kind(tp) === 'fl' || kind(tp) === 'flab') { const a = P.start, b = P.cur || a; if (!a) return; const c = [Math.max(a[0] - 39, Math.min(a[0] + 39, b[0])), Math.max(a[1] - 39, Math.min(a[1] + 39, b[1]))];   // FLAECHE
      const r = kind(tp) === 'fl' && P.sel ? safe0(() => { const q = selBox(), z = P.sel; P.sel = null; return SIM.flMalen(flD(tp).fl, q[0], q[1], q[2], q[3], false, z); }) /* 42-FLAECHE */ : kind(tp) === 'fl' ? safe0(() => SIM.flMalen(flD(tp).fl, a[0], a[1], c[0], c[1])) : safe0(() => SIM.flAbriss(a[0], a[1], c[0], c[1], { id: P.flId || 0 }));
      if (r && kind(tp) === 'fl' && r.ids && r.ids.length) { const f = FLAECHE.get(r.ids[0]); window.ui && ui.toast(L('{b}: {n}/{m} Felder', '{b}: {n}/{m} tiles').replace('{b}', SIM.flName(f.typ)).replace('{n}', f.n).replace('{m}', FLAECHE.maxOf(r.ids[0])), true); }
      else if (r && kind(tp) === 'flab' && r.felder) window.ui && ui.toast(L('{n} Felder abgerissen · +{g}\u00a0G', '{n} tiles removed · +{g}\u00a0G').replace('{n}', r.felder + (r.mitEntfernt || 0)).replace('{g}', r.erstattung || 0), true);
      if (r && kind(tp) === 'fl' && r.ids && r.ids.length && zugGreifen(r.ids[0])) { window.ui && ui.update(); return; }   // MARKTZUG: Griffe bleiben an der neuen Fläche → gleich weiterziehen
      P.start = null; P.cur = null; P.tiles = []; P.res = null; show(); window.ui && ui.update(); if (kind(tp) === 'flab') { P.flId = 0; G.setTool && G.setTool(null); } return; }
    if (tp === 'road_remove' && ui.roadWarn && !commit.ok) { const tl = P.tiles.slice(); return ui.roadWarn(tl, () => { commit.ok = 1; P.tiles = tl; G.setTool && G.setTool('road_remove'); commit(); commit.ok = 0; G.setTool && G.setTool(null); }); } let n = 0; for (const [x, y] of P.tiles) { if (G.S.gold < kost(tp, x, y)) break; if (orig.call(SIM, tp, x, y, true)) n++; } if (n) SIM.sfx && SIM.sfx('tick'); P.knick = false; P.start = null;   /* WEG */ P.cur = null; P.tiles = []; show(); window.ui && ui.update(); }
  function show() { const G = window.G, tool = G && G.tool; let b = $('fldok');
    if (!b && $('tbdone')) { b = document.createElement('button'); b.id = 'fldok'; b.className = 'pri'; b.type = 'button'; $('tbdone').before(b); b.onclick = e => { e.stopPropagation(); commit(); }; }
    if (!kind(tool)) { P.start = null; P.cur = null; P.tiles = []; } if (!P.start) P.sel = null;   /* 42-FLAECHE */
    const on = !!kind(tool) && P.tiles.length > 0;
    { let ba = $('flaus'); if (!ba && b) { ba = document.createElement('button'); ba.id = 'flaus'; ba.className = 'pri'; ba.type = 'button'; b.after(ba); ba.onclick = e => { e.stopPropagation(); commitAus(); }; }   // MARKTZUG: Ausbauen + bauen in einem Zug
      const A = kind(tool) === 'fl' && P.start ? P.aus : null; if (ba && A && A.f32) FELD32.knopf(ba, A); else if (ba && !A && window.FELD32) { ba.hidden = true; } else if (ba) { /* 32-FELD */ ba.hidden = !A; if (A) { ba.textContent = L('Stufe {l} + bauen · {g}\u00a0G', 'Level {l} + build · {g}\u00a0G').replace('{l}', A.lv2).replace('{g}', String(A.kosten).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.')); ba.disabled = G.S.gold < A.kosten; } } }
    const fk = kind(tool), R = (fk === 'fl' || fk === 'flab') ? P.res : null, red = fk === 'fl' && R ? R.ab.concat(R.schmal, R.zuTeuer) : fk === 'flab' && R && R.mit ? R.mit : fk === 'line' && P.start ? (P.redL || []) : [];   // FLAECHE · WEG: rote Strecken-Stücke
    if (b) { b.hidden = !on; if (on) { const c = fk === 'fl' && R ? R.kosten : fk === 'line' ? P.tiles.reduce((a, q) => a + kost(tool, q[0], q[1]), 0) : P.tiles.length * (G.BDEF[tool].cost || 0);   // WEG
      b.textContent = fk === 'flab' ? L('Abreißen', 'Remove') + ' (' + (P.tiles.length + red.length) + ')' : fk === 'fl' && R ? (P.aus && P.aus.f32 && P.aus.zeig ? FELD32.bauText(R) /* 32-FELD */ : L('Bauen', 'Build') + ' (' + R.text + ' · ' + c + '\u00a0G)') : (tool === 'road_remove' ? L('Entfernen', 'Remove') : tool === 'water_fill' ? t('s_wk_fillBtn') : tool === 'pond' ? L('Graben', 'Dig') : L('Bauen', 'Build'))   /* 29-WASSER */ + ' (' + P.tiles.length + ' · ' + c + '\u00a0G)'; b.disabled = fk !== 'flab' && G.S.gold < c; } }
    { const h = $('tbhint'); if (h && (fk === 'fl' || fk === 'flab')) h.textContent = flHint(tool, R); else if (h && kind(tool)) h.textContent = !P.start ? (kind(tool) === 'line' ? t('w_h_start') : L('Startpunkt antippen', 'Tap the starting point')) : kind(tool) === 'line' ? lineHint(tool) : L('Vom gelben Punkt ziehen = Fläche', 'Drag from the yellow dot = area'); }
    const on2 = on || (!!R && red.length > 0 && !!P.start) || (fk === 'line' && !!P.start) || (fk === 'fl' && !!P.start);   /* MARKTZUG: Griffe auch ohne neue Felder (fertige Fläche) */   /* WEGKARTE: gelber Startpunkt auch auf schon gebautem Weg */   // FLAECHE: auch nur rote (abgeschnittene) Felder zeigen
    pv.hidden = !on2; pv.className = kind(tool) === 'line' ? (tool === 'road_remove' || tool === 'water_fill' ? 'line rm' : 'line')   /* 29-WASSER */ : fk === 'flab' ? 'line rm' : '';
    P.red = on2 ? red : []; P.blo = on2 && fk === 'fl' && R ? R.blockiert : []; P.cnt = fk === 'fl' && R ? (window.FWEG ? FWEG.schild(R, flD(tool).fl) : R.text) + (P.aus && P.aus.f32 ? P.aus.cnt /* 32-FELD */ : P.aus ? L(' · +{n} mit Stufe {l}', ' · +{n} at level {l}').replace('{n}', P.aus.plus).replace('{l}', P.aus.lv2) : '') : '';   // MARKTZUG: Grenze am Griff
    if (on2) { const vo = P.cnt && R && (R.voll || R.schmal.length || R.zuTeuer.length) ? 1 : 0, sig = P.cnt + '|' + vo; if (pv.children[0] !== RAS.cv || pv._sig !== sig) { pv._sig = sig; pv.innerHTML = '<i class="s"></i><i class="e"></i>' + (P.cnt ? '<b class="cnt' + (vo ? ' voll' : '') + '">' + P.cnt + '</b>' : ''); pv.prepend(RAS.cv); }   // 29-RASTER: nur Griffe + Zähler als DOM, Felder auf der Leinwand
      const gs = pv.className + '|' + P.tiles.join(';') + '|' + P.red.join(';') + '|' + (P.blo || []).join(';'); if (gs !== RAS.gs) { RAS.gs = gs; RAS.m = ''; } } pos(); }
  // WEG: Hinweis-Zeile beim Weg-Werkzeug: „fällt 3 Bäume · neue Kreuzung · verbindet 2 Häuser“
  function lineHint(tool) { if (tool === 'water_fill' && P.redL && P.redL.length) return t('s_wf_rot');   /* 29-WASSER */ if (tool === 'road_remove' || tool === 'water_fill' || !P.tiles.length) return (P.redL && P.redL.length ? t('w_h_rot') + ' · ' : '') + t('w_h_zieh');
    const a = [], set = new Set(P.tiles.map(q => q[1] * 4096 + q[0])), on = (x, y) => set.has(y * 4096 + x);
    let bm = 0, br = 0, st = 0; for (const [x, y] of P.tiles) { bm += safe0(() => SIM.treesAt ? SIM.treesAt(x, y) : 0) || 0; const k = SIM.ter(x, y); if (k === 2) (tool === 'road_street' ? br++ : st++); }
    if (bm) a.push(bm === 1 ? t('w_h_baum1') : t('w_h_baeume', { n: bm })); if (br) a.push(t('w_h_bruecke', { n: br })); if (st) a.push(t('w_h_steg', { n: st }));
    if (tool === 'road_street') { const S4 = (x, y) => on(x, y) || SIM.istStr(SIM.ter(x, y)); let kz = false; for (const [x, y] of P.tiles.concat(P.tiles.flatMap(q => [[q[0] + 1, q[1]], [q[0] - 1, q[1]], [q[0], q[1] + 1], [q[0], q[1] - 1]]))) { if (!S4(x, y)) continue; let n = 0; for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (S4(x + c, y + d)) n++; if (n >= 3 && !(window.VERKEHR && VERKEHR.istKreuzung && VERKEHR.istKreuzung(x, y))) { kz = true; break; } } if (kz) a.push(t('w_h_kreuz')); }
    let hs = 0; for (const b of G.S.b) { if (!(b.ohneWeg || b.keinWeg)) continue; const wf = safe0(() => SIM.wegFelder(b)); /* 49-FIRMA */ if (wf && wf.some(q => on(q[0], q[1]))) hs++; } if (hs) a.push(hs === 1 ? t('w_h_haus1') : t('w_h_haeuser', { n: hs }));
    if (P.redL && P.redL.length) a.push(t('w_h_rot')); return a.length ? a.join(' · ') : t('w_h_zieh'); }
  function flHint(tool, R) { const d = flD(tool); if (!P.start) return d.flAb ? L('Ecke antippen – dann zur anderen Ecke ziehen', 'Tap a corner – then drag to the other corner') : window.FWEG ? FWEG.hinweis(tool) : '';   // MARKTZUG
    if (d.flAb) return R && R.mitEntfernt ? L('{n} schmale Reste gehen mit (mind. 2 Felder breit)', '{n} narrow leftovers go too (min. 2 tiles wide)').replace('{n}', R.mitEntfernt) : L('Rot = wird abgerissen · halbe Kosten zurück', 'Red = removed · half the cost back');
    if (!R) return ''; const nm = SIM.flName(d.fl), w = P.aus && P.aus.f32 && (P.aus.hint || R.hinweis === 'ausbauen') ? P.aus.hint /* 32-FELD */ : R.hinweis === 'ausbauen' ? (P.aus ? L(' · Rot: +{n} Felder ab Stufe {l} (Ausbau {g}\u00a0G)', ' · Red: +{n} tiles from level {l} (upgrade {g}\u00a0G)').replace('{n}', P.aus.plus).replace('{l}', P.aus.lv2).replace('{g}', P.aus.ak) : (R.glv || 1) >= 4 ? L(' · Rot: größer geht nicht', ' · Red: maximum size') : L(' · Rot: Ausbauen für mehr Fläche', ' · Red: upgrade for more space')) : R.hinweis === 'mindestbreite' ? L(' · Rot: mind. {b} Felder breit', ' · Red: at least {b} tiles wide').replace(/\{b\}/g, FLAECHE.FLDEF[d.fl].minBreite || 2) : R.hinweis === 'geld' ? L(' · Rot: zu wenig Geld', ' · Red: not enough money') : R.blockiert.length && !R.erlaubt && !R.schon ? L(' · hier ist kein Platz', ' · no room here') : !R.erlaubt ? L(' · Griff ziehen = erweitern', ' · drag a handle to expand') : ''   /* MARKTZUG */;
    const f0 = FLAECHE.get(SIM.flAt(P.start[0], P.start[1])), up = FLAECHE.FLDEF[d.fl].upFeld[(f0 && f0.typ === d.fl ? f0.lv : 1) - 1] * R.erlaubt; return nm + ': ' + R.text + L(' Felder', ' tiles') + (Math.round(up) && !(window.KREATIV && KREATIV.an && !KREATIV.geld /* 66-GELD */) /* 48-FEHLER: kein „+0 G“, nichts im Kreativmodus */ ? ' · ' + L('Unterhalt', 'upkeep') + ' +' + Math.round(up) + '\u00a0G/' + L('Monat', 'month') : '') + w; }
  function pos() { if (pv.hidden || !window.G || !G.clientOf) return; rasDraw();   // 29-RASTER: [0] = Leinwand; erst alles messen, dann schreiben (kein Layout-Zwang je Griff)
    const cp = t => { const p = G.clientOf(t[0] * 16 + 8, t[1] * 16 + 8, 0); return [Math.round(p[0]), Math.round(p[1])]; }, e = P.cur || P.start, c = P.cnt ? pv.lastElementChild : null, w = [];
    if (P.start) { const ps = cp(P.start), pe = cp(e); w.push([pv.children[1], ps[0], ps[1]], [pv.children[2], pe[0], pe[1]]); if (c && c.classList.contains('cnt')) { const X = Math.max(120, Math.min(innerWidth - 120, pe[0])); w.push([c, X, Math.max(X < 320 ? 136 : 62, pe[1] - 30)]); } }   // FLAECHE: Zähler „23/25“ am Griff
    for (const [d, x, y] of w) { if (!d || (d._x === x && d._y === y)) continue; d._x = x; d._y = y; d.style.left = x + 'px'; d.style.top = y + 'px'; } }
  const loop = () => { if (window.G && G.tool !== undefined) { if (!kind(G.tool) && (P.start || !pv.hidden)) show(); else if (kind(G.tool)) pos(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  setInterval(() => { if (window.G && kind(G.tool)) { P.tiles = P.start ? plan() : []; show(); } }, 500);
  const fw = () => window.FWEG && FWEG.hat(window.G && G.tool) ? FWEG : null;   /* 42-FLAECHE */
  window.PLAN = { get tiles() { const f = fw(); return f ? f.tiles : P.tiles; }, get start() { const f = fw(); return f ? f.start : P.start; }, get res() { return P.res; }, commit() { const f = fw(); return f ? f.commit() : commit(); }, kind, griff: (t, genau) => { const nah = genau ? (p, q) => q && p[0] === q[0] && p[1] === q[1] : near; return P.sel || !P.start ? null : nah(t, P.cur) ? 'end' : nah(t, P.start) ? 'start' : null; }, ziehen(a, b, sel) { P.start = a; P.cur = b || a; P.sel = sel || null; P.knick = false; P.tiles = plan(); show(); }, get cur() { return P.cur; }, get sel() { return P.sel; }, tipp(t) { const tp = G.tool; if (!P.start && zugStart(tp, t)) { /* Vorschlag */ } else if (!P.start) { P.start = t; P.cur = t; } else P.cur = t; P.tiles = plan(); show(); }, leer() { P.sel = null; P.start = null; P.cur = null; P.tiles = []; P.res = null; show(); }, set flId(v) { P.flId = v || 0; if (window.FWEG) FWEG.flId = v; }, set(a, b) { const f = fw(); if (f) return f.set(a, b); P.sel = null; P.start = a; P.cur = b || a; P.tiles = plan(); show(); }, greif: id => zugGreifen(id), get aus() { return P.aus; }, commitAus };   // MARKTZUG: greif(id) = Griffe an eine Fläche   // FLAECHE: set() für Tests/Flächen-Fenster
})();

// ---------- Bezahlen überall gleich: zu teure Knöpfe grau + „Es fehlen X G“ (live), Tipp darauf = Hinweis mit Ziel-Rechner ----------
(() => {
  const $ = id => document.getElementById(id), G = () => window.G, esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const rate = () => { try { return SIM.dayRate(); } catch (e) { return 0; } };
  // Ziel-Rechner: Spielstunden/Minuten bei 1× bis „g“ G erreicht sind (1 Spieltag = 24 Spielstunden = 5 Min. bei 1×)
  // Ziel-Rechner in Echtzeit beim aktuellen Tempo: „900 G in ca. 2 Min 30 s“
  const sec = () => { try { return SIM.secRate(); } catch (e) { return 0; } };
  const eta = g => { const miss = Math.ceil(g - G().S.gold), r = sec(); if (miss <= 0) return { miss: 0 }; if (r <= 0) return { miss, s: null }; return { miss, s: miss / r }; };
  window.FEHLT = eta;
  const dur = x => { x = Math.max(1, Math.round(x)); const en = LANG === 'en'; if (x < 60) return x + '\u00a0s'; if (x < 3600) { const m = Math.floor(x / 60), r = x % 60; return m + '\u00a0' + (en ? 'min' : 'Min') + (r && m < 10 ? ' ' + r + '\u00a0s' : ''); } const h = Math.floor(x / 3600), m = Math.round(x % 3600 / 60); return h + '\u00a0' + (en ? 'h' : 'Std') + (m ? ' ' + m + '\u00a0' + (en ? 'min' : 'Min') : ''); };
  const etaTxt = e => e.s == null ? t('s_eta_nie') : t('s_eta', { t: dur(e.s), x: Math.max(1, G().S.speed || 1) });
  const fN = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, LANG === 'en' ? ',' : '.');
  const upd = () => { if (!G() || !G().S) return; const gold = G().S.gold; for (const b of document.querySelectorAll('[data-cost]')) { const c = +b.dataset.cost, poor = gold < c; b.classList.toggle('kpoor', poor); if (poor) { const m = t('s_fehlt', { g: fN(Math.ceil(c - gold)) }); if (b.dataset.miss !== m) b.dataset.miss = m; } } };
  setInterval(upd, 400); new MutationObserver(() => upd()).observe(document.body, { childList: true, subtree: true });
  addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cost].kpoor'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); const x = eta(+b.dataset.cost); window.ui && ui.toast(t('s_fehlt', { g: fN(x.miss) }) + ' – ' + etaTxt(x)); }, true);
  const st = document.createElement('style'); st.textContent = '.kpoor{filter:grayscale(.75);opacity:.8;position:relative}.kpoor::after{content:attr(data-miss);display:block;font-size:12px;line-height:1.1;color:#c0392b;font-weight:400;filter:none}' +
    '#kgeld{display:flex;flex-direction:column;gap:6px}#kgeld .kg-big{margin-right:50px}#kgeld .kg-big{display:grid;grid-template-columns:1fr 1fr;gap:6px}#kgeld .kg-big div{padding:6px 10px;border:2px solid #c9a46a;border-radius:8px;background:#fffaf0;display:flex;flex-direction:column}#kgeld .kg-big span{font-size:14px;opacity:.8}#kgeld .kg-big b{font-size:26px;font-weight:400}#kgeld .p{color:#2f7a2a}#kgeld .m{color:#c0392b}' +
    '#kgeld .kg-rows{display:grid;grid-template-columns:1fr auto auto auto;gap:2px 14px;font-size:15px}#kgeld .kg-rows b{font-weight:400;text-align:right}#kgeld .kg-rows .h{opacity:.7;font-size:13px}#kgeld .kg-ziel{padding:6px 10px;border:2px dashed #8a5a2b;border-radius:8px;background:#fff6dc;font-size:16px}#kgeld .kg-ziel b{font-size:20px;font-weight:400}' +
    '@media (orientation:landscape) and (max-height:500px){#kgeld .kg-rows{margin-top:44px}#kgeld{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}#kgeld .kg-ziel{grid-column:1/3}#kgeld .kg-big b{font-size:22px}}';
  document.head.appendChild(st);
  // Geld-Fenster (Tipp auf die Münzen): pro Tag und pro Spielstunde, nach Art, Saldo, Ziel-Rechner
  const ART = { s_l_grund: 'in', s_l_pacht: 'in', s_l_betrieb: 'in', s_l_foerder: 'in', s_l_unterhalt: 'out', s_l_lohn: 'out' };
  ui.geld = () => { const g = G(), S = g.S, R = SIM.rateT(), sp = Math.max(1, S.speed || 1), perS = v => v * sp / (window.SIM && SIM.DAY_SEC || 300);
    const inc = { s_l_grund: R.rent, s_l_lohnst: R.lohn, s_l_betrieb: R.biz, s_l_firma: R.firma, s_l_pacht: R.pacht, s_l_verkauf: R.sale, s_l_zins: R.zins, s_l_foerder: R.foer }, out = { s_l_unterhalt: R.up, s_l_rate: R.kredit }, net = SIM.dayRate();
    const loc = LANG === 'en' ? 'en' : 'de-AT', fmt = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, LANG === 'en' ? ',' : '.'), f1 = v => v.toLocaleString(loc, { minimumFractionDigits: Math.abs(v) < 0.095 && v ? 2 : 1, maximumFractionDigits: Math.abs(v) < 0.095 && v ? 2 : 1 }), sg = v => (v >= 0 ? '+' : '−') + fmt(Math.abs(v)), sg1 = v => (v >= 0 ? '+' : '−') + f1(Math.abs(v));
    let goal = null; try { const W = (g.wishBoard || []).filter(r => !r.locked && r.cost > S.gold).sort((a, b) => a.cost - b.cost)[0]; if (W) goal = { name: W.name, cost: W.cost }; } catch (e) { }
    if (!goal) { const c = Object.keys(g.BDEF).map(k => g.BDEF[k]).filter(d => !d.paint && !d.decor && !d.fixed && !d.hidden && !d.altBau && d.cost > S.gold && !(window.SIM && SIM.reqLock(d.id)) && (d.tier || 0) <= S.stage).sort((a, b) => a.cost - b.cost)[0]; if (c) goal = { name: c.name, cost: c.cost }; }
    if (ui.geldZiel) goal = ui.geldZiel;
    const e = goal ? eta(goal.cost) : null;
    const rows = (o, cls) => Object.keys(o).filter(k => Math.abs(o[k]) >= 0.5).map(k => { const v = cls === 'm' ? -o[k] : o[k]; return '<span>' + esc(t(k)) + '</span><b class="' + cls + '">' + sg1(perS(v)) + '</b><b class="' + cls + '">' + sg(perS(v) * 60) + '</b><b class="h ' + cls + '">' + sg(v) + '</b>'; }).join('');
    const h = '<div id="kgeld"><div class="kg-big"><div><span>' + esc(t('s_g_kasse')) + '</span><b>' + fmt(S.gold) + '\u00a0G</b></div><div><span>' + esc(t('s_g_saldoS', { x: sp })) + '</span><b class="' + (net >= 0 ? 'p' : 'm') + '">' + sg1(perS(net)) + '\u00a0G</b><span>' + esc(sg(perS(net) * 60) + '\u00a0G ' + t('s_g_min') + ' · ' + sg(net) + '\u00a0G ' + t('s_g_tag')) + '</span></div></div>' +
      '<div class="kg-rows"><span class="h"></span><b class="h">' + esc(t('s_g_sek')) + '</b><b class="h">' + esc(t('s_g_min')) + '</b><b class="h">' + esc(t('s_g_tag')) + '</b>' + rows(inc, 'p') + rows(out, 'm') + '</div>' +
      (goal ? '<div class="kg-ziel">' + esc(t('s_g_ziel', { b: goal.name, g: fmt(goal.cost) })) + '<br><b>' + (e.miss <= 0 ? esc(t('s_g_reicht')) : esc(t('s_fehlt', { g: fmt(e.miss) })) + ' · ' + esc(etaTxt(e))) + '</b></div>' : '') + '</div>';
    if (ui.open === 'geld' && $('kgeldb')) { if ($('kgeldb')._h !== h) { $('kgeldb').innerHTML = h; $('kgeldb')._h = h; } return; }
    ui._sheet('geld', '<h2>' + esc(t('s_g_title')) + '</h2><div class="body" id="kgeldb">' + h + '</div><div class="row"><button class="ghost" id="kgfirm">' + esc(LANG === 'en' ? 'Shops & businesses' : 'Läden & Betriebe') + '</button><button class="ghost" id="kgfin">' + esc(t('s_g_mehr')) + '</button><button class="ghost" id="kgbank">' + esc(t('s_bk_title')) + (SIM.loan ? ' · ' + fmt(SIM.loan.debt) + '\u00a0G' : '') + '</button></div>'   /* LADEN: Knopf an erster Stelle, Live-Zeile füllt der Block // LADEN */, null, 'kfit');
    $('kgbank').onclick = () => ui.bank(); $('kgfirm').onclick = () => ui.firmen && ui.firmen(); /* FIRMEN */ $('kgfin').onclick = () => ui.finance('bal'); const iv = setInterval(() => ui.open === 'geld' ? ui.geld() : clearInterval(iv), 1000); };
})();

// ---------- Ziele: Abkürzungs-Knöpfe direkt zur Handlung (r28) ----------
// Jede Aufgabe (Kapitel, Nebenaufgabe Wilma, Aufgabenbrett) bekommt Knöpfe wie „Polizeiposten bauen →“, „Zur Bushaltestelle →“.
(() => {
  const G = () => window.SIM, en = () => document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const B = t => G().S.b.find(b => b.t === t), has = t => G().S.b.some(b => b.t === t && !b.closed);
  const center = b => { const d = G().BDEF[b.t] || { w: 1, h: 1 }; try { G().focus((b.x + (d.w || 1) / 2) * 16, (b.y + (d.h || 1) / 2) * 16); } catch (e) { /* egal */ } };
  const openB = b => { if (!b) return; ui.close(); center(b); setTimeout(() => { if (!(window.STORY && STORY.tapBuilding && STORY.tapBuilding(b))) ui.binfo(b); }, 60); };
  const build = t => ({ label: L('{b} bauen', 'Build {b}').replace('{b}', ui._bm.bName(t)), cost: (G().BDEF[t] || {}).cost || 0, lock: ui._bm.lockOf(G().BDEF[t] || {}), run: () => { ui.close(); setTimeout(() => ui._bm.pickTool(t), 30); } });
  const goB = (t, de, e) => B(t) ? { label: L(de, e), run: () => openB(B(t)) } : null;
  const look = (t, de, e) => B(t) ? { label: L(de, e), run: () => { ui.close(); center(B(t)); } } : null;
  const wish = () => ({ label: L('Wünsche ansehen', 'See wishes'), run: () => ui.post && ui.post('wish') });
  const person = () => { const S = G().S, p = (S.flags.showP && SIM.personById(S.flags.showP)) || S.people[S.people.length - 1]; return p ? { label: L('{n} finden', 'Find {n}').replace('{n}', p.first || p.name || '?'), run: () => { ui.close(); try { if (p.x != null) G().focus(p.x, p.y - 10); } catch (e) { /* egal */ } setTimeout(() => ui.file({ id: p.id }), 450); } } : null; };
  const bus = () => goB('bushalt', 'Zur Bushaltestelle', 'To the bus stop'), hall = () => goB('rathaus', 'Zum Rathaus', 'To the town hall');
  const unbuilt = (...ts) => ts.filter(t => !has(t)).map(build);
  const Q = {
    rathaus: () => [hall()], wohnen: () => [build('wohnwagen'), build('huette')], sicherheit: () => unbuilt('polizei', 'arzt'),
    zuzug: () => [bus()], ankunft: () => [person()],
    baeckerei: () => { const b = B('baeckerei'); return b && b.closed ? [goB('baeckerei', 'Zur Bäckerei', 'To the bakery')] : [bus()]; },
    steuern: () => [{ label: L('Steuern öffnen', 'Open taxes'), run: () => ui.taxes() }],
    felder: () => [...unbuilt('hof'), build('feld')], park: () => [build('park')],
    arbeit: () => ['kiosk', 'imbiss', 'huehner'].map(build).filter(a => !a.lock).slice(0, 2),
    bilanz: () => [{ label: L('Kasse ansehen', 'See the coffers'), run: () => ui.geld ? ui.geld() : ui.finance('bal') }],
    herz: () => [wish(), bus()], fest: () => [hall()], markt: () => [wish(), bus()],
  };
  const W = s => s === 2 ? [build('lamp')] : s === 3 ? [look('bushalt', 'Zur Bushaltestelle', 'To the bus stop')] : (G().wilma ? [{ label: L('Wilma finden', 'Find Wilma'), run: () => { ui.close(); try { G().focus(G().wilma.x, G().wilma.y - 10); } catch (e) { /* egal */ } } }] : []);
  const gebiet = () => { const a = window.GEBIET && GEBIET.list && GEBIET.list().find(x => !x.owned && !x.locked && !x.blocked);   /* WEG */ return a ? [{ label: L('{b} ansehen', 'View {b}').replace('{b}', a.name), run: () => { ui.close(); try { G().focus(a.sign[0] * 16 + 8, a.sign[1] * 16 + 8); } catch (e) { /* egal */ } setTimeout(() => GEBIET.offer(a.id), 300); } }] : []; };
  const BR = {
    wunsch: () => [wish()], laeden: () => [{ label: L('Läden im Baumenü', 'Shops in the build menu'), run: () => { ui.close(); setTimeout(() => ui.build('shops'), 30); } }],
    baeume: () => [build('baum')], autohaus: () => [build('autohaendler')], pop: () => [bus(), wish()], gebiet,
    konzert: () => [hall()], gewitter: () => [build('lamp')], einbruch: () => [goB('polizei', 'Zum Polizeiposten', 'To the police post')], zirkus: () => [wish()], unfall: () => [],
  };
  const btns = list => { list = (list || []).filter(Boolean); if (!list.length) return null; const row = document.createElement('div'); row.className = 'kgo-r';
    for (const a of list) { const b = document.createElement('button'); b.className = 'kgo'; b.type = 'button';
      if (a.lock) { b.disabled = true; b.classList.add('lk'); b.innerHTML = esc(a.label) + '<small>' + ico('lock') + ' ' + esc(a.lock) + '</small>'; }   /* 32-JOB: gezeichnetes Schloss statt System-Emoji */
      else { b.innerHTML = esc(a.label) + (a.cost ? ' · ' + ui._bm.fmt(a.cost) + '\u00a0G' : '') + ' <i>→</i>'; if (a.cost) b.dataset.cost = a.cost; b.onclick = ev => { if (b.classList.contains('kpoor')) return; ev.stopPropagation(); a.run(); }; }
      row.appendChild(b); }
    return row; };
  const put = (box, row) => { if (!box || !row) return; const em = [...box.children].find(c => c.tagName === 'EM'); box.insertBefore(row, em || null); if (em) row.appendChild(em); };   // Belohnung bleibt unten rechts in IHRER Aufgabe
  const og = ui.goals;
  ui.goals = function () {
    og.apply(this, arguments);
    try {
      const sh = document.getElementById('sheet'), cur = window.STORY && STORY.current;
      const main = sh.querySelector('.kg-act:not(.side):not(.brett)'); if (main && cur && Q[cur.id]) put(main, btns(Q[cur.id]()));
      const sd = sh.querySelector('.kg-act.side'); if (sd && STORY.side) put(sd, btns(W(STORY.side.step)));
      const bl = window.BRETT && BRETT.on ? BRETT.list : []; sh.querySelectorAll('.kg-act.brett').forEach((el, i) => { const v = bl[i]; if (v && BR[v.type]) put(el, btns(BR[v.type]())); });
      const fit = () => { const bd = sh.querySelector('.body'); return !bd || bd.scrollHeight <= bd.clientHeight + 2; };   // kein Fenster soll scrollen: erst „Danach“-Liste weglassen
      if (!fit()) { const ol = sh.querySelector('ol.goals'); if (ol) { const h = ol.previousElementSibling; if (h && h.tagName === 'SMALL') h.remove(); ol.remove(); } }
      if (!fit()) sh.classList.add('kg-tight');
    } catch (e) { console.warn('goals go', e); }
  };
  const st = document.createElement('style'); st.textContent =
    '#sheet .kgo-r{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px}#sheet .kgo-r>em{margin-left:auto;align-self:flex-end}#sheet .kgo{display:inline-block;text-align:left;font:inherit;font-size:15px;line-height:1.15;padding:6px 11px;min-height:34px;border-radius:8px;border:2px solid #b8741a;background:linear-gradient(#ffe08a,#f3b640);color:#3a2210;cursor:pointer;box-shadow:0 2px 0 #8a5212}' +
    '#sheet .kgo i{font-style:normal}#sheet .kgo:hover{filter:brightness(1.06)}#sheet .kgo.lk{background:#e8dcc4;border-color:#b9a888;color:#7a6a50;box-shadow:none;cursor:default}#sheet .kgo small{display:block;font-size:12px;opacity:.85}#sheet .kgo.kpoor::after{font-size:12px}' +
    '#sheet .kgo.kpoor{background:#e4dccd!important;border-color:#b0a590!important;color:#6a5e4a!important;box-shadow:none}' +
    '@media (min-width:900px){#sheet.kfit:has(.kg-act){max-width:620px}}' +
    '#sheet.kg-tight .kg-act{padding:4px 8px!important;margin-bottom:4px!important;gap:1px!important}#sheet.kg-tight .kg-act>span:not(.kbar){font-size:13px!important;line-height:1.2!important}#sheet.kg-tight .kg-act b{font-size:16px!important}#sheet.kg-tight .kg-act>small{font-size:12px!important}#sheet.kg-tight .kg-act.brett>.kbar{display:none!important}#sheet.kg-tight .kgo{padding:3px 9px;min-height:28px;font-size:13px}#sheet.kg-tight .kgo-r{margin:2px 0 0}#sheet.kg-tight .kbrett h3{margin:2px 0!important;font-size:16px}' +
    '@media (orientation:landscape) and (max-height:520px){#sheet .kbrett{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#sheet .kbrett h3{grid-column:1/-1;margin:2px 0}#sheet .kbrett .kg-act.brett{margin:0}}';
  document.head.appendChild(st);
})();

// ---------- PC: Fenster am Titel verschiebbar (r29) – Position pro Fenster-Art gemerkt, Doppelklick = zurück; Handy unverändert ----------
(() => {
  return;   // PCFENSTER: ersetzt durch pcfenster.js (alle Fenster, Größe, Esc)
  const PC = () => matchMedia('(pointer:fine)').matches && innerWidth >= 900, KEY = 'fogwick_winpos';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }, store = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* egal */ } };
  const kindOf = el => el.id === 'sfb-panel' ? 'ankunft' : (window.ui && ui.open) || '';
  const place = (el, x, y) => { const r = el.getBoundingClientRect(); x = Math.max(40 - r.width, Math.min(innerWidth - 40, x)); y = Math.max(0, Math.min(innerHeight - 40, y));   // mind. 40 px Titelleiste bleiben sichtbar
    for (const [k, v] of [['left', x + 'px'], ['top', y + 'px'], ['right', 'auto'], ['bottom', 'auto'], ['transform', 'none'], ['margin', '0']]) el.style.setProperty(k, v, 'important'); el.dataset.moved = '1'; return [x, y]; };
  const reset = el => { for (const k of ['left', 'top', 'right', 'bottom', 'transform', 'margin']) el.style.removeProperty(k); delete el.dataset.moved; };
  const apply = el => { if (!el || el.hidden || !PC()) return; const k = kindOf(el), p = k && load()[k]; if (p) { if (el._k !== k || !el.dataset.moved) place(el, p[0], p[1]); } else if (el.dataset.moved && el._k !== k) reset(el); el._k = k; };
  let drag = null;
  addEventListener('pointerdown', e => { if (!PC() || e.button !== 0) return; const h = e.target.closest && e.target.closest('#sheet > h2, #sheet .bm-top, #sfb-panel h2'); if (!h) return; const el = h.closest('#sheet, #sfb-panel'); if (!el) return;
    const r = el.getBoundingClientRect(); drag = { el, dx: e.clientX - r.left, dy: e.clientY - r.top, k: kindOf(el) }; e.preventDefault(); }, true);
  addEventListener('pointermove', e => { if (!drag) return; const p = place(drag.el, e.clientX - drag.dx, e.clientY - drag.dy); drag.p = p; });
  addEventListener('pointerup', () => { if (!drag) return; if (drag.p && drag.k) { const o = load(); o[drag.k] = drag.p; store(o); } drag = null; });
  addEventListener('dblclick', e => { const h = e.target.closest && e.target.closest('#sheet > h2, #sfb-panel h2'); if (!h || !PC()) return; const el = h.closest('#sheet, #sfb-panel'), k = kindOf(el), o = load(); delete o[k]; store(o); reset(el); });
  setInterval(() => { apply(document.getElementById('sheet')); apply(document.getElementById('sfb-panel')); }, 250);
  { const sh = document.getElementById('sheet'); sh && new MutationObserver(() => apply(sh)).observe(sh, { childList: true }); new MutationObserver(() => apply(document.getElementById('sfb-panel'))).observe(document.body, { childList: true }); }
  addEventListener('resize', () => { for (const id of ['sheet', 'sfb-panel']) { const el = document.getElementById(id); if (el && el.dataset.moved) { const r = el.getBoundingClientRect(); place(el, r.left, r.top); } } });
  const st = document.createElement('style'); st.textContent = '@media (pointer:fine) and (min-width:900px){#sheet>h2,#sfb-panel h2{cursor:move;user-select:none}}'; document.head.appendChild(st);
})();

// ---------- Verschieben (r29): Knopf im Gebäudefenster → Platzieren mit Drehen/Lage; Bestätigen versetzt das Gebäude ----------
(() => {
  const $ = id => document.getElementById(id);
  ui.moveB = b => { const G = window.G; if (!G || !SIM.moveStart(b)) return; ui.close(); const r = SIM.rotOf(b);   /* DREH */
    { const d = G.BDEF[b.t], po = d.paintObj; if (po) d.paintObj = 0; try { G.setGhost(b.t); } finally { if (po) d.paintObj = po; } } SIM.setRot(r); /* TIPP: Pinsel-Deko (Bäume, Blumen, Felder) zum Verschieben als einzelner Schatten */ if (G.ghost) { G.ghost.x = b.x; G.ghost.y = b.y; } G.ghostTo && G.ghostTo(b.x, b.y); ui.placing(); };
  const boot = () => { const G = window.G; if (!G || !G.place || !ui.placing) return setTimeout(boot, 200);
    const op = G.place; G.place = function (tp, x, y) { const mb = SIM.movingB; if (mb && mb.t === tp) { const ok = (SIM.moveMitWeg || SIM.moveTo)(x, y);   /* 29-H1: räumt auch den alten Stichweg ab */ if (ok) setTimeout(() => { if (window.G.ghost && window.G.ghost.t === tp && !SIM.movingB) ui.endPlacing(); }, 0); return ok; } return op.apply(this, arguments); };   // TIPP: nach dem Versetzen Schatten weg (Deko würde sonst weiter „bauen“)
    const pl = ui.placing; ui.placing = function () { pl.apply(this, arguments); if (SIM.relocating && window.G.ghost) { const c = SIM.moveCost(); $('okb').textContent = t('s_mv_ok', { g: c ? c + '\u00a0G' : t('s_mv_free') }); /* BAU2: Verschiebe-Hinweis kommt jetzt aus ui.lage (Leiste) */ } }; };
  boot();
})();

// ---------- Bank (r31): Erspartes der Bürger, Zinssatz-Regler, Stadtkredit · Firma benennen · Warnung beim Straße-Entfernen ----------
(() => {
  const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, document.documentElement.lang === 'en' ? ',' : '.');
  ui.bank = () => { const S = window.G.S;
    let h;
    if (!SIM.bankOn()) h = '<p>' + esc(t('s_bk_off')) + '</p>';
    else { const dep = S.people.reduce((a, p) => a + Math.max(0, p.geld || 0), 0), r = SIM.bankRate, L = SIM.loan, lim = SIM.loanLimit(), z = Math.round(SIM.BANK_R[r].loan * 100), net = SIM.dayRate();
      const cnt = window.WOHL ? { arm: 0, knapp: 0, normal: 0, wohlhabend: 0, reich: 0 } : { arm: 0, normal: 0, wohlhabend: 0, reich: 0 }; for (const p of S.people) if (p.role !== 'kind' && p.age >= 18) cnt[SIM.wealthOf(p)]++;   // WOHL: 5 Klassen
      h = '<div class="kbk"><div class="kbk-row"><span>' + esc(t('s_bk_dep')) + '</span><b>' + fmt(dep) + '\u00a0G</b></div>' +
        '<div class="kbk-w">' + Object.keys(cnt).map(k => '<span class="w-' + k + '">' + esc(t('s_wl_' + k)) + ' <b>' + cnt[k] + '</b></span>').join('') + '</div>' + (window.WOHLUI ? WOHLUI.bankNote() : '') +   /* WOHL */
        '<div class="kbk-row"><span>' + esc(t('s_bk_rate')) + '</span><span class="kbk-seg">' + ['niedrig', 'mittel', 'hoch'].map(k => '<button data-br="' + k + '" class="' + (k === r ? 'on' : '') + '">' + esc(t('s_bk_' + k)) + '</button>').join('') + '</span></div><p class="mut sm">' + esc(t('s_bk_rate_d')) + '</p>' +
        '<h3>' + esc(t('s_bk_loan')) + '</h3>' + (L ? '<p>' + esc(t('s_bk_debt', { g: fmt(L.debt) })) + '</p>' + (L.debt > Math.max(1, net + SIM.rateT().kredit) * 4 ? '<p class="warn">' + esc(t('s_bk_warn')) + '</p>' : '') + ui._tilgH(L) : '<p>' + esc(t('s_bk_none', { g: fmt(lim), z })) + '</p>') +
        '<div class="row">' + [500, 1000, 2500].filter(g => (L ? L.debt : 0) + g * (1 + SIM.BANK_R[r].loan) <= lim * 1.2).map(g => '<button class="ghost" data-loan="' + g + '">' + esc(t('s_bk_take', { g: fmt(g) })) + '</button>').join('') + '</div></div>'; }
    { const bb = SIM.bankB; if (bb && SIM.bankOn()) { const I = window.G.buildingInfo(bb), up = (I.actions || []).find(a => a.id === 'up'); h = '<p class="mut sm">' + esc(SIM.bn(bb)) + ' · ' + esc(t('s_bkg_typ')) /* BANKKNOPF */ + ' · ' + esc(t('s_up_stufe2', { n: bb.lv || 1, m: 4 })) + '</p>' + h + (up ? '<div class="row"><button class="pri" id="kbkup"' + (S.gold < up.cost ? ' disabled' : '') + '>' + esc(up.label) + '</button></div>' : ''); } }   // STUFEN: Bank-Gebäude ausbauen
    ui._sheet('bank', '<h2>' + esc(t('s_bk_title')) + '</h2><div class="body">' + h + '</div>', null, 'kfit kfirma');
    { const ub = $('kbkup'); if (ub) ub.onclick = () => { const bb = SIM.bankB, up = bb && (window.G.buildingInfo(bb).actions || []).find(a => a.id === 'up'); if (up) up.fn(); ui.bank(); }; }
    for (const b of document.querySelectorAll('#sheet [data-br]')) b.onclick = () => { SIM.setBankRate(b.dataset.br); ui.bank(); };
    for (const b of document.querySelectorAll('#sheet [data-loan]')) b.onclick = () => { if (SIM.takeLoan(+b.dataset.loan)) { ui.toast('+' + fmt(+b.dataset.loan) + '\u00a0G'); ui.update && ui.update(); } ui.bank(); }
    for (const b of document.querySelectorAll('#sheet [data-tilg]')) b.onclick = () => { if (b.disabled) return; const g = SIM.repayLoan(b.dataset.tilg === 'all' ? Infinity : +b.dataset.tilg); if (g > 0) { const L2 = SIM.loan; ui.toast(L2 ? t('s_tg_rest', { g: fmt(g), r: fmt(Math.ceil(L2.debt)) }) : t('s_tg_frei')); if (!L2) ui.toast(t('s_tg_rosie'), true); ui.update && ui.update(); ui.bank(); const h3 = document.querySelector('#sheet .kbk h3'); if (h3) h3.insertAdjacentHTML('afterend', '<p class="ktg-ok' + (L2 ? '' : ' frei') + '">' + esc(L2 ? t('s_tg_rest', { g: fmt(g), r: fmt(Math.ceil(L2.debt)) }) : t('s_tg_frei') + ' ' + t('s_tg_rosie')) + '</p>'); return; } ui.bank(); }; };   // TILG: Rückmeldung auch im Fenster (Meldungen warten sonst, bis es zu ist)
  // TILG: Sondertilgung – Teilbeträge (nur wenn ≤ Schuld) + „Alles zurückzahlen“; zu wenig Geld = ausgegraut mit Hinweis
  ui._tilgH = L => { const gold = Math.floor(window.G.S.gold), d = Math.ceil(L.debt), parts = [500, 1000, 2500].filter(g => g < d); let poor = false;
    const btn = (k, txt, need, cls) => { const off = gold < need; if (off) poor = true; return '<button class="' + cls + '" data-tilg="' + k + '"' + (off ? ' disabled title="' + esc(t('s_fehlt', { g: fmt(need - gold) })) + '"' : '') + '>' + esc(txt) + '</button>'; };
    const h = '<div class="row ktg">' + parts.map(g => btn(g, t('s_tg_btn', { g: fmt(g) }), g, 'ghost')).join('') + btn('all', t('s_tg_all', { g: fmt(d) }), d, 'pri ktg-all') + '</div>';
    return h + (poor ? '<p class="mut sm ktg-hint">' + esc(t(gold < (parts[0] || d) ? 's_tg_nix' : 's_tg_wenig', { g: fmt(gold), f: fmt(Math.max(0, d - gold)) })) + '</p>' : ''); };
  { const st = document.createElement('style'); st.textContent = '.kbk .row.ktg{margin-top:2px}.kbk .row.ktg button{min-height:44px;flex:1 1 30%}.kbk .row.ktg .ktg-all{flex:1 1 100%}.kbk .row.ktg button:disabled{opacity:.45;filter:grayscale(.7);cursor:not-allowed}.kbk .ktg-hint{margin:0}.kbk .ktg-ok{margin:0;padding:4px 10px;border:2px solid #6a9a4a;border-radius:8px;background:#f0f8e0;color:#2f5a1e;animation:ktgPop .45s ease-out}.kbk .ktg-ok.frei{border-color:#d9951e;background:#fff0c0;color:#6a4210}@keyframes ktgPop{0%{transform:scale(.92);opacity:0}60%{transform:scale(1.04);opacity:1}100%{transform:scale(1)}}'; document.head.appendChild(st); }   // TILG
  { const st = document.createElement('style'); st.textContent = 'html body #sheet.kfirma>.body{overflow-y:auto!important;min-height:0!important;flex:1 1 auto}@media (min-width:900px) and (min-height:560px){html body #sheet.kfirma:not(.pcf-sized){max-height:calc(100vh - env(safe-area-inset-top) - 88px)!important}}#sheet .kaul{max-width:460px}#sheet.kfirma .body>p.mut.sm:first-child{padding-right:54px}.kbk .row.ktg button{white-space:normal;line-height:1.15;padding:2px 6px}@media (max-width:440px){.kbk .row.ktg button{flex:1 1 40%}}#sheet .who{padding-right:52px!important;box-sizing:border-box}/* 32-SCROLL: fester Kopf der Gebäudekarte, Scroller ohne Durchreichen */.kbi-hd{flex:none;margin:0 0 6px}.kbi-hd .who{min-height:46px}.kbi-hd .who img{flex:none}#sheet>.body,#sheet #kfb,#sheet .wh-l.sc{overscroll-behavior:contain;-webkit-overflow-scrolling:touch}body:has(#sheet:not([hidden])) #ktone,body:has(#kdlg:not([hidden])) #ktone,body:has(#sfb-panel) #ktone,body:has(.nx-card) #ktone,body:has(#k2brief:not([hidden])) #ktone{visibility:hidden!important;pointer-events:none!important}'; document.head.appendChild(st); }   // BANKKNOPF: Bank-/Firmen-Fenster nie unter den Bildschirmrand (PC: top 80 + max-height), Inhalt scrollt; Ausstrahlungs-Werte nah an der Zeile

  // STUFEN: Rathaus und Bushaltestelle öffnen kein normales Gebäudefenster – Ausbau über das Rathaus-Menü
  ui.ausbauRH = () => { const S = window.G.S, G2 = window.G;
    const row = tp => { const b = S.b.find(x => x.t === tp); if (!b) return ''; const I = G2.buildingInfo(b), up = (I.actions || []).find(a => a.id === 'up'), lv = b.lv || 1;
      return '<div class="kbk-row"><span>' + esc(SIM.bn(b)) + ' · ' + esc(t('s_up_stufe2', { n: lv, m: 4 })) + '</span></div>' + (up ? '<div class="row"><button class="pri" data-up="' + tp + '"' + (S.gold < up.cost || b.closed ? ' disabled' : '') + '>' + esc(up.label) + '</button></div>' : '<p class="mut sm">' + esc(t('s_up_max', { b: SIM.bn(b) })) + '</p>'); };
    ui._sheet('ausbau', '<h2>' + esc(t('s_rh_ausbauT')) + '</h2><div class="body"><div class="kbk">' + row('rathaus') + row('bushalt') + '</div></div>', null, 'kfit kfirma');
    for (const bt of document.querySelectorAll('#sheet [data-up]')) bt.onclick = () => { const b = S.b.find(x => x.t === bt.dataset.up), up = b && (G2.buildingInfo(b).actions || []).find(a => a.id === 'up'); if (up) { up.fn(); ui.update && ui.update(); } ui.ausbauRH(); }; };
  const FI_SUG = { bake: ['Fogwick Fudge Co.', 'Misty Oven', 'Crane & Sons'], milk: ['Foggy Meadow Dairy', 'Valley Cream Co.', 'Crane & Sons'], farm: ['Hollow Acres', 'Misty Fields Co.', 'Crane & Sons'],
    kiosk: ['Corner Nook', 'Pennywise Kiosk', 'Fog & Papers'], store: ['Valley Provisions', 'Fogwick Mercantile', 'Lantern Lane Goods'], butch: ['Hollow Hill Meats', 'Crane Cuts', 'Valley Smokehouse'], diy: ['Handy Hollow', 'Fogwick Toolworks', 'Green Thumb Depot'],
    furn: ['Hearth & Home', 'Valley Oak Furnishings', 'Cosy Corner Co.'], video: ['Reel Rewind', 'Midnight Movies', 'Fogwick Video Vault'], snack: ['Sizzle Shack', 'Fogwick Fry Hut', 'Bun & Run'], cafe: ['Misty Mug', 'Lantern Café Co.', 'Steam & Scones'],
    inn: ['The Foggy Lantern', 'Crane & Crown', 'Old Mill Tavern'], ice: ['Scoop Hollow', 'Frosty Valley', 'Sprinkle Lane'], cine: ['Starlight Pictures', 'Fogwick Picture House', 'Silver Mist Cinema'], disco: ['Neon Nights', 'Mirrorball Club', 'Fog Machine'],
    bowl: ['Strike Valley', 'Ten Pin Hollow', 'Lucky Lanes'], rink: ['Roller Haze', 'Glide & Groove', 'Wheelie Valley'], arcade: ['Pixel Palace', 'Fun Palace', 'High Score Hollow'], golf: ['Putt Hollow', 'Lucky Hole', 'Mini Mist Golf'],
    gas: ['Valley Fuel', 'Fogline Gas', 'Crane Petrol'], laundry: ['Suds & Spin', 'Bubble Hollow', 'Fresh Fold'], cars: ['Valley Motors', 'Fogwick Autos', 'Crane Car Co.'], garage: ['Wrench & Sons', 'Fix-It Valley', 'Gearbox Garage'],
    taxi: ['Yellow Hollow Cabs', 'Fogwick Taxi Co.', 'Night Owl Cabs'], cargo: ['Valley Freight', 'Fogwick Haulage', 'Crane Logistics'], mill: ['Grindstone Mill', 'Valley Flour Co.', 'Old Wheel Mills'], tractor: ['Furrow & Field', 'Valley Tractors', 'Hollow Harvest Machines'],
    wood: ['Oak & Chisel', 'Valley Woodworks', 'Crane Joinery'], stone: ['Greystone Quarry', 'Valley Brick Co.', 'Hollow Rock Works'], build: ['Crane Construction', 'Valley Builders', 'Brick & Beam'], saw: ['Timber Hollow', 'Valley Sawmill Co.', 'Fogwick Lumber'] };
  ui.firmaDlg = b => { const F = b.firma, L = SIM.firmaL(b, F ? F.lv : 0); if (!L) return;
    if (F) { SIM.firmaUp(b); ui.binfo(b); return; }
    ui._sheet('firma', '<h2>' + esc(t('s_fi_dlg')) + '</h2><div class="body"><input id="kfin" maxlength="28" value="' + esc(t('s_fi_name_' + SIM.FIRMA[b.t].kind)) + '">' + '<div class="kfi-sug">' + (FI_SUG[SIM.FIRMA[b.t].kind] || []).map(n => '<button class="ghost" data-fn="' + esc(n) + '">' + esc(n) + '</button>').join('') + '</div><p class="mut sm">' + esc(t('s_fi_dlg2')) + '</p><div class="row"><button class="ghost" id="kfix">' + esc(t('s_rd_cancel')) + '</button><button class="pri" id="kfiok" data-cost="' + L.cost + '">' + esc(t('s_fi_ok')) + ' · ' + fmt(L.cost) + '\u00a0G</button></div></div>', null, 'kfit kfirma');
    for (const sb of document.querySelectorAll('#sheet [data-fn]')) sb.onclick = () => { $('kfin').value = sb.dataset.fn; };
    $('kfix').onclick = () => ui.binfo(b); $('kfiok').onclick = () => { if (SIM.firmaUp(b, $('kfin').value.trim())) ui.binfo(b); }; };
  // Straße entfernen: vorher prüfen, ob ein Gebäude den Anschluss verliert
  ui.roadWarn = (tiles, go) => { const lost = SIM.roadLoss(tiles); if (!lost.length) return go();
    const names = lost.slice(0, 3).map(b => SIM.nm ? SIM.nm(b.t) : b.t).join(', ') + (lost.length > 3 ? ' …' : '');
    ui._sheet('roadw', '<h2>' + esc(t('s_rd_cancel') === 'Cancel' ? 'Road' : 'Straße') + '</h2><div class="body"><p class="warn fwwarn">' + esc(lost.length > 1 ? t('s_rd_warnN', { n: lost.length, b: names }) : t('s_rd_warn', { b: names })) /* 42-FLAECHE */ + '</p><div class="row"><button class="ghost" id="krdc">' + esc(t('s_rd_cancel')) + '</button><button class="ghost" id="krdg">' + esc(t('s_rd_go')) + '</button><button class="pri" id="krdf">' + esc(t('s_rd_fix')) + '</button></div></div>', null, 'kfit');
    $('krdc').onclick = () => ui.close(); $('krdg').onclick = () => { ui.close(); go(); }; $('krdf').onclick = () => { ui.close(); go(); for (const b of lost) SIM.fixRoad(b); }; };
  const st = document.createElement('style'); st.textContent = '.kbk{display:flex;flex-direction:column;gap:6px}.kbk-row{display:flex;justify-content:space-between;align-items:center;gap:8px}.kbk-row b{font-weight:400;font-size:20px}.kbk>.kbk-row:first-child{flex-direction:column;align-items:flex-start;gap:0}.kfi-sug{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.kfi-sug button{min-height:34px;padding:2px 10px;font-size:15px}html body #sheet.kfirma{height:auto!important;max-height:calc(100vh - 16px)!important;width:min(560px,94vw)!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important}html body #sheet.kfirma>.body{overflow-y:auto}@media (orientation:landscape){html body #sheet.kfirma{bottom:auto!important;min-height:0!important;top:calc(env(safe-area-inset-top) + 56px)!important;max-height:calc(100vh - 62px)!important}}@media (orientation:landscape) and (max-height:520px){.kbk{gap:3px}.kbk>.kbk-row:first-child{flex-direction:row;align-items:center;padding-right:60px}.kbk p{margin:0}.kbk h3{margin:2px 0}.kbk .row button{min-height:34px}#sheet.kfirma h2{margin:0}}@media (min-width:900px) and (min-height:560px){html body #sheet.kfirma{top:calc(env(safe-area-inset-top) + 80px)!important}}.kbk-w{display:flex;flex-wrap:wrap;gap:6px}.kbk-w span{padding:2px 8px;border-radius:10px;border:2px solid #c9a46a;background:#fffaf0;font-size:14px}.kbk-w .w-arm{border-color:#c0392b}.kbk-w .w-reich{border-color:#d9951e;background:#fff0c0}.kbk-seg{display:flex;gap:4px}.kbk-seg button{min-height:34px;padding:2px 10px}.kbk-seg button.on{background:linear-gradient(#ffe489,#f6c843)}#kfin{font:inherit;font-size:20px;padding:6px 10px;border:2px solid #8a5228;border-radius:8px;width:100%;box-sizing:border-box}'; document.head.appendChild(st);
})();

// r31c: Platzier-Hinweis („Hier liegt eine Straße“) immer über der Leiste, nie über deren Text; „Q/E zum Drehen“ nur mit Tastatur/Maus
(() => {
  setInterval(() => { const w = document.getElementById('kwhy'), p = document.getElementById('place'); if (!w || !p || p.hidden) return; const r = p.getBoundingClientRect(); if (!r.height) return;
    const b = Math.round(innerHeight - r.top + 6) + 'px'; if (w.style.bottom !== b) w.style.setProperty('bottom', b, 'important'); }, 150);
  const st = document.createElement('style'); st.textContent = '@media (pointer:coarse){.krot{display:none!important}}#kwhy{max-width:94vw;white-space:normal!important;text-align:center}'; document.head.appendChild(st);
})();

// r31c: Tipp auf den Bau-Schatten selbst (oder seinen Rand) versetzt ihn auch dorthin – wichtig beim Verschieben, wo der Schatten auf dem alten Platz startet
(() => {
  let d = null;
  const tileAt = (cx, cy) => { const v = G.view, bx = cx / v.SCALE + v.cam.x, by = cy / v.SCALE + v.cam.y, sx = bx - v.OX, sy = by - v.OY; return [(sy + sx / 2) / 16, (sy - sx / 2) / 16]; };
  addEventListener('pointerdown', e => { d = null; if (!window.G || !G.ghost || e.target.id !== 'game' || !e.isPrimary) return; d = { x: e.clientX, y: e.clientY, t: performance.now(), gx: G.ghost.x, gy: G.ghost.y }; }, true);
  addEventListener('pointerup', e => { const s = d; d = null; if (!s || !G.ghost || e.target.id !== 'game') return; if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8 || performance.now() - s.t > 450) return;
    setTimeout(() => { const g = G.ghost; if (!g || g.x !== s.gx || g.y !== s.gy) return; const P = SIM.PD(g.t), [X, Y] = tileAt(e.clientX, e.clientY), c = SIM.clampGhost(g.t, Math.floor(X - P.w / 2 + 0.5), Math.floor(Y - P.h / 2 + 0.5));
      if (c[0] !== g.x || c[1] !== g.y) { g.x = c[0]; g.y = c[1]; try { SIM.sfx('snap'); } catch (er) { /* egal */ } ui.placing && ui.placing(); } }, 0); }, true);
})();

// ---------- TIPP (r32s): Auswahl-Fensterchen bei mehreren Treffern · Natur/Straße antippen · Halten zum Verschieben ----------
(() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const st = document.createElement('style');
  st.textContent = 'body.ktippon #klern{visibility:hidden!important}#tippwahl{position:fixed;z-index:95;min-width:190px;max-width:min(300px,92vw);padding:6px;background:linear-gradient(#fff6da,#f1dcab);border:3px solid #8a5228;border-radius:12px;box-shadow:0 0 0 2px #5a3414,0 6px 14px rgba(40,20,0,.45);font-size:15px;color:#4a2a12}' +
    '#tippwahl .tw-h{font-size:13px;color:#7a4a10;margin:0 4px 4px}#tippwahl .tw-p{margin:0 4px 6px;font-size:13px;line-height:1.25;white-space:normal}#tippwahl button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin:2px 0;padding:3px 8px;background:#fbecc8;border:2px solid #c9a46a;border-radius:9px;color:#4a2a12;font:inherit;text-align:left;box-shadow:none}' +
    '#tippwahl button:active{background:#fff2c8;border-color:#8a5228}#tippwahl img,#tippwahl canvas{width:34px;height:34px;flex:none;object-fit:contain;image-rendering:pixelated;background:#6a9a55;border:2px solid #4a2a12;border-radius:6px}#tippwahl span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tippwahl i{font-style:normal;font-size:12px;opacity:.7;display:block}#sheet.kdeko .body>p:first-child{padding-right:64px}' +
    /* POLISH */ '#klage{max-width:min(230px,calc(100vw - 12px))!important}#klage i{white-space:normal!important}#klage i span{min-width:0;overflow-wrap:break-word}#klage i u{white-space:nowrap}' +
    '#kfell{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;display:flex;align-items:center;gap:10px;width:min(440px,calc(100vw - 16px));box-sizing:border-box;padding:8px 10px;background:linear-gradient(#fff6da,#f1dcab);border:3px solid #8a5228;border-radius:12px;box-shadow:0 0 0 2px #5a3414,0 6px 14px rgba(40,20,0,.45);color:#4a2a12}#kfell[hidden]{display:none}#kfell .kf-t{flex:1;min-width:0;font-size:14px;line-height:1.2}#kfell .kf-t b{display:block;font-size:16px;font-weight:400;color:#7a4a10}#kfell button{flex:none;min-height:44px;min-width:92px}' +
    '.kholz{position:fixed;z-index:61;pointer-events:none;transform:translate(-50%,-100%);font-size:17px;color:#ffe27a;text-shadow:0 0 2px #3a1c06,1px 1px 0 #3a1c06,-1px -1px 0 #3a1c06,1px -1px 0 #3a1c06,-1px 1px 0 #3a1c06;transition:transform 1.1s ease-out,opacity 1.1s ease-in;white-space:nowrap}.kholz.go{transform:translate(-50%,-190%);opacity:0}body.kfellon #dock,body.kfellon #klern{visibility:hidden}';
  document.head.appendChild(st);
  const S = () => window.G.S;
  const pName = p => { try { return p.kind === 'ghost' ? 'Wilma' : PEOPLE.name(p); } catch (e) { return p.first || '?'; } };
  const bLabel = b => SIM.bn(b) + (b.firma && b.firma.name ? ' \u201e' + b.firma.name + '\u201c' : '');
  const icon = h => { try { if (h.k === 'c' && window.AUTOKARTE) return AUTOKARTE.bild(h);   // AUTOKARTE
    if (h.k === 'p') { const p = h.ref; return portrait(p.kind === 'ghost' ? null : (window.PEOPLE && PEOPLE.lookNow ? PEOPLE.lookNow(p) : p.look), 'nett', p.kind === 'ghost', p); }
    const im = document.createElement('img'); im.alt = ''; im.src = thumb(h.k === 'b' ? h.ref.t : h.k === 'r' ? 'road_street' : (SIM.OBJB[h.ref.kind] || h.ref.kind)); return im; } catch (e) { return document.createElement('span'); } };
  const label = h => h.k === 'c' ? AUTOKARTE.label(h) /* AUTOKARTE */ : h.k === 'p' ? pName(h.ref) : h.k === 'b' ? bLabel(h.ref) : h.k === 'r' ? t('s_tp_strasse') : t('s_ob_' + h.ref.kind);
  const sub = h => h.k === 'c' ? AUTOKARTE.sub(h) /* AUTOKARTE */ : h.k === 'p' ? (h.ref.kind === 'ghost' ? t('s_tp_geist') /* 35-KAP */ : h.ref.queue && t('k_queue') !== 'k_queue' ? t('k_queue') : t('s_tp_person'))   /* WAHL: Zuzügler heißen nicht „Bewohner“ */ : h.k === 'b' ? (window.G.BDEF[h.ref.t].decor ? t('s_tp_deko') : t('s_tp_haus')) : h.k === 'r' ? t('s_tp_weg2') : t('s_tp_natur');
  let box = null, last = null;
  const close = () => { if (box) { box.remove(); box = null; } document.body.classList.remove('ktippon'); };   // AUTOKARTE: Lern-Karte kommt wieder
  addEventListener('pointerdown', e => { if (box && box.contains(e.target) && !(e.target.closest && e.target.closest('button'))) { close(); e.stopPropagation(); e.preventDefault(); return; }   // Tipp auf den Rand/Text schließt
    if (box && !box.contains(e.target)) { const pass = box.dataset.pass; close(); if (!pass) { e.stopPropagation(); e.preventDefault(); } } }, true);   // Straßen-Hinweis: Tipp daneben geht durch   // Tipp daneben schließt nur
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  const hint = () => { const s = S(); if (!s || s.flags.holdTip) return; s.flags.holdTip = 1; setTimeout(() => ui.toast && ui.toast(t('s_tp_hold')), 700); };   // Lern-Hinweis einmalig
  function objWin(o, cx, cy) {   // kleines Fensterchen am Tipp-Punkt: Verschieben (gratis) / Fällen / Mehrere fällen – POLISH: auch für gepflanzte/verschobene Bäume (o = Gebäude-Eintrag)
    close(); const isB = !!o.t, k = isB ? o.t : o.kind, mv = isB || !!SIM.OBJB[o.kind]; box = document.createElement('div'); box.id = 'tippwahl';
    const dk = 's_ob_d_' + k, ds = t(dk); box.innerHTML = '<div class="tw-h">' + esc(t('s_ob_' + k)) + '</div>' + (ds && ds !== dk ? '<p class="tw-p">' + esc(ds) + '</p>' : '');
    const mk = (id, txt, fn) => { const bt = document.createElement('button'); bt.id = id; bt.appendChild(icon(isB ? { k: 'b', ref: o } : { k: 'o', ref: o })); const sp = document.createElement('span'); sp.textContent = txt; bt.appendChild(sp); bt.onclick = ev => { ev.stopPropagation(); close(); fn(); }; box.appendChild(bt); };
    if (mv) mk('kobmv', t('s_tp_move'), () => { const b = isB ? o : SIM.objToB(o); if (b) ui.moveB(b); });
    const w = SIM.WOOD ? SIM.WOOD[k] || 0 : 0; mk('kobx', t(k === 'rock' ? 's_tp_weg' : 's_tp_fell') + (w && (!isB || o.nat) ? ' (+' + w + '\u00a0G)' : ''), () => fellO(o, cx, cy));
    if (k !== 'rock') mk('kobm', t('s_tp_many'), () => { many.start(); const r = fellO(o, cx, cy); many.add(r); });
    document.body.appendChild(box); placeBox(cx, cy); }
  // POLISH: Fällen mit Holzgeld-Anzeige (+G steigt über dem Baum auf)
  function holz(g, x, y) { if (!(g > 0)) return; try { const G = window.G, p = G.clientOf ? G.clientOf(x * 16 + 8, y * 16 + 8, 22) : [innerWidth / 2, innerHeight / 2]; const d = document.createElement('div'); d.className = 'kholz'; d.textContent = '+' + g + '\u00a0G'; d.style.left = Math.round(p[0]) + 'px'; d.style.top = Math.round(p[1]) + 'px'; document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('go'))); setTimeout(() => d.remove(), 1300); } catch (e) { /* egal */ } }
  function fellO(o, cx, cy) { const x = o.x, y = o.y, r = o.t ? SIM.fellB(o) : SIM.fell(o); if (r) { holz(typeof r === 'number' ? r : 0, x, y); ui.update && ui.update(); } return r; }
  // POLISH: „Mehrere fällen“ – Fäll-Modus wie Straßen-Abriss: Baum antippen oder mit dem Finger über Bäume ziehen; auf Wiese ziehen verschiebt die Karte; „Fertig“ beendet
  const many = (() => { let on = false, g = null, n = 0, gold = 0, bar = null;
    const trees = () => { const S0 = S(), L = []; for (const o of SIM.objs || []) if (o.kind !== 'rock' && !o.bs && SIM.objOk(o)) L.push(o); for (const b of S0.b) if (SIM.NATB && SIM.NATB[b.t] && b.t !== 'rock') L.push(b); return L; };
    const hitTree = (cx, cy) => { const G = window.G; if (!G.clientOf) return null; const a = G.clientOf(0, 0, 0), c = G.clientOf(16, 0, 0), k = Math.max(8, Math.hypot(c[0] - a[0], c[1] - a[1]));
      let best = null, bd = 1e9; for (const o of trees()) { const p = G.clientOf(o.x * 16 + 8, o.y * 16 + 8, 0), dx = cx - p[0], dy = cy - p[1]; if (Math.abs(dx) > k * 0.8 || dy > k * 0.45 || dy < -k * 2.4) continue; const d = dx * dx + (dy + k * 0.9) ** 2; if (d < bd) { bd = d; best = o; } } return best; };
    const upd = () => { if (!bar) return; bar.querySelector('.kf-t').innerHTML = '<b>' + esc(t('s_tp_many')) + '</b>' + esc(n ? t('s_tp_manyN', { n, g: gold }) : t('s_tp_manyH')); };
    const cut = (cx, cy) => { const o = hitTree(cx, cy); if (!o) return false; const r = fellO(o, cx, cy); if (r) { n++; if (typeof r === 'number') gold += r; upd(); } return !!r; };
    function start() { if (on) return; const G = window.G; if (G.ghost || G.tool) return; on = true; n = 0; gold = 0; ui.close && ui.close();
      if (!bar) { bar = document.createElement('div'); bar.id = 'kfell'; bar.innerHTML = '<div class="kf-t"></div><button class="pri" id="kfellok" type="button"></button>'; document.body.appendChild(bar); bar.querySelector('button').onclick = e => { e.stopPropagation(); stop(); }; }
      bar.querySelector('button').textContent = t('s_tp_fertig'); bar.hidden = false; document.body.classList.add('kfellon'); upd(); }
    function stop() { on = false; g = null; if (bar) bar.hidden = true; document.body.classList.remove('kfellon'); }
    const own = e => on && e.target && e.target.id === 'game';
    addEventListener('pointerdown', e => { if (!own(e)) return; e.stopPropagation(); e.preventDefault(); if (g) return; g = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, mode: cut(e.clientX, e.clientY) ? 'cut' : 'wait' }; }, true);
    addEventListener('pointermove', e => { if (!on || !g || e.pointerId !== g.id) return; e.stopPropagation(); const dx = e.clientX - g.x, dy = e.clientY - g.y; g.x = e.clientX; g.y = e.clientY;
      if (g.mode === 'wait' && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 10) { g.mode = cut(e.clientX, e.clientY) ? 'cut' : 'pan'; }
      if (g.mode === 'cut') { cut(e.clientX, e.clientY); return; }
      if (g.mode === 'pan') { const v = window.G.view, r = document.getElementById('game').getBoundingClientRect(); v.cam.x -= dx * v.VW / r.width; v.cam.y -= dy * v.VH / r.height; } }, true);
    const up = e => { if (!on || !g || e.pointerId !== g.id) return; e.stopPropagation(); g = null; }; addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
    setInterval(() => { if (on && (window.G.ghost || window.G.tool || document.getElementById('kdlg') || (window.REGIE && REGIE.busy))) stop(); }, 400);
    return { start, stop, get on() { return on; }, cut, add(r) { if (!r || !on) return; n++; if (typeof r === 'number') gold += r; upd(); } }; })();
  // WEGKARTE: Karte nennt den echten Weg-Typ (Straße, Feldweg, Zebrastreifen, Brücke, Steg, Kreuzung/Einmündung/Ampel) – „… entfernen“ + „… bauen“; beide Werkzeuge starten am angetippten Feld
  const wegTyp = h => { let k = -1, I = null; try { k = SIM.ter(h.x, h.y); } catch (e) { k = -1; } try { I = window.VERKEHR && h.x != null && VERKEHR.info(h.x, h.y); } catch (e) { I = null; }
    const n = I ? (I.lv >= 3 ? 'ampel' : I.typ === 'T' ? 'tkz' : 'kz') : k === 5 ? 'zebra' : k === 6 ? 'bruecke' : k === 7 ? 'steg' : k === 3 ? 'feldweg' : 'strasse';
    const bau = k === 3 || k === 7 ? 'road_dirt' : false && k === 5 && !I ? 'road_cross' : 'road_street'; return { n, I, bau }; };
  const tw = (k, fb) => { const v = t(k); return v && v !== k ? v : fb; };   // WEGKARTE: fehlt ein Text, bleibt der alte
  function roadWin(h, cx, cy) {   // kleines Fensterchen am Tipp-Punkt (hält das Spiel nicht an, Tipp daneben schließt)
    close(); box = document.createElement('div'); box.id = 'tippwahl'; box.dataset.pass = '1'; const W = wegTyp(h); box.dataset.weg = W.n; box.innerHTML = '<div class="tw-h">' + esc(tw('w_tk_' + W.n, t('s_tp_strasse'))) + '</div><p class="tw-p">' + esc(t('s_tp_road_d')) + '</p>';
    { const I = W.I; if (I) box.innerHTML = '<div class="tw-h">' + esc(tw('w_tk_' + W.n, t(I.typ === 'T' ? 'w_kz_t' : 'w_kz'))) + '</div><p class="tw-p">' + esc(t('w_kz_stufe', { n: I.lv, s: t('w_kz_lv' + Math.min(4, I.lv)) })) + '<br>' + esc(t('w_kz_autos', { n: I.autosGestern || I.autosHeute || 0, f: I.fussGestern || 0 })) + '<br>' + esc(t('w_kz_wachs')) + '</p>'; }   // WEG: Kreuzungs-Karte (E3)
    const at = id => setTimeout(() => { try { window.PLAN && h.x != null && window.G.tool === id && PLAN.set([h.x, h.y]); } catch (e) { /* egal */ } }, 0);   // WEGKARTE: Start = angetipptes Feld
    const mk = (id, ic, txt, tool) => { const bt = document.createElement('button'); bt.id = id; const im = document.createElement('img'); im.alt = ''; try { im.src = thumb(ic); } catch (e) { /* egal */ } bt.appendChild(im); const sp = document.createElement('span'); sp.textContent = txt; bt.appendChild(sp);
      bt.onclick = ev => { ev.stopPropagation(); close(); ui.close && ui.close(); ui._bm.pickTool(tool); at(tool); }; box.appendChild(bt); };
    mk('krdab', 'road_remove', tw('w_tkw_' + W.n, t('s_tp_road_go')), 'road_remove');
    mk('krdbau', W.bau, tw('w_tkb_' + W.bau, ui._bm.bName(W.bau)), W.bau);
    document.body.appendChild(box); placeBox(cx, cy); }
  // 29-WASSER: Wasserfeld antippen (ohne Werkzeug) → kleine Karte „Bach“/„Teich“/„See“ mit Zuschütten / Verlängern
  function wasserForm(x, y) { const MW = SIM.MW, MH = SIM.MH, W = k => k === 2 || k === 6 || k === 7, seen = new Set([y * MW + x]), st = [[x, y]]; let n = 0, x0 = x, x1 = x, y0 = y, y1 = y;
    while (st.length && n < 4000) { const [a, b] = st.pop(); n++; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b);
      for (const [c, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + c, Y = b + d, k = Y * MW + X; if (X < 0 || Y < 0 || X >= MW || Y >= MH || seen.has(k) || !W(SIM.ter(X, Y))) continue; seen.add(k); st.push([X, Y]); } }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, lang = Math.max(w, h) >= 2 * Math.min(w, h) && Math.max(w, h) >= 4, duenn = n / (w * h) < 0.45 && n >= 5;
    return { n, art: n >= 40 && !(lang && Math.min(w, h) <= 3) ? 'see' : lang || duenn ? 'bach' : 'teich' }; }
  function wasserWin(x, y, cx, cy) { close(); const f = wasserForm(x, y), C = id => (SIM.BDEF[id] && SIM.BDEF[id].cost) || 0;
    box = document.createElement('div'); box.id = 'tippwahl'; box.dataset.pass = '1'; box.dataset.wasser = f.art;
    box.innerHTML = '<div class="tw-h">' + esc(t('s_wk_' + f.art)) + '</div><p class="tw-p">' + esc(t('s_wk_n', { n: f.n })) + '<br>' + esc(t('s_wk_d')) + '</p>';
    const schutz = SIM.wasserSchutz ? SIM.wasserSchutz(x, y) : null; if (schutz) { const p = document.createElement('p'); p.className = 'tw-p'; p.style.color = '#8a1a10'; p.textContent = t(schutz); box.appendChild(p); }
    const mk = (id, ic, txt, tool) => { const bt = document.createElement('button'); bt.id = id; const im = document.createElement('img'); im.alt = ''; try { im.src = thumb(ic); } catch (e) { /* egal */ } bt.appendChild(im); const sp = document.createElement('span'); sp.textContent = txt; bt.appendChild(sp);
      bt.onclick = ev => { ev.stopPropagation(); close(); ui.close && ui.close(); ui._bm.pickTool(tool); setTimeout(() => { try { window.PLAN && window.G.tool === tool && PLAN.set([x, y]); } catch (e) { /* egal */ } }, 0); }; box.appendChild(bt); };
    mk('kwfill', 'water_fill', t('s_wk_fill', { g: C('water_fill') }), 'water_fill');
    mk('kwmore', 'pond', t('s_wk_more', { g: C('pond') }), 'pond');
    document.body.appendChild(box); placeBox(cx, cy); return true; }
  function chooser(hits, cx, cy, open) { close(); box = document.createElement('div'); box.id = 'tippwahl';
    box.innerHTML = '<div class="tw-h">' + esc(t('s_tp_wahl')) + '</div>';
    for (const h of hits) { const bt = document.createElement('button'); bt.appendChild(icon(h)); const sp = document.createElement('span'); sp.innerHTML = esc(label(h)) + '<i>' + esc(sub(h)) + '</i>'; bt.appendChild(sp);
      bt.onclick = ev => { ev.stopPropagation(); close(); if (h.k === 'c') AUTOKARTE.karte(h, cx, cy); /* AUTOKARTE */ else if (h.k === 'o' || natB(h)) objWin(h.ref, cx, cy); else if (h.k === 'r') roadWin(h, cx, cy); else open(h, 1); }; box.appendChild(bt); }   // WAHL: 1 = ausdrücklich gewählt – Zuzügler öffnen ihre Akte, nicht die Ankunfts-Tafel
    document.body.appendChild(box); placeBox(cx, cy); }
  const natB = h => h && h.k === 'b' && SIM.NATB && !!SIM.NATB[h.ref.t];   // POLISH: gepflanzte/verschobene Bäume
  let held = null, pd = [innerWidth / 2, innerHeight / 2]; addEventListener('pointerdown', e => { pd = [e.clientX, e.clientY]; }, true);   // POLISH: Halten ohne Ziehen
  function placeBox(cx, cy) { document.body.classList.add('ktippon');   // AUTOKARTE: offene Lern-/Hinweis-Karte (#klern) solange ausblenden – nichts überlappt
    { const bx = box, t0 = performance.now(); bx.addEventListener('click', e => { if (performance.now() - t0 < 450) { e.stopPropagation(); e.preventDefault(); } }, true); }   // POLISH: der Klick vom Antippen selbst (Fenster liegt unter dem Finger) löst keinen Knopf aus – sonst verschob ein Tipp auf den Baum ihn sofort
    // WEGKARTE: feste Knöpfe (linke Leiste Lupe/Glocke/Zeitung/Fall-Tafel/angeheftete Personen, Pause/Tempo, Kopfleiste) nie überdecken – Karte daneben/darunter, notfalls schmaler; der Finger bleibt frei
    const W = innerWidth, H = innerHeight, m = 8, vis = e => { if (!e || box.contains(e) || !e.getClientRects().length) return false; const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; };   /* WEGKARTE: feste Knöpfe sind position:fixed (offsetParent = null) */
    const hard = ['fi-btn', 'nw-bell', 'mo-gzb', 'k2fb', 'kpins', 'hpause', 'htempo', 'hband', 'hinfo', 'speed', 'top'].map(i => document.getElementById(i)).filter(vis).map(e => e.getBoundingClientRect()).filter(q => q.width > 4 && q.height > 4);
    const soft = [...document.querySelectorAll('button, #goal')].filter(vis).map(e => e.getBoundingClientRect()).filter(q => q.width > 4);
    const cut = (q, x, y, w, h, g) => !(x + w <= q.left - g || x >= q.right + g || y + h <= q.top - g || y >= q.bottom + g);
    const rail = hard.filter(q => q.right < W / 2 && q.top > 60).reduce((a, q) => Math.max(a, q.right + 6), m);   // rechte Kante der linken Knopf-Spalte
    const pick = () => { const r = box.getBoundingClientRect(), w = r.width, h = r.height, xs = [cx + 16, cx - 16 - w, rail, W - m - w, (W - w) / 2], ys = [cy - h / 2, cy - 44 - h, cy + 28, m, H - m - h, (H - h) / 2];
      let best = null; for (const x0 of xs) for (const y0 of ys) { const x = Math.max(m, Math.min(W - m - w, x0)), y = Math.max(m, Math.min(H - m - h, y0)); if (hard.some(q => cut(q, x, y, w, h, 4))) continue;
        const s = (cx > x - 12 && cx < x + w + 12 && cy > y - 12 && cy < y + h + 12 ? 1000 : 0) + soft.filter(q => cut(q, x, y, w, h, 0)).length * 50 + Math.abs(x - x0) / 20 + Math.hypot(x + w / 2 - cx, y + h / 2 - cy) / 40;
        if (!best || s < best.s) best = { x, y, s }; } return best; };
    let p = pick(); if (!p || p.s >= 50) { const r0 = box.getBoundingClientRect(), ww = Math.max(170, Math.min(r0.width, W - rail - m)); if (ww < r0.width - 1) { box.style.maxWidth = Math.round(ww) + 'px'; box.style.minWidth = '0'; const p2 = pick(); if (p2 && (!p || p2.s < p.s)) p = p2; } }
    if (!p) { const r = box.getBoundingClientRect(); p = { x: Math.max(rail, Math.min(W - m - r.width, cx + 16)), y: Math.max(m, Math.min(H - m - r.height, cy + 28)) }; }
    box.style.left = Math.round(p.x) + 'px'; box.style.top = Math.round(p.y) + 'px'; }
  window.TIPP = {
    tap(hits, cx, cy, open) { try { close(); hits = (hits || []).filter(h => h.k !== 'o' || SIM.objOk(h.ref)); if (hits.length > 1) hits = hits.filter(h => h.k !== 'r'); if (!hits.length) return false;
      if (hits.some(h => h.k === 'b' || h.k === 'o')) hint();
      if (hits.length > 1 && hits.every(h => h.k === 'o' || natB(h))) { objWin(hits[0].ref, cx, cy); return true; }   // POLISH: dichter Wald – nur Bäume getroffen: gleich das Baum-Fenster des vordersten, keine Auswahl-Liste
      if (hits.length === 1) { const h = hits[0]; if (h.k === 'o' || natB(h)) { objWin(h.ref, cx, cy); return true; } if (h.k === 'r') { roadWin(h, cx, cy); return true; } if (h.k === 'c') return !!(window.AUTOKARTE && AUTOKARTE.karte(h, cx, cy)); /* AUTOKARTE */ return false; }
      last = { hits, open, cx, cy }; chooser(hits, cx, cy, open); return true; } catch (e) { console.warn(e); close(); return false; } },
    hold(hits) { try { const G = window.G; if (G.ghost || G.tool || document.getElementById('kdlg')) return false;
      const h = (hits || []).find(x => x.k === 'b' ? !G.BDEF[x.ref.t].paint && !G.BDEF[x.ref.t].hidden : x.k === 'o' && SIM.objOk(x.ref) && SIM.OBJB[x.ref.kind]); if (!h) return false;
      close(); ui.close && ui.close(); const b = h.k === 'o' ? SIM.objToB(h.ref) : h.ref; if (!b) return false; ui.moveB(b); if (!G.ghost) { if (h.k === 'o') SIM.bToObj(b, h.ref); return false; }
      held = { b, o: h.k === 'o' ? h.ref : null, nat: h.k === 'o' || natB(h), x: G.ghost.x, y: G.ghost.y, r: SIM.rot, cx: pd[0], cy: pd[1] };   // POLISH
      S().flags.holdTip = 1; try { navigator.vibrate && navigator.vibrate(15); } catch (e) { /* egal */ } return true; } catch (e) { console.warn(e); return false; } },
    drop() { const G = window.G; let ok = false; const hd = held; held = null;
      if (hd && G.ghost && G.ghost.x === hd.x && G.ghost.y === hd.y && SIM.rot === hd.r) {   // POLISH: gehalten ohne Ziehen → nichts verschieben (kostet nichts), bei Natur das Baum-Fenster
        try { ui.endPlacing(); } catch (e) { /* egal */ } try { SIM.relocEnd(); } catch (e) { /* egal */ } if (hd.o) SIM.bToObj(hd.b, hd.o); ui.update && ui.update();
        if (hd.nat) objWin(hd.o && SIM.objOk(hd.o) ? hd.o : hd.b, hd.cx, hd.cy); else if (ui.binfo && G.S.b.includes(hd.b)) ui.binfo(hd.b); return false; }
      try { if (G.ghost && G.canGhost() && S().gold >= SIM.moveCost()) ok = !!(SIM.mitSelbst ? SIM.mitSelbst(() => G.confirmGhost()) : G.confirmGhost()); }   /* 31-WUNSCH2 */ catch (e) { ok = false; }
      try { ui.endPlacing(); } catch (e) { /* egal */ } try { SIM.relocEnd(); } catch (e) { /* egal */ } if (!ok) ui.toast && ui.toast(t('s_tp_back')); ui.update && ui.update(); return ok; },
    show(el, cx, cy) { close(); box = el; document.body.appendChild(box); placeBox(cx, cy); }, icon, wasser: (x, y, cx, cy) => { try { return wasserWin(x, y, cx, cy); } catch (e) { console.warn(e); close(); return false; } },   /* 29-WASSER */   // AUTOKARTE: fremde Karte im selben Fensterchen
    get open() { return !!box; }, close, fellO, many,   // POLISH
    pick(k, t) { const L = last; if (!box || !L) return false; const h = L.hits.find(x => x.k === k && (!t || (x.ref && x.ref.t === t))); if (!h) return false; close(); if (h.k === 'c') AUTOKARTE.karte(h, L.cx, L.cy); /* AUTOKARTE */ else if (h.k === 'o') objWin(h.ref, L.cx, L.cy); else if (h.k === 'r') roadWin(h, L.cx, L.cy); else L.open(h); return true; },   // für Test-Bots
  };
})();

// WEG: Lern-Karte „Straße“ auch, wenn „Bauen + Weg“ die Zufahrt gebaut hat (lern.js zählt sonst nur das Weg-Werkzeug)
(function hookWeg() { if (!window.G || !G.on) return setTimeout(hookWeg, 300); G.on('event', e => { if (e && e.type === 'weg') try { window.LERN && LERN.done && LERN.done('strasse'); } catch (er) { /* egal */ } }); })();

// STAT: Statistik-Block im Gebäude-Fenster (und Flächen-Fenster): Einnahmen, Unterhalt, Plus pro Sekunde, heute/gestern, Kunden, Auslastung, 7-Tage-Balken
// Werte aus SIM.bStat / SIM.flStat (sim.js // STAT). Eigener Takt 2×/s, nur der Block wird neu geschrieben (Fenster bleibt ruhig).
(() => {
  const en = () => window.LANG === 'en' || document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const loc = () => en() ? 'en' : 'de-AT';
  const fS = v => { const a = Math.abs(v); if (a < 0.0005) return '0'; const n = a >= 0.95 ? 1 : a >= 0.0095 ? 2 : 3; return (v >= 0 ? '+' : '−') + a.toLocaleString(loc(), { minimumFractionDigits: n, maximumFractionDigits: n }); };
  const fG = v => (v >= 0.5 ? '+' : v <= -0.5 ? '−' : '') + String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.') + '\u00a0G';
  const coin = () => window.SKIN && SKIN.img ? SKIN.img('coin', 1.3, 'kst-c') : '<i class="kst-c kst-cc"></i>';
  const css = () => { if (document.getElementById('kst-css')) return; const st = document.createElement('style'); st.id = 'kst-css';
    st.textContent = '#sheet .kst{margin:5px 0 6px;padding:5px 7px 4px;border:2px solid rgba(74,42,18,.35);border-radius:8px;background:rgba(255,246,214,.55)}'
      + '#sheet .kst-r{display:flex;align-items:flex-end;gap:4px 10px;flex-wrap:wrap}#sheet .kst-r>span{display:flex;flex-direction:column;min-width:0;line-height:1.05}'
      + '#sheet .kst-r small{font-size:12px;opacity:.75;white-space:nowrap}#sheet .kst-r b{font-weight:400;font-size:16px;white-space:nowrap}#sheet .kst-r .kst-n b{font-size:19px;display:flex;align-items:center;gap:3px}'
      + '#sheet .kst .p{color:#2f7a2a}#sheet .kst .m{color:#b0362a}#sheet .kst .o{color:#7a5a2a}'
      + '#sheet .kst-c{flex:none;image-rendering:pixelated;vertical-align:-2px}#sheet .kst-cc{display:inline-block;width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff3a0,#f2c230 55%,#b07a10);box-shadow:0 0 0 1px #6b4a12}'
      + '#sheet .kst-v{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end}#sheet .kst-b{display:flex;align-items:flex-end;gap:2px;height:22px;padding:0 1px;border-bottom:1px solid rgba(74,42,18,.45)}'
      + '#sheet .kst-b i{display:block;width:6px;min-height:2px;border-radius:1px 1px 0 0;background:#5aa64a}#sheet .kst-b i.m{background:#c8503c}#sheet .kst-b i.h{opacity:.45}'
      + '#sheet h2 .kst-lv{display:inline-block;white-space:nowrap;font-size:15px;line-height:1.2;padding:1px 7px;margin-left:2px;border:2px solid rgba(74,42,18,.4);border-radius:7px;background:rgba(255,236,170,.7);color:#7a4a10;text-shadow:none;vertical-align:3px}'
      + '#sheet .kbw .row.kft{flex-wrap:wrap!important;margin-top:6px}#sheet .kbw .row.kft button{white-space:normal!important;width:100%;min-height:48px;text-align:left;display:flex;flex-direction:column;align-items:flex-start;gap:1px;padding:5px 10px!important}#sheet .row.kft b{font-weight:400;font-size:15px}#sheet .row.kft small{font-size:12px;line-height:1.25;opacity:.85}'   /* FIRMTEXT */
      + '#sheet .kst-s{margin:3px 0 0!important;font-size:13px;line-height:1.25;opacity:.85}';
    document.head.appendChild(st); };
  const bars = v => { if (!v || !v.length) return ''; const a = v.slice(-7), mx = Math.max(1e-6, ...a.map(x => Math.abs(x[0]))); return '<span class="kst-v"><span class="kst-b" aria-hidden="true">' + a.map(x => '<i class="' + (x[0] < 0 ? 'm' : '') + (x[1] ? ' h' : '') + '" style="height:' + Math.max(2, Math.round(Math.abs(x[0]) / mx * 20)) + 'px"></i>').join('') + '</span><small>' + esc(L('Verlauf', 'History')) + '</small></span>'; };
  function html(o) {
    if (!o || o.kind === 'none') return '';
    if (o.leer) return '';   // „Steht leer“ steht schon in den Zeilen darunter
    const deko = o.kind === 'deko', home = o.kind === 'home', sp = window.G && G.S ? Math.max(1, G.S.speed || 1) : 1, ps = L('/s', '/s') + (sp > 1 ? ' (' + sp + '×)' : '');
    const cell = (lab, v, cls, extra) => '<span' + (extra ? ' class="' + extra + '"' : '') + '><small>' + esc(lab) + '</small><b class="' + cls + '">' + (extra ? coin() : '') + esc(fS(v)) + '</b></span>';
    let r = '';
    if (deko && o.upD > 0) r += cell(L('Unterhalt', 'Upkeep') + ' ' + ps, -o.upS, 'm');
    else if (deko) r += '<span><small>' + esc(L('Unterhalt', 'Upkeep')) + '</small><b class="p">' + esc(L('keiner', 'none')) + '</b></span>';
    if (!deko) r += cell((o.netS >= 0 ? L('Plus', 'Profit') : L('Minus', 'Loss')) + ' ' + ps, o.netS, o.netS >= 0 ? 'p' : 'm', 'kst-n');   /* 49-FIRMA: Einnahmen, Unterhalt und Plus sagten dasselbe – nur das Ergebnis bleibt groß */
    const gz = !o.fl && !(deko && !(o.upD > 0)), tg = (lab, v) => '<span><small>' + esc(lab) + '</small><b class="' + (v == null || Math.abs(v) < 0.5 ? 'o' : v > 0 ? 'p' : 'm') + '">' + esc(v == null ? '–' : fG(v)) + '</b></span>'; if (gz) r += tg(L('Heute', 'Today'), o.heute) + tg(L('Gestern', 'Yesterday'), o.gestern);
    if (deko && o.n != null) r += '<span><small>' + esc(L('Wirkt auf', 'Reaches')) + '</small><b class="p">' + esc(L(o.n + (o.n === 1 ? ' Haus · ' : ' Häuser · ') + o.p + ' Bew.', o.n + (o.n === 1 ? ' home · ' : ' homes · ') + o.p + ' res.')) + '</b></span>';
    const v = (o.verlauf || []).map(x => [x, 0]); if (v.length && !o.fl) v.push([o.heute, 1]);
    if (v.length >= 2) r += bars(v);
    const s = [];
    if (o.fl) s.push(L('Pro Tag ', 'Per day ') + fG(-o.upD));
    if (o.kunden != null) s.push(L('Kunden ' + o.kunden + ' (gestern ' + o.kundenY + ')', 'Customers ' + o.kunden + ' (yesterday ' + o.kundenY + ')'));
    if (o.ausl != null) s.push(L('Auslastung ', 'Utilization ') + o.ausl + '\u00a0%');
    if (!deko && o.upS > 0 && o.inS > 0) s.push(L('Unterhalt ', 'Upkeep ') + fS(-o.upS) + '/s');
    if (deko && o.anz) s.push(L('Anziehung +', 'Appeal +') + (+o.anz).toLocaleString(loc()) + ' · ' + L(o.rad + ' Felder', o.rad + ' tiles'));
    if (o.zu) s.unshift(L('Steht still', 'Not running'));
    if (o.firma) s.push(L('mit Firma', 'incl. company'));
    return '<div class="kst-r">' + r + '</div>' + (s.length ? '<p class="kst-s">' + esc(s.map(x => x.replace(/ /g, '\u00a0')).join(' · ')) + '</p>' : '');
  }
  let iv = 0;
  const fill = () => { const el = document.querySelector('#sheet .kst[data-stk]'); if (!el) { clearInterval(iv); iv = 0; return; }
    const k = el.dataset.stk, o = window.SIM ? (k[0] === 'f' ? (SIM.flStat && SIM.flStat(+k.slice(1))) : (SIM.bStat && SIM.bStat(+k))) : null, h0 = html(o), kk = h0 && k[0] !== 'f' && ui.ketteHtml ? ui.ketteHtml(+k) : '', h = h0 + kk + (h0 && k[0] !== 'f' && window.BILDUNG ? (() => { try { return BILDUNG.cardHtml(+k); } catch (e) { return ''; } })() : '') + (h0 && k[0] !== 'f' && window.VERK ? (() => { try { return VERK.cardHtml(+k); } catch (e) { return ''; } })() : '') /* 29-VERK */ + (h0 && k[0] !== 'f' && window.TANKEN ? TANKEN.cardHtml(+k) : '');   /* 29-TANK */   // KETTE · 29-EDU: Lage-Zeilen + Schlüsselstelle
    ui._kkeOn = !!kk; if (!el._kke && ui.ketteClick) { el._kke = 1; el.addEventListener('click', ui.ketteClick); }   // KETTE
    if (el._h !== h) { el._h = h; el.innerHTML = h; } el.hidden = !h; };
  const start = () => { css(); fill(); if (!iv) iv = setInterval(fill, 500); };
  const prefix = () => { try { return t('s_bi_kunden', { n: 0, y: 0, e: 0 }).slice(0, 6); } catch (e) { return '\u0000'; } };
  const boot = () => { if (!window.ui) return setTimeout(boot, 60);
    const zwei = () => { if (window.BF49 && BF49.an()) return false; /* 49-FIRMA: schmale Leiste = eine Spalte */ try { return matchMedia('(max-height:480px) and (min-width:640px)').matches; } catch (e) { return false; } };   // wie .kbw: zwei Spalten nur im flachen Querformat → Block rechts oben, links bleibt Platz für Knöpfe
    ui.statPh = (b, col) => { if (!!col !== zwei()) return ''; const o = window.SIM && SIM.bStat ? SIM.bStat(b) : null; return o && o.kind !== 'none' ? '<div class="kst" data-stk="' + b.id + '"></div>' : ''; };
    ui.statFlPh = id => '<div class="kst" data-stk="f' + id + '"></div>';
    ui.statLines = ls => { const pf = prefix(); return (ls || []).filter(l => String(l).indexOf(pf) !== 0); };
    ui.statFill = start;
    ui.statKurz = b => { const o = window.SIM && SIM.bStat ? SIM.bStat(b) : null; if (!o || o.kind === 'none' || o.leer) return ''; return o.kind === 'deko' ? L('Unterhalt ', 'Upkeep ') + fS(-o.upS) + '/s' : (o.netS >= 0 ? L('Plus ', 'Profit ') : L('Minus ', 'Loss ')) + fS(o.netS) + '\u00a0G/s'; };
    ui._statHtml = html; };
  boot();
})();

// LADEN-START
// LADEN: „Läden & Betriebe“ (Kasse → erster Knopf mit Live-Zeile, Suche) – Reiter Übersicht · Zusammenhänge · Firmen. Ersetzt die Liste „Betriebe & Firmen“ (früher // FIRMEN).
// Konzept „Laeden Uebersicht Konzept.md“ Schritte 1–5 + Warteschlange „Reiter Zusammenhänge“. Liest nur: SIM.betriebe/bStat/DB, G.ketteInfo, SIM.KETTE, BAUANTRAG.gruender* – keine Firmen-Logik.
// Leistung: Daten 1× beim Öffnen + alle 2 s; Zeilen (52 px, fest) werden einmal gebaut und beim Sortieren/Filtern nur umgehängt; alle 2 s nur Zahlen der sichtbaren Zeilen; keine Porträts.
(() => {
  const en = () => window.LANG === 'en' || document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const num = v => String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, en() ? ',' : '.');
  const sg = v => (v >= 0.5 ? '+' : v <= -0.5 ? '−' : '') + num(v);
  const $ = id => document.getElementById(id), GG = () => window.G;
  const tx = (k, o, fb) => { try { const v = t(k, o); return v && v !== k ? v : fb; } catch (e) { return fb; } };
  const U = () => ui._bm, nm = tp => { try { return U().bName(tp); } catch (e) { return tp; } }, th = tp => { try { return U().thumb(tp); } catch (e) { return ''; } };
  const gut = g => tx('s_gut_' + g, null, g);
  const RH = 52, LSK = 'fogwick_laden';
  const SORTS = ['prob', 'plusH', 'plusN', 'ausl', 'name'], BES = ['alle', 'stadt', 'pacht', 'firma'], ARTS = ['alle', 'essen', 'laeden', 'freizeit', 'betriebe'];
  const SORT_T = { prob: ['Probleme', 'Problems'], plusH: ['Plus hoch', 'Profit high'], plusN: ['Plus niedrig', 'Profit low'], ausl: ['Auslastung', 'Busiest'], name: ['A–Z', 'A–Z'] };
  const BES_T = { alle: ['Alle', 'All'], stadt: ['Stadt', 'Town'], pacht: ['Verpachtet', 'Leased'], firma: ['Firma', 'Company'] };
  const ART_T = { alle: ['Alle', 'All'], essen: ['Essen', 'Food'], laeden: ['Läden', 'Shops'], freizeit: ['Freizeit', 'Leisure'], betriebe: ['Betriebe', 'Works'] };
  const TAB_T = { ueb: ['Übersicht', 'Overview'], zus: ['Zusammenhänge', 'Connections'], fir: ['Firmen', 'Companies'] };
  const st0 = (() => { try { return JSON.parse(localStorage.getItem(LSK) || '{}') || {}; } catch (e) { return {}; } })();
  let tab = 'ueb', sortK = SORTS.includes(st0.s) ? st0.s : 'prob', bes = BES.includes(st0.b) ? st0.b : 'alle', art = 'alle', nurP = false;
  const merke = () => { try { localStorage.setItem(LSK, JSON.stringify({ s: sortK, b: bes })); } catch (e) { /* egal */ } };
  let rows = [], byId = new Map(), order = [], lang0 = '', iv = 0, ver = 0, lastScroll = 0, tOpen = 0, back = null, lastClose = null, zusSig = [], zusTok = 0, kopfSig = {};
  const els = new Map(), elsF = new Map();

  // ---------- gezeichnete Symbole (Pixel, einmal je Sitzung) ----------
  const PAL = { K: '#3a2410', B: '#3f6fb0', b: '#6f9bd6', Y: '#f2c84b', y: '#fbe38a', R: '#b8453a', G: '#3f9a35', g: '#8fd070', N: '#8d8472', n: '#c9c0ae', L: '#dba95e', l: '#f0c888', D: '#9a6a2c', W: '#fff6da', O: '#e08a2a', r: '#c8402c', o: '#f2a35a', T: '#5aa64a', S: '#7a2016', E: '#26641f' };
  const icC = {};
  function pix(key, map, pal) { if (icC[key] != null) return icC[key]; const w = Math.max.apply(null, map.map(r => r.length)), h = map.length, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    map.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.' || ch === ' ') continue; x.fillStyle = (pal && pal[ch]) || PAL[ch] || '#000'; x.fillRect(i, j, 1, 1); } });
    try { return (icC[key] = c.toDataURL()); } catch (e) { return (icC[key] = ''); } }
  const M_WAP = ['.KKKKKKKKK.', 'KBBbBYBBbBK', 'KBbBBYBBBBK', 'KBBBBYBBBBK', 'KYYYYYYYYYK', 'KRRRRYRRRRK', 'KRRRRYRRRRK', '.KRRRYRRRK.', '.KRRRYRRRK.', '..KRRYRRK..', '...KKYKK...', '....KKK....'];
  const M_KEY = ['..KKKK......', '.KYyyYK.....', 'KYyKKYYK....', 'KYK..KYK....', 'KYYKKYYKKKKK', '.KYYYYyyyYYK', '..KKKKKYKYKK', '......KYKYK.', '......KKKKK.'];
  const M_SIG = ['KKKKKKKKKKKK', 'KK.K.....K..', 'KK.K.....K..', 'KKKKKKKKKKKK', 'KKKCCCCCCCCK', 'KKKCWWCWWWCK', 'KKKCCCCCCCCK', 'KKKCWWWWCCCK', 'KKKCCCCCCCCK', 'KK.KKKKKKKKK', 'KK..........', 'KK..........'];
  const M_BOX = ['.KKKKKKKKKK.', 'KAAaAAAAaAAK', 'KKKKKKKKKKKK', 'KDLLLLlllldK', 'KDLLLLlllldK', 'KDDDDDdddddK', 'KDLLLLlllldK', 'KDLLLLlllldK', 'KDDDDDdddddK', 'KKKKKKKKKKKK'];
  const M_UP = ['....K....', '...KCK...', '..KCcCK..', '.KCCcCCK.', 'KKKCcCKKK', '..KCcCK..', '..KCCCK..', '..KKKKK..'];
  const M_EQ = ['.....K...', '.....KK..', 'KKKKKKCK.', 'KCcccCCCK', 'KKKKKKCK.', '.....KK..', '.....K...'];
  const M_ARR = ['.........K....', '.........KK...', 'KKKKKKKKKKCK..', 'KCccccccccCCK.', 'KCCCCCCCCCCCCK', 'KCCCCCCCCCCCK.', 'KKKKKKKKKKCK..', '.........KK...', '.........K....'];
  const M_ARX = ['.........N....', '.........NN...', 'NN.NN.NN.NnN..', 'Nn.nn.nn.nnnN.', 'Nn.nn.nn.nnnnN', 'Nn.nn.nn.nnnN.', 'NN.NN.NN.NnN..', '.........NN...', '.........N....'];
  const IC = {
    stadt: () => pix('stadt', M_WAP), pacht: () => pix('pacht', M_KEY), leer: () => pix('leer', M_WAP, { B: '#b9b1a0', b: '#d2cbbb', R: '#a39a88', Y: '#e4dccb' }),
    firma_stadt: () => pix('fs', M_SIG, { C: '#3f6fb0' }), firma_bew: () => pix('fb', M_SIG, { C: '#b8453a' }),
    box: c => c === 'g' ? pix('bxg', M_BOX, { A: '#3f9a35', a: '#8fd070', d: '#9a6a2c', l: '#dba95e' }) : c === 'y' ? pix('bxy', M_BOX, { A: '#e0b020', a: '#fbe38a', d: '#8d8472', l: '#c9c0ae' }) : pix('bxr', M_BOX, { A: '#8d8472', a: '#c9c0ae', D: '#7d7566', L: '#b9b1a0', l: '#b9b1a0', d: '#7d7566' }),
    trend: v => v > 0 ? pix('tu', M_UP, { C: '#3f9a35', c: '#8fd070' }) : v < 0 ? pix('td', M_UP.slice().reverse(), { C: '#c8402c', c: '#f2a35a' }) : pix('te', M_EQ, { C: '#8d8472', c: '#c9c0ae' }),
    arr: c => c === 'x' ? pix('ax', M_ARX) : pix('a' + c, M_ARR, c === 'g' ? { C: '#3f9a35', c: '#8fd070' } : c === 'y' ? { C: '#e0b020', c: '#fbe38a' } : { C: '#c8402c', c: '#f2a35a' }),
  };

  // Vorschaubilder: je Gebäudeart EINE CSS-Regel (Bild wird einmal entschlüsselt, Zeilen tragen nur data-th). ui._bm.thumb zeichnet beim ersten Mal – deshalb nach und nach, höchstens ~5 ms je Bild; Liste und Schaubild stehen sofort.
  const thOk = new Set(), thQ = []; let thRaf = 0, thCss = null;
  function thWork() { thRaf = 0; const t0 = performance.now(); if (!thCss) { thCss = document.createElement('style'); thCss.id = 'lad-th-css'; document.head.appendChild(thCss); }
    while (thQ.length && performance.now() - t0 < 5) { const tp = thQ.shift(), u = th(tp); thOk.add(tp); if (u) try { thCss.sheet.insertRule('#sheet .lad-ti[data-th="' + tp + '"]{background-image:url(' + u + ')}', thCss.sheet.cssRules.length); } catch (e) { /* egal */ } } if (thQ.length) thRaf = requestAnimationFrame(thWork); }
  const thI = (tp, cls) => { if (!thOk.has(tp) && /^[\w-]+$/.test(tp)) { if (!thQ.includes(tp)) thQ.push(tp); if (!thRaf) thRaf = requestAnimationFrame(thWork); } return '<i class="lad-ti' + (cls ? ' ' + cls : '') + '" data-th="' + esc(tp) + '"></i>'; };

  // ---------- Daten (1× beim Öffnen, danach alle 2 s) ----------
  const CAT = c => c === 'food' ? 'essen' : c === 'shops' || c === 'services' ? 'laeden' : c === 'fun' ? 'freizeit' : 'betriebe';
  const STC = ['r', 'r', 'o', 'o', 'y', 'g'];   // Ampel je Stufe: 0 zu/kein Weg · 1 leer · 2 Personal · 3 Ware fehlt · 4 Hinweis · 5 läuft rund
  function daten() {
    const g = GG(), S = g.S, out = [], m = new Map(); let B = []; try { B = SIM.betriebe() || []; } catch (e) { B = []; } for (const x of B) m.set(x.id, x);
    for (const b of S.b) { let d; try { d = SIM.DB(b); } catch (e) { d = g.BDEF[b.t]; } if (!d || !d.gewinn || d.fixed) continue; const x = m.get(b.id), leer = b.betrieb === 'leer'; if (!x && !leer) continue;
      let st = null; try { st = SIM.bStat(b); } catch (e) { st = null; } st = st || {};
      const o = { id: b.id, t: b.t, name: x ? x.name : (SIM.bn ? SIM.bn(b) : nm(b.t)), geb: x ? x.geb : '', art: x ? x.art : 'leer', firma: !!(x && x.firma), flv: x ? x.flv : 0, owner: x && x.owner ? x.owner.name : '', anteil: x ? x.anteil : null,
        plus: x ? (x.plusTag || 0) : 0, zu: !!(b.closed || b.ohneWeg), leer, cat: CAT((g.BDEF[b.t] || d).cat), kn: null, ausl: null, erz: 0, ware: null, w7: st.verlauf || [] };
      o.bes = o.art === 'pacht' ? 'pacht' : o.firma ? 'firma' : 'stadt';
      if (!leer && !o.zu) { if (d.rooms) { o.kn = b.gaeste || 0; o.ausl = st.ausl || 0; } else if (st.kunden != null) { o.kn = st.kundenY || st.kunden || 0; o.ausl = st.ausl || 0; }
        else if (d.macht) { o.erz = 1; o.kn = b.verkauft || 0; o.ausl = b.lager > 0 ? 100 * (b.verkauft || 0) / b.lager : 0; } else if (d.farm) { o.erz = 1; o.kn = Math.round(b.prod || 0); o.ausl = b.absatz != null ? b.absatz * 100 : 0; } }
      { const v = o.w7, n = v.length; o.trend = 0; if (n >= 2) { let a = 0; for (let i = 0; i < n - 1; i++) a += v[i]; a /= n - 1; const df = v[n - 1] - a, thr = Math.max(1, Math.abs(a) * 0.1); o.trend = df > thr ? 1 : df < -thr ? -1 : 0; } }
      let I = null; if (!leer && !o.zu) try { I = g.ketteInfo ? g.ketteInfo(b) : null; } catch (e) { I = null; }
      let hart = null, weich = null, rohF = false; if (I && !I.erz) { o.ware = I.col; hart = I.goods.find(q => !q.ok && q.f < 1); weich = I.goods.find(q => !q.ok); } else if (I && I.erz && I.roh) { o.ware = I.rohOk ? 'g' : 'r'; rohF = !I.rohOk; }
      const gr = x ? x.gruende || [] : [], pers = gr.includes('personal');
      if (o.zu) { o.st = 0; o.grund = b.ohneWeg ? L('kein Weg', 'no road') : L('geschlossen', 'closed'); }
      else if (leer) { o.st = 1; o.grund = L('steht leer', 'stands empty'); }
      else if (pers) { o.st = 2; o.grund = L('fehlt Personal', 'short-staffed') + ((b.staff || 0) < (d.jobs || 1) ? ' ' + (b.staff || 0) + '/' + (d.jobs || 1) : ''); }
      else if (rohF) { o.st = 3; o.grund = L('Rohware fehlt', 'no raw goods'); }
      else if (hart) { o.st = 3; o.grund = L(gut(hart.g) + ' fehlt', 'no ' + gut(hart.g)); }
      else if (gr.includes('zuliefer')) { o.st = 4; o.grund = L('kein Zulieferer im Ort', 'no local supplier'); }
      else if (weich) { o.st = 4; o.grund = L(gut(weich.g) + ' fehlt', 'no ' + gut(weich.g)); }
      else if (I && !I.erz && I.sup === 'import') { o.st = 4; o.grund = L('Ware von auswärts', 'goods from out of town'); }
      else if (gr.includes('konkurrenz')) { o.st = 4; o.grund = L('Konkurrenz im Ort', 'competition in town'); }
      else if (gr.includes('flaute')) { o.st = 4; o.grund = L('schlechter Monat', 'slow month'); }
      else { o.st = 5; o.grund = L('läuft rund', 'running smoothly'); }
      o.col = STC[o.st];
      if (x && x.firma && !o.zu) { const ws = x.warn || 0, neg = (x.gruendeT || []).find(q => /−/.test(q));   // Firmen-Warnstufen und -Gründe (sim.js // FIRMA26) nur lesen: Grund + Ampel
        if (ws >= 1 || (neg && o.st === 5)) { const stW = ws >= 3 ? 1 : ws === 2 ? 2 : 4; if (stW < o.st) { o.st = stW; o.col = ws >= 3 ? 'r' : ws === 2 ? 'o' : 'y'; o.grund = neg || (ws >= 2 ? L('Firma in Not', 'company in trouble') : L('Firma schwächelt', 'company is struggling')); } } }
      o.prob = o.st <= 3; out.push(o); }
    rows = out; byId = new Map(out.map(o => [o.id, o])); ver++; return out; }
  const passt = o => (art === 'alle' || o.cat === art) && (bes === 'alle' || o.bes === bes) && (!nurP || o.prob);
  const passtF = o => o.firma;
  const SORTF = { prob: (a, b) => a.st - b.st || a.plus - b.plus || a.id - b.id, plusH: (a, b) => b.plus - a.plus || a.id - b.id, plusN: (a, b) => a.plus - b.plus || a.id - b.id,
    ausl: (a, b) => (b.ausl == null ? -1 : b.ausl) - (a.ausl == null ? -1 : a.ausl) || b.plus - a.plus, name: (a, b) => COL().compare(a.name, b.name) || a.id - b.id };
  let colC = null, colL = ''; const COL = () => { const l = en() ? 'en' : 'de'; if (!colC || colL !== l) { colL = l; try { colC = new Intl.Collator(l, { sensitivity: 'base', numeric: true }); } catch (e) { colC = { compare: (a, b) => String(a).localeCompare(String(b)) }; } } return colC; };
  function woche(list) { const w = [0, 0, 0, 0, 0, 0, 0]; let n = 0; for (const o of list) { const v = o.w7, k = v.length; if (k > n) n = k; for (let i = 0; i < k; i++) w[7 - k + i] += v[i]; } return { w: w.slice(7 - n), n }; }

  // ---------- CSS ----------
  const css = () => { if ($('lad-css')) return; const s = document.createElement('style'); s.id = 'lad-css';
    s.textContent = 'body #sheet.klad{display:flex;flex-direction:column;overflow:hidden!important;height:min(calc(100vh - 150px),690px);height:min(calc(100dvh - 150px),690px);max-height:none!important}'
      + '@media (orientation:landscape){body #sheet.klad{height:calc(100vh - 66px);height:calc(100dvh - 66px);max-height:calc(100vh - 66px)!important;width:min(98vw,900px)}}'
      + '@media (orientation:landscape) and (min-height:600px){body #sheet.klad{height:min(calc(100vh - 120px),640px);width:min(96vw,760px)}}'
      + '#sheet.klad h2{flex:none;margin:0 52px 0 0;min-height:42px;line-height:42px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#sheet .lad-tabs{flex:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:0 0 5px}#sheet .lad-tabs button{min-height:44px;padding:2px 4px;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:none}#sheet .lad-tabs button.on{background:linear-gradient(#ffe9a8,#f3cf74);border-color:#7a4a10}'
      + '#sheet .lad-wrap{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:5px}#sheet .lad-head{flex:none;display:flex;flex-direction:column;gap:4px;min-width:0;contain:layout style}'
      + '#sheet .lad-list{flex:1 1 auto;min-height:0;overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;border-top:2px solid rgba(74,42,18,.3);contain:content}'
      + '#sheet .lad-sum{display:flex;align-items:center;gap:8px;min-height:34px}#sheet .lad-sum>div{display:flex;flex-direction:column;line-height:1.05;min-width:0}#sheet .lad-sum b{font-weight:400;font-size:21px;white-space:nowrap;display:flex;align-items:center;gap:5px}#sheet .lad-sum b img{width:14px;height:auto;image-rendering:pixelated}#sheet .lad-sum small{font-size:12px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#sheet .lad-wk{margin-left:auto;flex:none;display:flex;flex-direction:column;align-items:flex-end;line-height:1}#sheet .lad-wk canvas{width:104px;height:32px;image-rendering:pixelated;display:block}#sheet .lad-wk small{font-size:11px;opacity:.75}#sheet .lad-wk span{font-size:12px;opacity:.75;max-width:110px;text-align:right}'
      + '#sheet .p{color:#2f7a2a}#sheet .m{color:#b0362a}'
      + '#sheet .lad-bw{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}#sheet .lad-bw:empty{display:none}#sheet .lad-bw button{min-height:30px;padding:1px 6px;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:none;text-align:left}#sheet .lad-bw button b{font-weight:400}'
      + '#sheet .lad-bt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}#sheet .lad-bt button{min-height:44px;padding:1px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.05;box-shadow:none;min-width:0}#sheet .lad-bt button small{font-size:11px;opacity:.75}#sheet .lad-bt button b{font-weight:400;font-size:14px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#sheet .lad-bt button.on{background:linear-gradient(#ffe9a8,#f3cf74);border-color:#7a4a10}#sheet .lad-bt button.rot b{color:#b0362a}'
      + '#sheet .lad-chips{display:grid;grid-template-columns:repeat(5,auto);gap:3px}#sheet .lad-chips button{min-height:36px;padding:1px 3px;font-size:14px;border-radius:18px;box-shadow:none;white-space:nowrap;min-width:0}#sheet .lad-chips button.on{background:#7a4a10;border-color:#5a3010;color:#fff6da}'
      + '#sheet .lad-r{display:grid;grid-template-columns:40px minmax(0,1fr) 54px 20px 72px;gap:0 6px;align-items:center;position:absolute;left:0;right:0;top:0;height:' + RH + 'px;box-sizing:border-box;padding:0 2px;border-bottom:2px solid rgba(74,42,18,.16);contain:layout style;cursor:pointer;-webkit-tap-highlight-color:transparent}#sheet .lad-in{position:relative;overflow:hidden}'
      + '#sheet .lad-r:hover{background:rgba(255,236,170,.45)}'
      + '#sheet .lad-pic{position:relative;width:40px;height:40px;display:block}#sheet .lad-ti{display:block;background:center/contain no-repeat;image-rendering:pixelated;flex:none}#sheet .lad-pic>.lad-ti{width:40px;height:40px}#sheet .lad-pic>i.lad-ow{position:absolute;right:-3px;bottom:-3px;width:18px;height:18px;background:center/contain no-repeat;image-rendering:pixelated}#sheet .lad-r.leer .lad-pic>.lad-ti{filter:grayscale(.8);opacity:.6}'
      + '#sheet .lad-n{min-width:0;display:flex;flex-direction:column;line-height:1.12}#sheet .lad-n b{font-weight:400;font-size:15px;display:flex;align-items:center;gap:5px;min-width:0}#sheet .lad-n b span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}#sheet .lad-n small{font-size:12px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-left:16px}'
      + '#sheet .lad-n small.s0,#sheet .lad-n small.s1{color:#b0362a;opacity:1}#sheet .lad-n small.s2,#sheet .lad-n small.s3{color:#a85a10;opacity:1}'
      + '#sheet .kdot{display:inline-block;width:11px;height:11px;border-radius:50%;box-shadow:0 0 0 2px rgba(74,42,18,.55);flex:none}#sheet .kdot.g{background:radial-gradient(circle at 35% 35%,#c8f5a8,#3f9a35 60%,#26641f)}#sheet .kdot.y{background:radial-gradient(circle at 35% 35%,#fff3a0,#e0b020 60%,#9a7010)}#sheet .kdot.o{background:radial-gradient(circle at 35% 35%,#ffd9a0,#e08a2a 60%,#9a5510)}#sheet .kdot.r{background:radial-gradient(circle at 35% 35%,#ffb8a8,#c8402c 60%,#7a2016)}#sheet .kdot.s1{background:#f1dcab;box-shadow:0 0 0 2px #c8402c}'
      + '#sheet .lad-k{display:flex;align-items:center;gap:3px;justify-content:flex-start;font-size:14px;white-space:nowrap}#sheet .lad-k em{font-style:normal}'
      + '#sheet .lad-pl{display:inline-grid;grid-template-columns:repeat(4,5px);gap:1px;padding:2px;border:2px solid #5a3a1a;border-radius:4px;background:#fff6da;flex:none}#sheet .lad-pl u{display:block;height:8px;background:rgba(74,42,18,.14);text-decoration:none}#sheet .lad-pl.f1 u:nth-child(-n+1),#sheet .lad-pl.f2 u:nth-child(-n+2),#sheet .lad-pl.f3 u:nth-child(-n+3){background:#5aa64a}#sheet .lad-pl.f4 u{background:linear-gradient(#ffe07a,#e0a820)}#sheet .lad-pl.f4{border-color:#8a5a10}#sheet .lad-pl.no{border-style:dashed;border-color:rgba(74,42,18,.4);background:transparent}'
      + '#sheet .lad-w{width:20px;height:20px;display:block}#sheet .lad-w img{width:20px;height:auto;image-rendering:pixelated;display:block}'
      + '#sheet .lad-v{text-align:right;line-height:1.05;white-space:nowrap;min-width:0}#sheet .lad-v b{font-weight:400;font-size:17px;display:inline-flex;align-items:center;gap:4px}#sheet .lad-v b img{width:11px;height:auto;image-rendering:pixelated}#sheet .lad-v small{display:block;font-size:11px;opacity:.75}'
      + '#sheet .lad-msg{margin:14px 6px;font-size:15px;opacity:.85;text-align:center}#sheet .t-fir .lad-r{grid-template-columns:40px minmax(0,1fr) 72px}#sheet .t-fir .lad-k,#sheet .t-fir .lad-w{display:none}'
      + '#sheet .lad-fh{font-size:14px;line-height:1.25}#sheet .lad-fh b{font-weight:400;font-size:17px}#sheet .lad-fh p{margin:2px 0 0!important;font-size:13px;opacity:.85}'
      // Zusammenhänge
      + '#sheet .lad-zus{padding:2px 0 6px}#sheet .zl{margin:6px 0 0;padding:5px 6px 6px;border:2px solid rgba(74,42,18,.3);border-radius:9px;background:rgba(255,250,232,.72)}#sheet .zl>header{display:flex;align-items:center;gap:6px;margin:0 0 4px;min-width:0}#sheet .zl>header b{font-weight:400;font-size:16px;white-space:nowrap}#sheet .zl>header small{font-size:12px;opacity:.85;margin-left:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'
      + '#sheet .zl-g{display:flex;align-items:flex-start;gap:3px;min-width:0}#sheet .za{width:18px;height:auto;image-rendering:pixelated;flex:none;margin-top:16px}'
      + '#sheet .zn{position:relative;width:62px;min-height:62px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:1px;padding:3px 1px 2px!important;border:2px solid #5aa64a;border-radius:8px;background:rgba(255,250,232,.95);box-shadow:none;font:inherit;color:inherit;cursor:pointer}#sheet .zn .lad-ti{width:34px;height:34px}#sheet .zn small{font-size:11px;line-height:1.05;text-align:center;max-width:58px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}'
      + '#sheet .zn em,#sheet .zc em{font-style:normal;position:absolute;right:-4px;top:-5px;min-width:16px;height:16px;padding:0 3px;box-sizing:border-box;border-radius:8px;background:#7a4a10;color:#fff6da;font-size:11px;line-height:16px;text-align:center}'
      + '#sheet .zn.no,#sheet .zc.no{border:2px dashed #c8503c;background:rgba(255,226,212,.7)}#sheet .zn.no .lad-ti,#sheet .zc.no .zt{opacity:.5;filter:grayscale(.7)}#sheet .zn.opt,#sheet .zc.opt{border:2px dashed rgba(74,42,18,.45);background:rgba(255,250,232,.6)}#sheet .zn.opt .lad-ti,#sheet .zc.opt .zt{opacity:.6}#sheet .zn.r{border-color:#c8402c}#sheet .zn.y{border-color:#e0b020}'
      + '#sheet .zl-an{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}#sheet .zl-row{display:flex;align-items:center;gap:3px;min-width:0}#sheet .zl-row .za{margin-top:0}'
      + '#sheet .zc{position:relative;flex:1 1 auto;min-width:0;min-height:40px;display:flex;align-items:center;gap:5px;padding:2px 6px 2px 3px!important;border:2px solid #5aa64a;border-radius:8px;background:rgba(255,250,232,.95);box-shadow:none;font:inherit;color:inherit;text-align:left;cursor:pointer}#sheet .zc .zt{width:28px;height:28px}#sheet .zc span{font-size:13px;line-height:1.1;min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}#sheet .zc.r{border-color:#c8402c}#sheet .zc.y{border-color:#e0b020}#sheet .zc.tx{cursor:default}#sheet .zc.tx span{white-space:normal}'
      + '#sheet .zl-bt{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}#sheet .zl-bt button{display:flex;align-items:center;gap:5px;min-height:44px;padding:2px 9px!important;font-size:14px;box-shadow:none;white-space:normal;text-align:left}#sheet .zl-bt button .lad-ti{width:24px;height:24px}#sheet .zl-bt small{display:block;font-size:11px;opacity:.8}'
      + '#sheet .zl-tx{margin:5px 0 0!important;font-size:13px;line-height:1.25;opacity:.9}#sheet .zl-leg{display:flex;flex-wrap:wrap;gap:3px 12px;align-items:center;font-size:12px;margin:4px 2px 0}#sheet .zl-leg span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}#sheet .zl-leg img{width:18px;height:auto;image-rendering:pixelated}#sheet .zl-leg i{display:inline-block;width:16px;height:12px;border:2px dashed #c8503c;border-radius:4px;box-sizing:border-box}'
      // Rückweg im Gebäude-Fenster + Kasse
      + '#sheet .lad-nav{position:sticky;top:-8px;z-index:3;display:flex;gap:6px;margin:-2px 48px 6px 0;padding:2px 0 4px;background:linear-gradient(var(--pap,#f6e6bd),var(--pap,#f6e6bd))}#sheet .lad-nav button{min-height:44px;padding:2px 12px;font-size:15px;box-shadow:none;white-space:nowrap}'
      + '#sheet #kgfirm{flex:1 1 100%;order:-1;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:0;min-height:48px;padding:3px 12px;text-align:left;line-height:1.1}#sheet #kgfirm b{font-weight:400;font-size:17px}#sheet #kgfirm small{font-size:13px;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}#sheet #kgfirm small i{font-style:normal;color:#b0362a}'
      // Querformat Handy: Kopf als linke Spalte, Titel + Reiter in einer Zeile
      + '@media (orientation:landscape) and (max-height:520px){body #sheet.klad{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);column-gap:10px}#sheet.klad h2{margin:0;font-size:19px;grid-column:1;grid-row:1;align-self:center}#sheet .lad-tabs{grid-column:2;grid-row:1;margin:0 50px 0 0}#sheet .lad-tabs button{min-height:40px}#sheet .lad-wrap{grid-column:1/3;grid-row:2}'
      + '#sheet .lad-wrap.t-ueb,#sheet .lad-wrap.t-fir{flex-direction:row;gap:10px;margin-top:4px}#sheet .lad-wrap.t-ueb .lad-head,#sheet .lad-wrap.t-fir .lad-head{width:252px}#sheet .lad-list{border-top:0;border-left:2px solid rgba(74,42,18,.3);padding-left:6px}#sheet .lad-wrap.t-zus .lad-list{border-left:0;padding-left:0}'
      + '#sheet .lad-chips{grid-template-columns:repeat(3,auto)}#sheet .lad-bt button{min-height:40px}#sheet .lad-bw{grid-template-columns:minmax(0,1fr)}#sheet .lad-bw button{min-height:26px}#sheet .lad-chips button{min-height:32px}'
      + '#sheet .lad-zus{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px;align-content:start}#sheet .lad-zus .zl-leg,#sheet .lad-zus .lad-msg{grid-column:1/3}}'
      + '@media (orientation:portrait) and (max-height:700px){#sheet .lad-bw{display:none}#sheet .lad-tabs{margin-bottom:4px}#sheet .lad-tabs button{min-height:40px}#sheet .lad-bt button{min-height:40px}#sheet .lad-chips button{min-height:32px}#sheet .lad-sum{min-height:30px}#sheet .lad-wrap,#sheet .lad-head{gap:3px}#sheet .lad-wk canvas{height:26px}}'
      + '@media (orientation:landscape) and (max-height:520px){#sheet #kgfirm{flex:1 1 0;min-width:0;min-height:44px;padding:1px 12px}}'
      + '@media (min-width:900px){#sheet .lad-zus{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px;align-content:start}#sheet .lad-zus .zl-leg,#sheet .lad-zus .lad-msg{grid-column:1/3}}';
    document.head.appendChild(s); };

  // ---------- Zeile (5 Werte): Ampel + Grund · Plus + Trend · Kunden-Pille · Ware-Kiste · Besitz-Symbol ----------
  const pill = o => { if (o.kn == null) return '<i class="lad-pl no"><u></u><u></u><u></u><u></u></i>'; const a = o.ausl || 0, f = a >= 90 ? 4 : a >= 60 ? 3 : a >= 30 ? 2 : a > 0 || o.kn > 0 ? 1 : 0; return '<i class="lad-pl f' + f + '"><u></u><u></u><u></u><u></u></i><em>' + num(o.kn) + '</em>'; };
  const kT = o => o.kn == null ? '' : o.erz ? L('verkauft/hergestellt', 'sold/made') : L('Kunden gestern · Auslastung ', 'Customers yesterday · capacity ') + Math.round(o.ausl || 0) + '\u00a0%';
  const wT = c => c === 'g' ? L('Ware: alles aus dem Ort', 'Goods: all local') : c === 'y' ? L('Ware: teils aus dem Ort', 'Goods: partly local') : L('Ware: von auswärts / fehlt', 'Goods: from out of town / missing');
  const ART_N = { stadt: ['Stadtbetrieb', 'Town-run'], pacht: ['Verpachtet', 'Leased'], firma_stadt: ['Stadt-Firma', 'Town company'], firma_bew: ['Privat-Firma', 'Private company'], leer: ['Leerstand der Stadt', 'Vacant, town-owned'] };
  function teile(o, fm) {
    const sub = fm ? [o.geb && o.geb !== o.name ? o.geb : '', o.owner || L('Stadt', 'Town'), L('Firma ', 'Co. ') + o.flv + '/3'].filter(Boolean).join(' · ') : o.grund;
    return [thI(o.t) + '<i class="lad-ow" style="background-image:url(' + (IC[o.art] || IC.stadt)() + ')" title="' + esc(L(ART_N[o.art][0], ART_N[o.art][1])) + '"></i>',
      '<b><i class="kdot ' + (o.leer ? 's1' : o.col) + '"></i><span>' + esc(o.name) + '</span></b><small class="s' + (fm ? 9 : o.st) + '">' + esc(sub) + '</small>',
      '<span title="' + esc(kT(o)) + '" style="display:contents">' + pill(o) + '</span>', o.ware ? '<img src="' + IC.box(o.ware) + '" alt="" title="' + esc(wT(o.ware)) + '">' : '',
      '<b class="' + (o.plus <= -0.5 ? 'm' : o.leer || o.zu ? '' : 'p') + '">' + esc(sg(o.plus)) + (o.leer || o.zu || o.w7.length < 2 ? '' : '<img src="' + IC.trend(o.trend) + '" alt="">') + '</b><small>' + esc(L('G/Tag', 'G/day')) + '</small>']; }
  const KL = ['lad-pic', 'lad-n', 'lad-k', 'lad-w', 'lad-v'];
  function fill(el, o, fm) { const p = teile(o, fm), c = el.children, s = el._s || (el._s = []); for (let i = 0; i < 5; i++) if (s[i] !== p[i]) { c[i].innerHTML = p[i]; s[i] = p[i]; } const lc = o.leer || o.zu; if (el._l !== lc) { el.classList.toggle('leer', !!lc); el._l = lc; } el._v = ver; }
  function mk(o, fm) { const el = document.createElement('div'); el.className = 'lad-r'; el.dataset.id = o.id; el.setAttribute('role', 'button'); el.tabIndex = 0; el.innerHTML = KL.map(k => '<span class="' + k + '"></span>').join(''); fill(el, o, fm); return el; }
  const MP = () => tab === 'fir' ? elsF : els;
  // Liste: nur die sichtbaren Zeilen (+3 Rand) hängen im Dokument, jede an fester Stelle (i × 52 px). Sortieren/Filtern/Scrollen rückt höchstens ein Dutzend Zeilen um; Zeilen werden einmal gebaut und wiederverwendet.
  let fenRaf = 0, lsH = 0, curTop = 0, ro = null;   // Listenhöhe und Scroll-Stelle gemerkt – kein erzwungenes Layout mitten im Tipp
  function fenster(rand) { const ls = $('ladl'), inn = ls && ls.firstElementChild; if (!inn || !inn.classList.contains('lad-in')) return; if (!lsH) lsH = ls.clientHeight || 400; const pad = rand == null ? 3 : rand, M = MP(), fm = tab === 'fir', n = order.length, a0 = Math.floor(curTop / RH), a = Math.max(0, a0 - pad), z = Math.min(n - 1, a0 + Math.ceil(lsH / RH) + pad), want = new Set();
    for (let i = a; i <= z; i++) { const id = order[i], o = byId.get(id); if (!o) continue; let el = M.get(id); if (!el) { el = mk(o, fm); M.set(id, el); } else if (el._v !== ver) fill(el, o, fm); const y = i * RH; if (el._y !== y) { el.style.top = y + 'px'; el._y = y; } if (el.parentNode !== inn) inn.appendChild(el); want.add(el); }
    for (const c of Array.from(inn.children)) if (!want.has(c)) c.remove();
    if (pad < 3 && !fenRaf) fenRaf = requestAnimationFrame(() => { fenRaf = 0; fenster(3); }); }   // erst die sichtbaren Zeilen, den Rand ein Bild später
  function zeige(scroll, glow) { const ls = $('ladl'); if (!ls) return; const fm = tab === 'fir', n = order.length;
    if (!n) { ls.innerHTML = '<p class="lad-msg">' + esc(fm ? L('Noch keine Firma. Gründen kannst du im Firmen-Menü (Firmenschild oben links).', 'No company yet. You can found one in the company menu (company sign, top left).') /* 32-FIRMA */ : rows.length ? L('Kein Laden passt zu diesem Filter.', 'No shop matches this filter.') : L('Noch keine Läden. Bau einen Laden – dann steht er hier.', 'No shops yet. Build one and it shows up here.')) + '</p>'; curTop = 0; return; }
    let inn = ls.firstElementChild; if (!inn || !inn.classList.contains('lad-in')) { ls.innerHTML = '<div class="lad-in"></div>'; inn = ls.firstElementChild; curTop = 0; }
    const hh = n * RH + 'px'; if (inn.style.height !== hh) inn.style.height = hh;
    if (scroll != null && scroll !== curTop) { ls.scrollTop = scroll; curTop = ls.scrollTop; lsH = ls.clientHeight || lsH; } fenster(1);
    if (glow != null) { const el = MP().get(glow); if (el && el.animate) try { el.animate([{ background: '#ffe07a' }, { background: '#ffe07a', offset: 0.4 }, { background: 'rgba(255,224,122,0)' }], { duration: 1500, easing: 'ease-out' }); el.dataset.glow = '1'; setTimeout(() => { delete el.dataset.glow; }, 1500); } catch (e) { /* egal */ } } }
  function ordne(scroll, glow) { const f = rows.filter(tab === 'fir' ? passtF : passt); f.sort(tab === 'fir' ? SORTF.plusH : SORTF[sortK]); order = f.map(o => o.id); zeige(scroll || 0, glow); }

  // ---------- Kopf: Summe + Trend, Wochenkurve, Beste/Schwächste, Problem-Knopf, Besitz, Sortierung, Art-Chips ----------
  const kopfHtml = () => '<div class="lad-head"><div class="lad-sum"><div><b id="ladsum"></b><small id="ladcnt"></small></div><div class="lad-wk" id="ladwk"></div></div><div class="lad-bw" id="ladbw"></div>'
    + '<div class="lad-bt"><button class="ghost" id="ladprob"></button><button class="ghost" id="ladbes"></button><button class="ghost" id="ladsort"></button></div><div class="lad-chips" id="ladchips"></div></div>';
  const set = (id, h) => { const e = $(id); if (e && kopfSig[id] !== h) { e.innerHTML = h; kopfSig[id] = h; } return e; };
  function kurve(W) { const box = $('ladwk'); if (!box) return; const sig = W.n < 3 ? 'x' : W.w.map(v => Math.round(v)).join(','); if (kopfSig.wk === sig && box.firstChild) return; kopfSig.wk = sig;
    if (W.n < 3) { box.innerHTML = '<span>' + esc(L('Kurve ab Tag 3', 'Chart from day 3')) + '</span>'; return; }
    box.innerHTML = '<canvas width="52" height="16"></canvas><small>' + esc(L('letzte ' + W.n + ' Tage', 'last ' + W.n + ' days')) + '</small>'; const c = box.firstChild, x = c.getContext('2d'), mx = Math.max(1, ...W.w), mn = Math.min(0, ...W.w), sp = mx - mn, y0 = Math.round(1 + 13 * mx / sp);
    x.fillStyle = 'rgba(74,42,18,.12)'; x.fillRect(0, 0, 52, 16); x.fillStyle = '#5a3a1a'; x.fillRect(0, y0, 52, 1);
    W.w.forEach((v, i) => { const h = Math.max(v ? 1 : 0, Math.round(13 * Math.abs(v) / sp)), bx = 2 + (7 - W.n + i) * 7; if (v >= 0) { x.fillStyle = '#3f9a35'; x.fillRect(bx, y0 - h, 6, h); x.fillStyle = '#8fd070'; x.fillRect(bx, y0 - h, 2, h); } else { x.fillStyle = '#c8402c'; x.fillRect(bx, y0 + 1, 6, h); x.fillStyle = '#f2a35a'; x.fillRect(bx, y0 + 1, 2, h); } }); }
  function kopf() { if (tab === 'zus') return; const fm = tab === 'fir', f = rows.filter(fm ? passtF : passt), sum = f.reduce((s, o) => s + o.plus, 0), W = woche(f);
    let tr = 0; if (W.n >= 2) { let a = 0; for (let i = 0; i < W.n - 1; i++) a += W.w[i]; a /= W.n - 1; const df = W.w[W.n - 1] - a, thr = Math.max(1, Math.abs(a) * 0.1); tr = df > thr ? 1 : df < -thr ? -1 : 0; }
    set('ladsum', '<span class="' + (sum <= -0.5 ? 'm' : 'p') + '">' + esc(sg(sum) + '\u00a0' + L('G/Tag', 'G/day')) + '</span>' + (W.n >= 2 ? '<img src="' + IC.trend(tr) + '" alt="">' : ''));
    if (fm) { const st = f.filter(o => o.art === 'firma_stadt'), pv = f.filter(o => o.art === 'firma_bew'), su = l => l.reduce((s, o) => s + o.plus, 0);
      set('ladcnt', esc(L(f.length + (f.length === 1 ? ' Firma' : ' Firmen') + ' · für die Stadt', f.length + (f.length === 1 ? ' company' : ' companies') + ' · for the town')));
      set('ladbw', ''); set('ladfh', '<div><b>' + st.length + '</b> ' + esc(L(st.length === 1 ? 'Stadt-Firma' : 'Stadt-Firmen', st.length === 1 ? 'town company' : 'town companies')) + ' · <span class="' + (su(st) < -0.5 ? 'm' : 'p') + '">' + esc(sg(su(st)) + '\u00a0' + L('G/Tag', 'G/day')) + '</span></div><div><b>' + pv.length + '</b> ' + esc(L(pv.length === 1 ? 'Privat-Firma' : 'Privat-Firmen', pv.length === 1 ? 'private company' : 'private companies')) + ' · <span class="' + (su(pv) < -0.5 ? 'm' : 'p') + '">' + esc(sg(su(pv)) + '\u00a0' + L('G/Tag', 'G/day')) + '</span> ' + esc(L('Gewerbesteuer', 'business tax')) + '</div>'
        + '<p>' + esc(L('Antippen öffnet den Laden: dort gründest du eine Firma, baust sie aus oder kaufst sie ab.', 'Tap to open the shop: there you found, upgrade or buy out a company.')) + '</p>'); kurve(W); return; }
    set('ladcnt', esc(L(f.length + (f.length === 1 ? ' Laden' : ' Läden') + ' · Anteil der Stadt', f.length + (f.length === 1 ? ' shop' : ' shops') + ' · town’s share'))); kurve(W);
    const lv = f.filter(o => !o.leer && !o.zu); let bw = ''; if (lv.length >= 3) { let a = lv[0], z = lv[0]; for (const o of lv) { if (o.plus > a.plus) a = o; if (o.plus < z.plus) z = o; }
      bw = '<button class="ghost" data-go="' + a.id + '">' + esc(L('Beste: ', 'Best: ')) + '<b>' + esc(a.name) + '</b> <span class="p">' + esc(sg(a.plus)) + '</span></button><button class="ghost" data-go="' + z.id + '">' + esc(L('Schwächste: ', 'Weakest: ')) + '<b>' + esc(z.name) + '</b> <span class="' + (z.plus <= -0.5 ? 'm' : 'p') + '">' + esc(sg(z.plus)) + '</span></button>'; } set('ladbw', bw);
    const np = rows.filter(o => (art === 'alle' || o.cat === art) && (bes === 'alle' || o.bes === bes) && o.prob).length, pb = set('ladprob', '<small>' + esc(nurP ? L('nur Probleme', 'problems only') : L('mit Problem', 'with a problem')) + '</small><b>' + np + '</b>'); if (pb) { pb.classList.toggle('rot', np > 0); pb.classList.toggle('on', nurP); }
    set('ladbes', '<small>' + esc(L('Besitz', 'Owner')) + '</small><b>' + esc(L(BES_T[bes][0], BES_T[bes][1])) + '</b>'); set('ladsort', '<small>' + esc(L('Zuerst', 'First')) + '</small><b>' + esc(L(SORT_T[sortK][0], SORT_T[sortK][1])) + '</b>');
    set('ladchips', ARTS.map(k => '<button class="ghost' + (art === k ? ' on' : '') + '" data-art="' + k + '">' + esc(L(ART_T[k][0], ART_T[k][1])) + '</button>').join('')); }

  // ---------- Reiter „Zusammenhänge“: Schaubild der Ketten (SIM.KETTE / ketteDay / ecoDay) ----------
  const KFB = { mehl: { von: 'muehle', roh: 'feld', an: ['baeckerei', 'supermarkt'] }, milch: { von: 'molkerei', roh: 'hof', roh2: 'dairyfarm', an: ['eisdiele', 'cafe', 'supermarkt'] }, fleisch: { von: 'metzgerei', roh: 'hof', an: ['imbiss', 'wirtshaus', 'supermarkt'] },
    holz: { von: 'saegewerk', roh: 'frei', an: ['schreinerei', 'baufirma'] }, moebel: { von: 'schreinerei', roh: 'frei', an: ['moebelhaus'] }, ziegel: { von: 'steinbruch', roh: 'frei', an: ['baufirma'] }, wartung: { von: 'werkstatt', roh: 'frei', an: ['autohaendler', 'taxi'] }, obst: { von: 'orchard', roh: 'frei', an: ['farmstand'] } };   // nur Ersatz, falls SIM.KETTE fehlt
  function modell() { const g = GG(), S = g.S, K = (window.SIM && SIM.KETTE) || g.KETTE || KFB, DBf = b => { try { return SIM.DB(b); } catch (e) { return g.BDEF[b.t] || {}; } }, act = b => !b.closed && b.betrieb !== 'leer' && (!DBf(b).jobs || b.staff > 0);
    const by = {}; for (const b of S.b) (by[b.t] || (by[b.t] = [])).push(b); const N = tp => by[tp] || [], A = tp => N(tp).filter(act), BD = g.BDEF;
    const lanes = [], ohne = [];
    for (const gk in K) { const k = K[gk]; if (!BD[k.von]) continue; const roh = k.roh === 'frei' ? null : k.roh, pr = N(k.von), prA = pr.filter(act);
      const an = k.an.filter(tp => BD[tp]).map(tp => { const bs = N(tp), ba = bs.filter(act), ok = ba.filter(b => b.kette && b.kette[gk] === 1).length; return { t: tp, n: bs.length, a: ba.length, ok, id: (ba.find(b => !(b.kette && b.kette[gk] === 1)) || bs[0] || {}).id }; });
      if (!pr.length && !an.some(x => x.n)) { ohne.push(gk); continue; }
      let rohN = 0, rohOk = true, rohId = null; if (roh) { const rb = N(roh).concat(k.roh2 ? N(k.roh2) : []); rohN = rb.length; rohId = (rb[0] || {}).id; if (roh === 'feld') { const fl = (S.flRoh || 0) > 0; rohOk = rb.some(b => !b.brach) || fl; if (fl && !rohN) rohN = -1; } else rohOk = rb.some(act); }
      const rohF = prA.some(p => p.rohFehlt), a1 = !roh ? null : (!rohN || !pr.length) ? 'x' : (!rohOk || rohF) ? 'r' : 'g';
      for (const x of an) x.c = !x.n || !x.a ? 'x' : !prA.length ? 'r' : x.ok === x.a ? 'g' : x.ok ? 'y' : 'r';
      const tot = an.reduce((s, x) => s + x.a, 0), okN = an.reduce((s, x) => s + x.ok, 0), fehlt = []; if (roh && !rohN) fehlt.push(roh); if (!pr.length) fehlt.push(k.von); if (!an.some(x => x.n) && an[0]) fehlt.push(an[0].t);
      lanes.push({ g: gk, roh, rohN, rohOk, rohId, von: k.von, vonN: pr.length, vonA: prA.length, vonId: (pr.find(p => p.rohFehlt) || pr[0] || {}).id, vonC: !pr.length ? 'no' : !prA.length || rohF ? 'r' : '', a1, an, tot, okN, col: !pr.length ? 'r' : !tot ? 'y' : okN === tot ? 'g' : okN ? 'y' : 'r', fehlt: fehlt.slice(0, 2) }); }
    const farm = S.b.filter(b => DBf(b).farm), farmOk = farm.some(b => act(b) && !b.brach) || (S.flRoh || 0) > 0, shops = S.b.filter(b => DBf(b).ware && act(b)), impB = shops.filter(b => b.supply === 'import'), E = S.eco || {}, prod = E.prod || 0, need = E.need || 0;
    const base = { hofN: N('hof').length, hofId: (N('hof')[0] || {}).id, feldN: N('feld').length, farmOk, gmN: N('grossmarkt').length, gmA: A('grossmarkt').length, gmId: (N('grossmarkt')[0] || {}).id, shops: shops.length, imp: impB.length, impId: (impB[0] || {}).id, okId: (shops.find(b => b.supply !== 'import') || {}).id, prod, need,
      a1: !farmOk ? 'x' : prod < need ? 'y' : 'g', a2: !shops.length ? 'x' : !impB.length ? 'g' : impB.length < shops.length ? 'y' : 'r', spN: N('spedition').length, spId: (N('spedition')[0] || {}).id, lmN: N('landmaschinen').length, lmId: (N('landmaschinen')[0] || {}).id };
    base.col = base.a2 === 'x' ? (farmOk ? 'g' : 'y') : base.a2; return { lanes, ohne, base }; }
  const arrI = c => '<img class="za" src="' + IC.arr(c) + '" alt="">';
  const lockT = tp => { try { return U().lockOf(GG().BDEF[tp]) || ''; } catch (e) { return ''; } };
  const zn = (tp, n, id, cls, label) => n ? '<button type="button" class="zn ' + (cls || '') + '" data-zo="' + (id || '') + '">' + thI(tp) + '<small>' + esc(label || nm(tp)) + '</small>' + (n > 1 ? '<em>' + n + '</em>' : '') + '</button>'
    : '<button type="button" class="zn ' + (cls || 'no') + '" data-zb="' + esc(tp) + '">' + thI(tp) + '<small>' + esc(L(nm(tp) + ' bauen', 'Build ' + nm(tp))) + '</small></button>';
  const zc = (tp, n, id, c, txt) => '<div class="zl-row">' + arrI(c) + (n ? '<button type="button" class="zc ' + (c === 'r' || c === 'y' ? c : '') + '" data-zo="' + (id || '') + '">' + thI(tp, 'zt') + '<span>' + esc(txt || nm(tp)) + '</span>' + (n > 1 ? '<em>' + n + '</em>' : '') + '</button>'
    : '<button type="button" class="zc opt" data-zb="' + esc(tp) + '">' + thI(tp, 'zt') + '<span>' + esc(L(nm(tp) + ' bauen', 'Build ' + nm(tp))) + '</span></button>') + '</div>';
  const bauBt = (tp, grOk) => { const lk = lockT(tp); let h = '<button type="button" class="ghost" data-zb="' + esc(tp) + '">' + thI(tp) + '<span>' + esc(L(nm(tp) + ' bauen', 'Build ' + nm(tp))) + (lk ? '<small>' + esc(lk) + '</small>' : '') + '</span></button>';
    if (grOk && !lk && window.BAUANTRAG && BAUANTRAG.gruenderSuchen) { let gs = false, gt = { suchen: L('Gründer suchen', 'Find a founder'), gesucht: L('Gründer gesucht …', 'Looking for a founder …') }; try { gs = BAUANTRAG.gruenderStatus(tp); gt = BAUANTRAG.GRTXT(); } catch (e) { /* egal */ }
      h += '<button type="button" class="ghost" data-zg="' + esc(tp) + '"' + (gs ? ' disabled' : '') + '><span>' + esc(gs ? gt.gesucht : gt.suchen) + '</span></button>'; } return h; };   // GRUENDER
  function zusHtml(M) { const B = M.base, A = []; let h = '<div class="zl-leg"><span><img src="' + IC.arr('g') + '" alt="">' + esc(L('läuft', 'works')) + '</span><span><img src="' + IC.arr('y') + '" alt="">' + esc(L('teils / knapp', 'partly / short')) + '</span><span><img src="' + IC.arr('r') + '" alt="">' + esc(L('fehlt', 'missing')) + '</span><span><i></i>' + esc(L('noch nicht gebaut', 'not built yet')) + '</span></div>'; A.push(h);
    // Grundware: Höfe & Felder → Großmarkt → Läden
    h = '<section class="zl"><header><i class="kdot ' + (B.col === 'x' ? 'y' : B.col) + '"></i><b>' + esc(L('Grundware', 'Basic goods')) + '</b><small>' + esc(!B.shops ? L('noch kein Laden braucht Ware', 'no shop needs goods yet') : L(B.shops - B.imp + ' von ' + B.shops + ' Läden aus dem Ort', B.shops - B.imp + ' of ' + B.shops + ' shops supplied locally')) + '</small></header><div class="zl-g">'
      + zn('hof', B.hofN, B.hofId, B.hofN && !B.farmOk ? 'r' : '', B.hofN ? L('Höfe & Felder', 'Farms & fields') : '') + arrI(B.a1) + zn('grossmarkt', B.gmN, B.gmId, B.gmN ? (B.gmA ? '' : 'r') : 'opt') + '<div class="zl-an">'
      + (B.shops ? (B.shops - B.imp ? zc('gemischt', B.shops - B.imp, B.okId, 'g', L('Läden aus dem Ort', 'Shops, local goods')) : '') + (B.imp ? zc('gemischt', B.imp, B.impId, 'r', L('Läden: Ware von auswärts', 'Shops: goods from out of town')) : '') : zc('gemischt', 0, null, 'x')) + '</div></div>'
      + '<p class="zl-tx">' + esc(B.need > 0 ? L('Bauern liefern ' + Math.min(B.prod, B.need) + ' von ' + B.need + ' (alle Läden).', 'Farmers supply ' + Math.min(B.prod, B.need) + ' of ' + B.need + ' (all shops).') : L('Bauern erzeugen ' + B.prod + '.', 'Farmers produce ' + B.prod + '.')) + ' ' + esc(B.gmN ? L('Großmarkt: +15\u00a0% Ertrag.', 'Wholesaler: +15\u00a0% income.') : L('Ein Großmarkt bringt +15\u00a0% Ertrag.', 'A wholesaler gives +15\u00a0% income.')) + '</p>'
      + '<div class="zl-bt">' + (!B.farmOk || B.prod < B.need ? bauBt('hof', false) : '') + (!B.gmN ? bauBt('grossmarkt', true) : '') + (!B.spN ? bauBt('spedition', false) : '') + (!B.lmN && B.hofN ? bauBt('landmaschinen', false) : '') + '</div></section>'; A.push(h);
    for (const l of M.lanes) { const stT = !l.vonN ? L(nm(l.von) + ' fehlt', nm(l.von) + ' missing') : !l.tot ? L('keine Abnehmer', 'no buyers') : L(l.okN + ' von ' + l.tot + ' beliefert', l.okN + ' of ' + l.tot + ' supplied');
      h = '<section class="zl"><header><i class="kdot ' + l.col + '"></i><b>' + esc(gut(l.g).replace(/^./, c => c.toUpperCase())) + '</b><small>' + esc(stT) + '</small></header><div class="zl-g">'
        + (l.roh ? zn(l.roh, l.rohN ? Math.max(1, l.rohN) : 0, l.rohId, l.rohN && !l.rohOk ? 'r' : '') + arrI(l.a1) : '') + zn(l.von, l.vonN, l.vonId, l.vonN ? l.vonC : 'no') + '<div class="zl-an">' + l.an.map(x => zc(x.t, x.n, x.id, x.c)).join('') + '</div></div>'
        + (l.fehlt.length ? '<div class="zl-bt">' + l.fehlt.map(tp => bauBt(tp, tp === l.von)).join('') + '</div>' : '') + '</section>'; A.push(h); }
    if (M.ohne.length) A.push('<p class="lad-msg">' + esc(L('Noch ohne Betriebe: ', 'No businesses yet for: ') + M.ohne.map(g => gut(g).replace(/^./, c => c.toUpperCase())).join(', ')) + '</p>');
    return A; }
  // Schaubild in Abschnitten: die ersten zwei sofort, die übrigen je Bild einer; beim Auffrischen wird nur ein geänderter Abschnitt ersetzt
  function zus(force) { const ls = $('ladl'); if (!ls) return; let M; try { M = modell(); } catch (e) { console.warn('LADEN zus', e); return; } const A = zusHtml(M), tok = ++zusTok, tmp = document.createElement('div');
    const mkN = h => { tmp.innerHTML = h; return tmp.firstElementChild; };
    if (force || !ls.children.length) { zusSig = []; ls.textContent = ''; } while (ls.children.length > A.length) { ls.lastElementChild.remove(); zusSig.pop(); }
    let i = 0, neu = 0; const step = () => { if (tok !== zusTok || !ls.isConnected) return; for (; i < A.length; i++) { if (zusSig[i] === A[i] && ls.children[i]) continue; if (neu >= 2) { neu = 0; return requestAnimationFrame(step); } const n = mkN(A[i]); if (ls.children[i]) ls.children[i].replaceWith(n); else ls.appendChild(n); zusSig[i] = A[i]; neu++; } }; step(); }

  // ---------- Öffnen, Reiter, Tippen ----------
  const early = ev => ev && ev.isTrusted && performance.now() - tOpen < 400;
  function inhalt(scroll, glow) { const w = $('ladw'); if (!w) return; kopfSig = {}; lsH = 0; curTop = 0; w.className = 'lad-wrap t-' + tab;
    for (const b of document.querySelectorAll('#sheet .lad-tabs button')) { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', b.dataset.tab === tab); }
    if (tab === 'zus') { w.innerHTML = '<div class="body lad-list lad-zus" id="ladl"></div>'; zus(true); if (scroll) { const l2 = $('ladl'), sc = () => { if (l2.isConnected && l2.scrollTop < scroll - 1 && l2.scrollHeight - l2.clientHeight > l2.scrollTop + 1) { l2.scrollTop = scroll; requestAnimationFrame(sc); } }; l2.scrollTop = scroll; requestAnimationFrame(sc); } }
    else if (tab === 'fir' && window.FIRMEN && FIRMEN.tab) { w.className = 'lad-wrap t-fi29'; FIRMEN.tab(w, { open: id => oeffne(id) }); }   // 29-FIRMA: Firmen als Einheit (eine Zeile je Firma, Firmenkarte)
    else if (tab === 'fir') { w.innerHTML = '<div class="lad-head"><div class="lad-sum"><div><b id="ladsum"></b><small id="ladcnt"></small></div><div class="lad-wk" id="ladwk"></div></div><div class="lad-fh" id="ladfh"></div></div><div class="body lad-list" id="ladl"></div>'; kopf(); ordne(scroll, glow); }
    else { w.innerHTML = kopfHtml() + '<div class="body lad-list" id="ladl"></div>'; kopf(); ordne(scroll, glow); }
    const ls = $('ladl'); ls.addEventListener('scroll', () => { lastScroll = performance.now(); if (tab !== 'zus') { curTop = ls.scrollTop; fenster(); } }, { passive: true }); lsH = 0;
    if (window.ResizeObserver) { if (ro) ro.disconnect(); ro = new ResizeObserver(() => { const h = ls.clientHeight; if (h && h !== lsH) { lsH = h; if (tab !== 'zus') fenster(); } }); ro.observe(ls); } }
  function open(opt) { if (!window.SIM || !SIM.betriebe || !window.ui || !ui._sheet) return; opt = opt || {}; css();
    if (opt.tab && TAB_T[opt.tab]) tab = opt.tab; if (opt.art && ARTS.includes(opt.art)) { art = opt.art; tab = 'ueb'; nurP = false; bes = 'alle'; }
    const lg = en() ? 'en' : 'de'; if (lg !== lang0) { els.clear(); elsF.clear(); lang0 = lg; }
    try { daten(); } catch (e) { console.warn('LADEN daten', e); rows = []; byId = new Map(); }
    for (const M of [els, elsF]) for (const id of [...M.keys()]) if (!byId.has(id)) M.delete(id);
    back = null; tOpen = performance.now(); lastScroll = 0;
    ui._sheet('laeden', '<h2>' + esc(L('Läden & Betriebe', 'Shops & businesses')) + '</h2><div class="lad-tabs" role="tablist">' + Object.keys(TAB_T).map(k => '<button class="ghost" role="tab" data-tab="' + k + '">' + esc(L(TAB_T[k][0], TAB_T[k][1])) + '</button>').join('') + '</div><div class="lad-wrap" id="ladw"></div>', null, 'kfit klad');
    document.querySelector('#sheet .lad-tabs').onclick = ev => { const b = ev.target.closest('[data-tab]'); if (!b || early(ev) || b.dataset.tab === tab) return; tab = b.dataset.tab; klick(); inhalt(0); };
    const w = $('ladw'); w.onclick = ev => { if (early(ev)) return; const T = s => ev.target.closest && ev.target.closest(s); let e;
      if ((e = T('.lad-r'))) return oeffne(+e.dataset.id);
      if ((e = T('[data-go]'))) return geh(+e.dataset.go);
      if ((e = T('[data-art]'))) { art = e.dataset.art; klick(); kopf(); return ordne(0); }
      if (T('#ladprob')) { nurP = !nurP; klick(); kopf(); return ordne(0); }
      if (T('#ladbes')) { bes = BES[(BES.indexOf(bes) + 1) % BES.length]; merke(); klick(); kopf(); return ordne(0); }
      if (T('#ladsort')) { sortK = SORTS[(SORTS.indexOf(sortK) + 1) % SORTS.length]; merke(); klick(); kopf(); return ordne(0); }
      if ((e = T('[data-zg]'))) { if (e.disabled || !window.BAUANTRAG) return; let r = null; try { r = BAUANTRAG.gruenderSuchen(e.dataset.zg); } catch (er) { r = null; } if (r && r.text) ui.toast(r.text); return zus(true); }   // GRUENDER
      if ((e = T('[data-zb]'))) { const tp = e.dataset.zb; ui.close(); return setTimeout(() => { try { ui._bm.pickTool(tp); } catch (er) { /* egal */ } }, 30); }   // BAUANTRAG/Bau-Modus wie in der Lieferketten-Ansicht
      if ((e = T('[data-zo]'))) { if (e.dataset.zo) oeffne(+e.dataset.zo); } };
    w.onkeydown = ev => { if (ev.key !== 'Enter' && ev.key !== ' ') return; const r = ev.target.closest && ev.target.closest('.lad-r'); if (r) { ev.preventDefault(); oeffne(+r.dataset.id); } };
    inhalt(opt.scroll, opt.glow); clearInterval(iv); iv = setInterval(frisch, 2000); }
  const klick = () => { try { window.SND && SND.play('klick'); } catch (e) { /* egal */ } };
  // alle 2 s: Daten neu, Kopf, nur sichtbare Zeilen – nie neu ordnen, nie während des Scrollens (+1,5 s)
  function frisch() { if (!window.ui || ui.open !== 'laeden' || !$('ladl')) { clearInterval(iv); iv = 0; return; } if (performance.now() - lastScroll < 1500) return;
    if (tab === 'fir' && window.FIRMEN && FIRMEN.tab) return;   // 29-FIRMA: eigene Ansicht, rechnet nur beim Öffnen/Tageswechsel
    try { daten(); } catch (e) { return; } if (tab === 'zus') return zus(); kopf(); const M = MP(), fm = tab === 'fir';
    const weg = order.some(id => !byId.has(id)), neu = rows.filter(fm ? passtF : passt).filter(o => !M.has(o.id) && !order.includes(o.id));   // neu gebaute Läden hängen unten an; die Reihenfolge ändert sich nie von selbst
    if (weg || neu.length) { for (const m of [els, elsF]) for (const id of [...m.keys()]) if (!byId.has(id)) { const e = m.get(id); e && e.remove(); m.delete(id); } order = order.filter(id => byId.has(id)).concat(neu.map(o => o.id)); return zeige(null); }
    { const ls = $('ladl'); lsH = ls.clientHeight || lsH; curTop = ls.scrollTop; } fenster(); }
  function geh(id) { let i = order.indexOf(id); if (i < 0) { art = 'alle'; bes = 'alle'; nurP = false; kopf(); ordne(0); i = order.indexOf(id); if (i < 0) return; } zeige(Math.max(0, i * RH - RH), id); lastScroll = performance.now(); }

  // ---------- Antippen → Gebäude-Fenster mit „‹ Übersicht“ + „Hinzoomen“; Rückweg mit gleicher Scroll-Stelle ----------
  const bVon = id => GG().S.b.find(q => q.id === id);
  function oeffne(id) { const b = bVon(id); if (!b) return; const ls = $('ladl'), mem = { id, tab, scroll: ls ? ls.scrollTop : 0 }; klick();
    let story = false; try { story = !!(window.STORY && STORY.tapBuilding && STORY.tapBuilding(b)); } catch (e) { story = false; }
    if (story) { if (ui.open === 'laeden') ui.close(); return; }
    back = mem; ui.binfo(b); }
  function zurueck(bk) { bk = bk || back; back = null; if (!bk) return; open({ tab: bk.tab, scroll: bk.scroll, glow: bk.id }); }
  function hin(id) { const b = bVon(id); back = null; ui.close(); if (!b) return; setTimeout(() => { try { if (window.FINDER && FINDER.flyTo) { FINDER.flyTo(b); FINDER.markB(b); } else { const d = GG().BDEF[b.t] || { w: 1, h: 1 }; GG().focus((b.x + d.w / 2) * 16, (b.y + d.h / 2) * 16); } } catch (e) { /* egal */ } }, 30); }
  function nav(b) { const s = $('sheet'); if (!s || $('ladnav')) return; const bd = s.querySelector('.body'); if (!bd) return; const n = document.createElement('div'); n.className = 'lad-nav'; n.id = 'ladnav';
    n.innerHTML = '<button type="button" class="ghost" data-lb="1">‹ ' + esc(L('Übersicht', 'Overview')) + '</button><button type="button" class="ghost" data-lz="1">' + esc(L('Hinzoomen', 'Zoom in')) + '</button>'; s.insertBefore(n, bd); const t0 = performance.now();
    n.onclick = ev => { if (ev.isTrusted && performance.now() - t0 < 350) return; if (ev.target.closest('[data-lb]')) { klick(); zurueck(); } else if (ev.target.closest('[data-lz]')) { klick(); hin(b.id); } }; }

  // ---------- Kasse: Live-Zeile im Knopf „Läden & Betriebe“ (1× je 2 s gerechnet) ----------
  let liveT = 0, liveH = '';
  function live() { const k = $('kgfirm'); if (!k) return; const now = performance.now(); if (!liveH || now - liveT > 2000) { liveT = now; let R = []; try { R = daten(); } catch (e) { R = []; } const sum = R.reduce((s, o) => s + o.plus, 0), np = R.filter(o => o.prob).length;
      liveH = '<b>' + esc(L('Läden & Betriebe', 'Shops & businesses')) + ' ›</b><small>' + esc(L(R.length + (R.length === 1 ? ' Laden' : ' Läden'), R.length + (R.length === 1 ? ' shop' : ' shops')) + ' · ' + sg(sum) + '\u00a0' + L('G/Tag', 'G/day')) + (np ? ' · <i>' + esc(L(np + ' mit Problem', np + (np === 1 ? ' problem' : ' problems'))) + '</i>' : '') + '</small>'; }
    if (k._h !== liveH) { k.innerHTML = liveH; k._h = liveH; } }

  const boot = () => { if (!window.ui || !ui.geld || !ui.binfo || !ui._bm) return setTimeout(boot, 60); css();
    setTimeout(() => { try { for (const k of ['stadt', 'pacht', 'leer', 'firma_stadt', 'firma_bew']) IC[k](); for (const c of ['g', 'y', 'r']) { IC.box(c); IC.arr(c); } IC.arr('x'); for (const v of [1, 0, -1]) IC.trend(v); } catch (e) { /* egal */ } }, 5000);   // Symbole in Ruhe vorzeichnen, nicht beim ersten Öffnen
    ui.laeden = open; ui.firmen = () => open(); ui._ladenDbg = { kopf: () => kopf(), ordne: () => ordne(0), fenster: () => fenster(3), daten: () => daten(), merke: () => merke(), klick: () => klick() };   // alter Name bleibt (Kasse, Lern-Karten)
    ui.ladenInfo = () => { try { const R = daten(); return { n: R.length, sum: R.reduce((s, o) => s + o.plus, 0), prob: R.filter(o => o.prob).length, rows: R, order: order.slice() }; } catch (e) { return null; } };
    const g0 = ui.geld; ui.geld = function () { const r = g0.apply(ui, arguments); try { css(); live(); } catch (e) { /* egal */ } return r; };
    const b0 = ui.binfo; ui.binfo = function (b, refresh) { if (back && b && b.id !== back.id) back = null; const r = b0.apply(ui, arguments); try { if (back && ui.open === 'binfo') nav(b); } catch (e) { /* egal */ } return r; };
    const c0 = ui.close; ui.close = function () { const k = ui.open, bk = back; const r = c0.apply(ui, arguments); if (bk && (k === 'binfo' || k === 'file')) lastClose = { t: performance.now(), bk }; back = null; if (k === 'laeden') { clearInterval(iv); iv = 0; zusTok++; } return r; };
    // Handy-Zurück und Esc im Gebäude-Fenster (aus der Übersicht geöffnet) = „‹ Übersicht“; das X schließt ganz
    addEventListener('keydown', e => { if (e.key !== 'Escape' || !back || !(ui.open === 'binfo' || ui.open === 'file') || $('kdlg')) return; if (e.target && e.target.matches && e.target.matches('input,textarea')) return; e.preventDefault(); e.stopImmediatePropagation(); zurueck(); }, true);
    addEventListener('popstate', () => { const c = lastClose; lastClose = null; if (c && performance.now() - c.t < 120 && !ui.open) zurueck(c.bk); }); };
  boot();
})();
// LADEN-ENDE

// TEMPO1: Tipp auf eine laufende Aktion (Stadtleben-Szene, Figur in einer Szene) → vorübergehend 1×.
// Danach zurück zum alten Tempo – nur, wenn der Spieler inzwischen nicht selbst Tempo/Pause bedient hat und nicht pausiert ist.
(() => {
  const hold = new Set(); let alt = 0, hand = false; const GG = () => window.G, safe = f => { try { return f(); } catch (e) { return undefined; } };   // eigener Block: GG/safe aus ui.js liegen nicht im Gültigkeitsbereich
  const st = document.createElement('style'); st.textContent = '#htempo.regie1x{animation:regie1x .7s ease-in-out 6}'; document.head.appendChild(st);   // derselbe kurze Leucht-Hinweis wie bei Regie-Szenen (regie.js)
  const hinweis = () => { for (const k of ['speed', 'htempo']) { const el = document.getElementById(k); if (!el) continue; el.classList.remove('regie1x'); void el.offsetWidth; el.classList.add('regie1x'); setTimeout(() => el.classList.remove('regie1x'), 4200); } safe(() => ui.update()); };
  ui.tempo1 = key => { const G = GG(); if (!G || !G.S) return; if (!hold.size) { alt = 0; hand = false; if (!G.paused && (G.S.speed || 1) > 1) { alt = G.S.speed; safe(() => G.setSpeed(1)); hinweis(); } } hold.add(key); };
  ui.tempoZurueck = key => { if (!hold.delete(key) || hold.size) return; const G = GG(), a = alt; alt = 0; if (!a || hand || !G || !G.S || G.paused || (G.S.speed || 1) !== 1 || (window.REGIE && REGIE.busy)) return; safe(() => G.setSpeed(a)); safe(() => ui.update()); };
  ui.tempoInfo = () => ({ hold: [...hold], alt, hand });
  const manuell = () => { if (hold.size) hand = true; };
  addEventListener('click', e => { const t = e.target; if (t && t.closest && t.closest('#speed,#htempo,#hpause')) manuell(); }, true);
  addEventListener('keydown', e => { if (e.code === 'Space' || e.key === ' ') manuell(); }, true);
})();

// KETTE: Zeile „Ware“ im STAT-Block (kleine gezeichnete Kette + Farbpunkt + Gewinn-Wirkung) und antippbare Ansicht „Lieferkette“ (woher, was fehlt, „… bauen“, Ort vs. Import)
// Daten: G.ketteInfo (sim.js // KETTE, aus supply/supF/kette). Die alte Textzeile s_bi_ware entfällt, wenn die Zeile da ist.
(() => {
  const en = () => window.LANG === 'en' || document.documentElement.lang === 'en', L = (d, e) => en() ? e : d;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  let openId = null;
  const css = () => { if (document.getElementById('kke-css')) return; const st = document.createElement('style'); st.id = 'kke-css';
    st.textContent = '#sheet .kke-z{display:flex;align-items:center;gap:4px 7px;flex-wrap:wrap;width:100%;margin:5px 0 0;padding:4px 6px;border:2px solid rgba(74,42,18,.3);border-radius:7px;background:rgba(255,236,170,.55);font:inherit;color:inherit;text-align:left;cursor:pointer;min-height:40px;box-shadow:none}'
      + '#sheet .kke-z>small{font-size:12px;opacity:.75}#sheet .kke-z>b{font-weight:400;font-size:15px;white-space:nowrap}#sheet .kke-z .kke-mehr{margin-left:auto;font-size:13px;opacity:.7;white-space:nowrap}'
      + '#sheet .kke-k{display:inline-flex;align-items:center;gap:2px}#sheet .kke-n{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:6px;border:2px solid #5aa64a;background:rgba(255,250,232,.9);flex:none}'
      + '#sheet .kke-n img{width:22px;height:22px;image-rendering:pixelated;object-fit:contain}#sheet .kke-n.no{border:2px dashed #c8503c;background:rgba(255,220,205,.8)}#sheet .kke-n.no img{opacity:.45;filter:grayscale(.7)}'
      + '#sheet .kke-n.opt{border:2px dashed rgba(74,42,18,.4)}#sheet .kke-n.opt img{opacity:.6}#sheet .kke-n.me{border-color:#7a4a10;background:#ffe9a8}'
      + '#sheet .kke-a{display:inline-block;width:0;height:0;border-left:7px solid rgba(74,42,18,.6);border-top:5px solid transparent;border-bottom:5px solid transparent;margin:0 1px;flex:none}'
      + '#sheet .kke-d{display:inline-block;width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 2px rgba(74,42,18,.55);flex:none}#sheet .kke-d.g{background:radial-gradient(circle at 35% 35%,#c8f5a8,#3f9a35 60%,#26641f)}#sheet .kke-d.y{background:radial-gradient(circle at 35% 35%,#fff3a0,#e0b020 60%,#9a7010)}#sheet .kke-d.r{background:radial-gradient(circle at 35% 35%,#ffb8a8,#c8402c 60%,#7a2016)}'
      + '#sheet .kke-p{margin:5px 0 2px;padding:6px 7px;border:2px solid rgba(74,42,18,.3);border-radius:8px;background:rgba(255,250,232,.75)}#sheet .kke-p h4{margin:0 0 4px;font-size:16px;font-weight:400}'
      + '#sheet .kke-c{display:flex;align-items:flex-start;gap:2px;flex-wrap:nowrap;margin:4px 0 1px}#sheet .kke-c>span.kke-col{display:flex;flex-direction:column;align-items:center;width:66px;min-width:0;flex:none}#sheet .kke-c>span.kke-col small{font-size:11px;line-height:1.1;text-align:center;max-width:66px;overflow-wrap:anywhere}#sheet .kke-c .kke-a{margin-top:9px}'
      + '#sheet .kke-p p{margin:1px 0 5px!important;font-size:13px;line-height:1.3}#sheet .kke-p .kke-cmp{display:flex;gap:6px;flex-wrap:wrap;font-size:13px;margin:4px 0}#sheet .kke-p .kke-cmp span{padding:2px 6px;border-radius:6px;background:rgba(255,236,170,.8);white-space:normal}#sheet .kke-p .kke-cmp .p{color:#2f7a2a}#sheet .kke-p .kke-cmp .m{color:#b0362a}'
      + '#sheet .kke-t{margin:0 0 5px;padding-left:16px;font-size:13px;line-height:1.3}#sheet .kke-t li{margin:1px 0}#sheet .kke-t li.kke-w{color:#b0362a}#sheet .kke-bt{display:flex;flex-wrap:wrap;gap:5px;margin-top:4px}#sheet .kke-bt button{display:flex;align-items:center;gap:5px;min-height:40px;padding:3px 9px!important;white-space:normal;text-align:left}#sheet .kke-bt button img{width:24px;height:24px;image-rendering:pixelated;object-fit:contain;flex:none}#sheet .kke-bt small{display:block;font-size:11px;opacity:.8}';
    document.head.appendChild(st); };
  const U = () => ui._bm, nm = tp => { try { return U().bName(tp); } catch (e) { return tp; } }, th = tp => { try { return U().thumb(tp); } catch (e) { return ''; } };
  const node = (tp, st) => '<span class="kke-n ' + st + '"><img src="' + th(tp) + '" alt=""></span>', arr = '<i class="kke-a"></i>';
  const tx = (k, o, fb) => { try { const v = t(k, o); return v && v !== k ? v : fb; } catch (e) { return fb; } };
  const pct = v => Math.round(v * 100);   /* 31-KETTE2: Abnehmer-Sicht (alte Kette Hof → Großmarkt → Laden, Prozent-Zeile) entfernt – ein Kasten in verknuepfung.js (VERK.cardHtml) */
  // KETTE: Erzeuger-Sicht – „Liefert“: Rohstoff → dieser Betrieb → Abnehmer, Absatz, Warnungen, „… bauen“
  const wTxt = (w, I) => w === 'roh' ? (I.roh === 'feld' ? L('Kein Rohstoff – Felder mit Hof anlegen', 'No raw goods – lay out fields with a farm') : L('Kein Rohstoff – ' + nm(I.roh || 'hof') + ' bauen', 'No raw goods – build ' + nm(I.roh || 'hof')))
    : w === 'brach' ? L('Feld liegt brach – Hof fehlt in 8 Feldern', 'Field lies fallow – no farm within 8 tiles') : L('Keine Abnehmer – ' + nm(I.fehlt.find(x => x !== I.roh && x !== 'hof' && x !== 'landmaschinen') || I.fehlt[0] || 'gemischt') + ' bauen', 'No buyers – build ' + nm(I.fehlt.find(x => x !== I.roh && x !== 'hof' && x !== 'landmaschinen') || I.fehlt[0] || 'gemischt'));
  const eNodes = I => { const a = I.abn[0], sug = I.fehlt.find(x => x !== I.roh && x !== 'hof' && x !== 'landmaschinen'); return [I.roh ? [I.roh, I.rohOk ? 'ok' : 'no'] : null, [I.t, 'me'], a ? [a.t, a.ok ? 'ok' : 'opt'] : [sug || 'gemischt', 'no']].filter(Boolean); };
  const absTxt = I => I.absatz != null ? L('Absatz ', 'Sales ') + pct(Math.min(1, I.absatz)) + '\u00a0%' : L('Erzeugung ', 'Output ') + I.prod;
  function rowE(I) { return '<button type="button" class="kke-z" data-kke="1"><small>' + esc(L('Liefert', 'Supplies')) + '</small><span class="kke-k">' + eNodes(I).map(n => node(n[0], n[1])).join(arr) + '</span><i class="kke-d ' + I.col + '"></i><b>' + esc(absTxt(I)) + '</b><span class="kke-mehr">' + esc(openId != null ? L('zu', 'close') : L('Lieferkette', 'Supply chain')) + '</span></button>'; }
  function panelE(I) { let h = '<div class="kke-p"><h4>' + esc(L('Lieferkette', 'Supply chain')) + '</h4><div class="kke-c">' + eNodes(I).map(n => '<span class="kke-col">' + node(n[0], n[1]) + '<small>' + esc(nm(n[0])) + '</small></span>').join(arr) + '</div>';
    const ab = I.abn.length ? I.abn.map(a => nm(a.t) + (a.n > 1 ? ' (' + a.n + ')' : '')).join(', ') + (I.g && I.abn.some(a => a.ok < a.n) ? L(' – nicht alle werden beliefert', ' – not all get supplied') : '') : '–';   /* 49-FIRMA: Hinweis einmal statt je Abnehmer */
    const tp = [L('Erzeugung/Tag: ', 'Output/day: ') + I.prod + (I.verk != null ? L(' · verkauft ', ' · sold ') + I.verk : ''), L('Liefert an: ', 'Supplies: ') + ab];
    if (I.absatz != null) tp.push(L('Absatz ', 'Sales ') + pct(Math.min(1, I.absatz)) + '\u00a0%');
    h += '<ul class="kke-t">' + tp.map(x => '<li>' + esc(x) + '</li>').join('') + I.warn.map(w => '<li class="kke-w">' + esc(wTxt(w, I)) + '</li>').join('') + '</ul>';
    if (I.fehlt.length) { h += '<div class="kke-bt">'; for (const tp2 of I.fehlt) { let lk = ''; try { lk = U().lockOf(G.BDEF[tp2]) || ''; } catch (e) { lk = ''; }
      h += '<button type="button" class="ghost" data-kkeb="' + esc(tp2) + '"><img src="' + th(tp2) + '" alt=""><span>' + esc(L(nm(tp2) + ' bauen', 'Build ' + nm(tp2))) + (lk ? '<small>' + esc(lk) + '</small>' : '') + '</span></button>'; } h += '</div>'; }
    return h + '</div>'; }
  const info = id => { try { const b = G.S.b.find(x => x.id === id); return b && G.ketteInfo ? G.ketteInfo(b) : null; } catch (e) { return null; } };
  const boot = () => { if (!window.ui || !ui.statLines || !ui._bm || !window.SIM) return setTimeout(boot, 80); css();
    let lastT = 0; ui.ketteHtml = id => { const I = info(id), now = performance.now(); if (now - lastT > 1500) openId = null; lastT = now; if (!I) return ''; if (openId != null && openId !== id) openId = null; /* KETTE: Fenster neu geöffnet → Ansicht zu */ return I.erz && !(window.VERK && VERK.ein) ? rowE(I) + (openId === id ? panelE(I) : '') : ''; };
    ui.ketteErz = { nodes: I => eNodes(I).map(n => node(n[0], n[1])).join(arr), panel: I => panelE(Object.assign({}, I, { warn: I.warn.slice(1) })).replace(/<h4>.*?<\/h4>/, ''), warn: I => I.warn.length ? wTxt(I.warn[0], I) : '', abs: absTxt };   /* 49-FIRMA: Erzeuger zeigt EINEN Lieferketten-Kasten (verknuepfung.js) */   /* 31-KETTE2: Abnehmer zeigt nur VERK.cardHtml */
    ui.ketteClick = ev => { const el = ev.currentTarget, id = +el.dataset.stk, bb = ev.target.closest && ev.target.closest('[data-kkeb]');
      if (bb) { ev.stopPropagation(); const tp = bb.dataset.kkeb; ui.close(); setTimeout(() => ui._bm.pickTool(tp), 30); return; }
      { const bg = ev.target.closest && ev.target.closest('[data-kkeg]'); if (bg) { ev.stopPropagation(); if (bg.disabled || !window.BAUANTRAG) return; const r = BAUANTRAG.gruenderSuchen(bg.dataset.kkeg); ui.toast(r.text); el._h = ''; ui.statFill && ui.statFill(); return; } }   // GRUENDER
      if (ev.target.closest && ev.target.closest('[data-kke]')) { ev.stopPropagation(); openId = openId === id ? null : id; try { window.SND && SND.play('klick'); } catch (e) { /* egal */ } el._h = ''; ui.statFill && ui.statFill(); } };
    const pf = () => { try { return t('s_bi_ware', { n: 0, s: '' }).slice(0, 5); } catch (e) { return '\u0000'; } }, old = ui.statLines;
    const kp = () => ['ok', 'kein', 'weit', 'weit2', 'knapp'].concat(window.VERK && VERK.ein ? ['roh_feld', 'roh_hof'] : []) /* 49-FIRMA */.map(k => { try { const v = t('s_ke_' + k, { g: '\u0001', b: '\u0001' }); return v && v !== 's_ke_' + k ? v.split('\u0001')[0] : null; } catch (e) { return null; } }).filter(x => x && x.length > 3);   /* 31-KETTE2: Waren-Zeilen der Abnehmer stehen im Lieferketten-Kasten */
    ui.statLines = ls => { const r = old(ls); if (!window.SIM || !G.ketteInfo) return r; const p = pf(), q = kp(); let lg = ''; try { lg = window.VERK && VERK.ein ? t('s_ke_lager', { g: '\u0001', n: '\u0001', v: '\u0001' }).split('\u0001')[2] || '' : ''; } catch (e) { lg = ''; }   /* 49-FIRMA: „heute: n hergestellt, n verkauft“ steht unter Lieferkette → Details */
      return r.filter(l => String(l).indexOf(p) !== 0 && !q.some(x => String(l).indexOf(x) === 0) && !(lg.length > 4 && String(l).includes(lg))); }; };
  boot();
})();
